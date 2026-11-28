/**
 * Playable Yellow Tehran Peykan Taxi (press "T" or click corner taxi button) + Ride-Along Follow-Cam!
 * - Drive anywhere across Tehran with WASD / Arrow keys, Shift for turbo, Space to honk ("بوق! BEEP!")
 * - Live Passenger Pickup & Drop-off fare missions along real Tehran roads
 * - Click any live car, yellow/green taxi, or red BRT bus to Ride-Along Follow-Cam
 */
import type { Traffic } from "./traffic.ts";

export interface TaxiHost {
  enu2px: number[][];
  groundH: number;
  center(): [number, number];
  follow(x: number, y: number): void;
  zoomForDrive(): void;
  getTraffic(): Traffic | null;
  onHonk?: () => void;
  onFareComplete?: (fares: number) => void;
}

const CSS = `
#taxi-toggle { order: 2; font-size: 17px; }
#taxi-hud {
  position: fixed; z-index: 14; left: 50%; bottom: calc(22px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
  padding: 8px 14px; border-radius: 999px; background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(8px);
  color: #fff; font: 600 12.5px/1.3 ui-sans-serif, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,0.34);
  max-width: calc(100vw - 24px);
}
#taxi-hud[hidden] { display: none; }
#taxi-hud .badge { padding: 2px 8px; border-radius: 999px; background: #facc15; color: #0f172a; font-weight: 700; }
#taxi-hud .fa { color: #67e8f9; font-weight: 500; }
#taxi-hud kbd { padding: 1px 5px; border-radius: 4px; background: rgba(255,255,255,0.16); font: 600 11px ui-monospace, monospace; }
#taxi-hud button {
  border: 0; border-radius: 999px; padding: 4px 10px; background: rgba(255,255,255,0.16);
  color: #fff; cursor: pointer; font: inherit;
}
#taxi-hud button:hover { background: rgba(255,255,255,0.28); }
body.video #taxi-toggle, body.video #taxi-hud { display: none; }
`;

interface HonkPuff {
  x: number;
  y: number;
  t: number;
  text: string;
}

interface Mission {
  stage: "pickup" | "dropoff";
  e: number;
  n: number;
  u: number;
}

export class TehranTaxi {
  driving = false;
  followId: number | null = null;
  followLabel = "";
  nightLights = false;
  private btn: HTMLButtonElement;
  private hud: HTMLDivElement;
  private keys = new Set<string>();
  private inv: [[number, number], [number, number]];
  // ENU position & heading (radians: 0 = East, pi/2 = North)
  private e = 0;
  private n = 0;
  private u = 0;
  private ang = 0.7;
  private speed = 0;
  private fares = 0;
  private mission: Mission | null = null;
  private honks: HonkPuff[] = [];
  private t = 0;
  private audioCtx: AudioContext | null = null;

  constructor(private host: TaxiHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    // Invert 2×2 upper-left of enu2px so we can map screen center art px → ENU
    const M = host.enu2px;
    const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    const det = a * d - b * c || 1;
    this.inv = [[d / det, -b / det], [-c / det, a / det]];

    this.btn = document.createElement("button");
    this.btn.id = "taxi-toggle";
    this.btn.type = "button";
    this.btn.title = "Drive Yellow Tehran Taxi (T)";
    this.btn.setAttribute("aria-label", "Drive Yellow Tehran Taxi");
    this.btn.setAttribute("aria-pressed", "false");
    this.btn.textContent = "🚕";
    this.btn.addEventListener("click", () => this.toggleDrive());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    this.hud = document.createElement("div");
    this.hud.id = "taxi-hud";
    this.hud.hidden = true;
    document.body.appendChild(this.hud);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      const k = e.key.toLowerCase();
      if (k === "t" && !e.shiftKey) { e.preventDefault(); this.toggleDrive(); return; }
      if (k === "escape") {
        if (this.driving) this.stopDrive();
        if (this.followId !== null) this.stopFollow();
        return;
      }
      if (!this.driving) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " ", "shift"].includes(k)) {
        e.preventDefault();
        if (k === " " && !this.keys.has(" ")) this.honk();
        this.keys.add(k);
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
  }

  private enuToArt(e: number, n: number, u: number): [number, number] {
    const M = this.host.enu2px;
    return [M[0][0] * e + M[0][1] * n + M[0][2] * u, M[1][0] * e + M[1][1] * n + M[1][2] * u];
  }

  private artToEnu(ax: number, ay: number, u = 0): [number, number] {
    const M = this.host.enu2px;
    const rx = ax - M[0][2] * u, ry = ay - M[1][2] * u;
    return [this.inv[0][0] * rx + this.inv[0][1] * ry, this.inv[1][0] * rx + this.inv[1][1] * ry];
  }

  toggleDrive() {
    if (this.driving) this.stopDrive();
    else this.startDrive();
  }

  startDrive() {
    this.stopFollow();
    const tr = this.host.getTraffic();
    const [cx, cy] = this.host.center();
    // Invert screen center at local city elevation so taxi spawns right on the visible street
    const guess = this.artToEnu(cx, cy, this.host.groundH);
    const snap = tr?.nearestRoadPoint(guess[0], guess[1]);
    if (snap) {
      [this.e, this.n, this.u, this.ang] = snap;
    } else {
      const z = tr ? tr.roadGround(guess[0], guess[1], this.host.groundH) : this.host.groundH;
      const [e, n] = this.artToEnu(cx, cy, z);
      this.e = e; this.n = n; this.u = z;
    }
    this.speed = 0;
    this.driving = true;
    this.btn.setAttribute("aria-pressed", "true");
    this.host.zoomForDrive();
    this.spawnMission("pickup");
    this.renderHud();
  }

  stopDrive() {
    this.driving = false;
    this.mission = null;
    this.keys.clear();
    this.btn.setAttribute("aria-pressed", "false");
    this.renderHud();
  }

  startFollow(id: number, label: string) {
    if (this.driving) this.stopDrive();
    this.followId = id;
    this.followLabel = label;
    this.renderHud();
  }

  stopFollow() {
    if (this.followId === null) return;
    this.followId = null;
    this.followLabel = "";
    this.renderHud();
  }

  private spawnMission(stage: "pickup" | "dropoff") {
    const tr = this.host.getTraffic();
    const pt = tr?.pickRoadPoint(this.e, this.n, 140, 520);
    if (pt) this.mission = { stage, e: pt[0], n: pt[1], u: pt[2] };
    else {
      const ang = Math.random() * Math.PI * 2, dist = 180 + Math.random() * 180;
      this.mission = { stage, e: this.e + Math.cos(ang) * dist, n: this.n + Math.sin(ang) * dist, u: this.u };
    }
  }

  honk() {
    const [ax, ay] = this.enuToArt(this.e, this.n, this.u + 2.4);
    this.honks.push({ x: ax, y: ay, t: this.t, text: Math.random() < 0.5 ? "بوق! BEEP!" : "بیپ بیپ! 🚕" });
    this.host.onHonk?.();
    // Classic dual-tone Peykan horn via lightweight Web Audio oscillator
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      const now = this.audioCtx.currentTime;
      for (const freq of [392, 493.88]) {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain); gain.connect(this.audioCtx.destination);
        osc.start(now); osc.stop(now + 0.25);
      }
    } catch { /* audio blocked or unsupported */ }
  }

  private renderHud() {
    if (this.driving) {
      const mText = this.mission?.stage === "dropoff"
        ? `Drop off passenger · پیاده کردن مسافر`
        : `Pick up passenger · سوار کردن مسافر`;
      this.hud.hidden = false;
      this.hud.innerHTML = `
        <span class="badge">🚕 Peykan Taxi</span>
        <span>${mText}</span>
        <span class="fa">${this.fares > 0 ? `Fares: ${this.fares}` : ""}</span>
        <span><kbd>WASD</kbd>/<kbd>Arrows</kbd> drive · <kbd>Space</kbd> honk · <kbd>Shift</kbd> turbo</span>
        <button type="button" data-act="honk">Horn</button>
        <button type="button" data-act="exit">Exit</button>
      `;
      this.hud.querySelector('[data-act="honk"]')?.addEventListener("click", () => this.honk());
      this.hud.querySelector('[data-act="exit"]')?.addEventListener("click", () => this.stopDrive());
    } else if (this.followId !== null) {
      this.hud.hidden = false;
      this.hud.innerHTML = `
        <span class="badge">Ride-Along</span>
        <span>${this.followLabel}</span>
        <button type="button" data-act="stop">Release (Esc)</button>
      `;
      this.hud.querySelector('[data-act="stop"]')?.addEventListener("click", () => this.stopFollow());
    } else {
      this.hud.hidden = true;
    }
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.honks = this.honks.filter((h) => this.t - h.t < 1.3);

    // Ride-Along Follow-Cam on live traffic
    if (this.followId !== null) {
      const pos = this.host.getTraffic()?.getFollowPos(this.followId);
      if (pos) this.host.follow(pos.artX, pos.artY);
      else this.stopFollow();
      return;
    }

    if (!this.driving) return;
    const up = this.keys.has("w") || this.keys.has("arrowup");
    const dn = this.keys.has("s") || this.keys.has("arrowdown");
    const lt = this.keys.has("a") || this.keys.has("arrowleft");
    const rt = this.keys.has("d") || this.keys.has("arrowright");
    const boost = this.keys.has("shift") ? 1.55 : 1;

    const accel = up ? 34 * boost : dn ? -26 : 0;
    this.speed += accel * dt;
    this.speed *= Math.exp(-dt * (accel ? 1.15 : 3.2));
    this.speed = Math.max(-14, Math.min(36 * boost, this.speed));

    const steerRate = (lt ? 1 : 0) - (rt ? 1 : 0);
    if (steerRate && Math.abs(this.speed) > 0.3) {
      this.ang += steerRate * 2.4 * dt * (this.speed >= 0 ? 1 : -1);
    }
    this.e += Math.cos(this.ang) * this.speed * dt;
    this.n += Math.sin(this.ang) * this.speed * dt;
    const tr = this.host.getTraffic();
    if (tr) this.u += (tr.roadGround(this.e, this.n, this.u) - this.u) * Math.min(1, dt * 8);

    const [ax, ay] = this.enuToArt(this.e, this.n, this.u);
    this.host.follow(ax, ay);

    if (this.mission && Math.hypot(this.e - this.mission.e, this.n - this.mission.n) < 28) {
      if (this.mission.stage === "pickup") {
        this.honks.push({ x: ax, y: ay, t: this.t, text: "سوار شد! +Passenger" });
        this.spawnMission("dropoff");
      } else {
        this.fares++;
        this.honks.push({ x: ax, y: ay, t: this.t, text: `خسته نباشید! Fare #${this.fares} 🎉` });
        this.host.onFareComplete?.(this.fares);
        this.spawnMission("pickup");
      }
      this.renderHud();
    }
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], dpr: number) {
    if (!this.driving && !this.honks.length) return;
    const proj = (e: number, n: number, u: number) => {
      const [ax, ay] = this.enuToArt(e, n, u);
      return toScreen(ax, ay);
    };

    // Draw passenger pickup / drop-off beacon + directional arrow
    if (this.driving && this.mission) {
      const [mx, my] = proj(this.mission.e, this.mission.n, this.mission.u);
      const col = this.mission.stage === "pickup" ? "#06b6d4" : "#22c55e";
      const pulse = 1 + 0.25 * Math.sin(this.t * 5);
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.ellipse(mx, my, 16 * pulse * dpr, 9 * pulse * dpr, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = `700 ${11.5 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(this.mission.stage === "pickup" ? "🙋 مسافر · Pickup" : "🏁 مقصد · Drop-off", mx, my - 18 * dpr);
      ctx.restore();
    }

    // Draw playable Yellow Tehran Peykan Taxi (with green stripe & roof TAXI sign!)
    if (this.driving) {
      const dx = Math.cos(this.ang), dy = Math.sin(this.ang);
      const rx = dy, ry = -dx;
      const P = (x: number, y: number, z: number) => proj(this.e + dx * x + rx * y, this.n + dy * x + ry * y, this.u + z);
      const poly = (pts: Array<[number, number]>, fill: string, alpha = 1) => {
        ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath(); ctx.fill(); ctx.restore();
      };
      const hl = 2.6, hw = 1.05;
      // Headlight beam (stronger at night)
      poly([P(hl, -hw * 0.6, 0.35), P(hl + 11, -hw * 2.2, 0.05), P(hl + 11, hw * 2.2, 0.05), P(hl, hw * 0.6, 0.35)], "#fff3b0", this.nightLights ? 0.38 : 0.12);
      // Drop shadow
      poly([P(hl + 0.5, hw + 0.5, 0.02), P(hl + 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, hw + 0.5, 0.02)], "rgba(0,0,0,0.3)");
      // Lower body (classic Tehran taxi yellow)
      poly([P(hl, -hw, 0.3), P(hl, hw, 0.3), P(-hl, hw, 0.3), P(-hl, -hw, 0.3)], "#eab308");
      poly([P(hl, -hw, 1.0), P(hl, hw, 1.0), P(-hl, hw, 1.0), P(-hl, -hw, 1.0)], "#facc15");
      // Cabin roof
      poly([P(hl * 0.3, -hw * 0.82, 1.65), P(hl * 0.3, hw * 0.82, 1.65), P(-hl * 0.48, hw * 0.82, 1.65), P(-hl * 0.48, -hw * 0.82, 1.65)], "#fde047");
      // Glowing white TAXI roof sign
      poly([P(0.25, -0.45, 1.85), P(0.25, 0.45, 1.85), P(-0.25, 0.45, 1.85), P(-0.25, -0.45, 1.85)], "#ffffff");
      // Subtle ring around player taxi so it's always easy to spot
      const [tx, ty] = P(0, 0, 0.2);
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.ellipse(tx, ty, 15 * dpr, 9 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Compass arrow toward current fare mission
      if (this.mission) {
        const [mx, my] = proj(this.mission.e, this.mission.n, this.mission.u);
        const dirA = Math.atan2(my - ty, mx - tx);
        const ax = tx + Math.cos(dirA) * 26 * dpr, ay = ty + Math.sin(dirA) * 18 * dpr;
        ctx.save();
        ctx.translate(ax, ay); ctx.rotate(dirA);
        ctx.fillStyle = this.mission.stage === "pickup" ? "#06b6d4" : "#22c55e";
        ctx.beginPath(); ctx.moveTo(7 * dpr, 0); ctx.lineTo(-4 * dpr, -4 * dpr); ctx.lineTo(-4 * dpr, 4 * dpr); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // Comic honk / fare puffs
    for (const h of this.honks) {
      const age = this.t - h.t;
      const a = Math.max(0, 1 - age / 1.3);
      const [sx, sy] = toScreen(h.x, h.y);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `700 ${12 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      const tw = ctx.measureText(h.text).width + 14 * dpr;
      ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - (26 + age * 26) * dpr, tw, 22 * dpr, 11 * dpr); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(h.text, sx, sy - (15 + age * 26) * dpr);
      ctx.restore();
    }
  }
}
