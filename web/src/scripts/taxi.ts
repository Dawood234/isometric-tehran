/**
 * Playable Tehran 7-Vehicle Garage (press "T" or click corner vehicle button) + Ride-Along Follow-Cam!
 * Switch live between all unlocked rides from your Garage:
 *   - 🚕 Yellow Peykan Taxi  - 🏍️ Valiasr Turbo Moto   - 🛸 Mellat Hover-Drone
 *   - 🚓 Tehran Police Cruiser (unlockable)  - 🏎️ Alborz GT Supercar (unlockable)
 *   - 🚁 Alborz Rescue Heli (unlockable)     - 🧞 Flying Persian Carpet (unlockable!)
 * Integrates Garage speed upgrades, custom neon trails, mobile touch pad, and Co-Op state sync.
 */
import type { Traffic } from "./traffic.ts";
import { RIDES, TRAILS, type GameProfile, type RideKind } from "./profile.ts";
export type { RideKind };

export interface PlayerSyncState {
  x: number;
  y: number;
  ang: number;
  ride: RideKind;
  speed: number;
  nitro: boolean;
}

export interface TaxiHost {
  enu2px: number[][];
  groundH: number;
  profile: GameProfile;
  center(): [number, number];
  follow(x: number, y: number): void;
  zoomForDrive(): void;
  getTraffic(): Traffic | null;
  onFire?: () => boolean;
  onHonk?: () => void;
  onFareComplete?: (fares: number) => void;
  onOpenGarage?: () => void;
}

const CSS = `
#taxi-toggle { order: 2; font-size: 17px; }
#taxi-hud {
  position: fixed; z-index: 14; left: 50%; bottom: calc(22px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: center;
  padding: 7px 12px; border-radius: 16px; background: rgba(15, 23, 42, 0.92); backdrop-filter: blur(8px);
  color: #fff; font: 600 12px/1.3 ui-sans-serif, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,0.36);
  max-width: calc(100vw - 20px);
}
#taxi-hud[hidden] { display: none; }
#taxi-hud .badge { padding: 2px 8px; border-radius: 999px; background: #facc15; color: #0f172a; font-weight: 700; }
#taxi-hud .fa { color: #67e8f9; font-weight: 500; }
#taxi-hud button {
  border: 0; border-radius: 999px; padding: 4px 9px; background: rgba(255,255,255,0.16);
  color: #fff; cursor: pointer; font: inherit; transition: background 0.15s;
}
#taxi-hud button:hover { background: rgba(255,255,255,0.28); }
#taxi-hud button.ride-on { background: #facc15; color: #0f172a; font-weight: 700; }
#taxi-hud button.garage-btn { background: linear-gradient(90deg, #0ea5e9, #6366f1); color: #fff; font-weight: 700; }
#touch-pad {
  position: fixed; z-index: 15; left: 16px; right: 16px; bottom: calc(82px + env(safe-area-inset-bottom, 0px));
  display: flex; justify-content: space-between; align-items: flex-end; pointer-events: none;
}
#touch-pad[hidden] { display: none; }
#touch-pad .pad-group { display: grid; grid-template-columns: repeat(3, 46px); gap: 6px; pointer-events: auto; }
#touch-pad .act-group { display: flex; gap: 8px; pointer-events: auto; }
#touch-pad button {
  width: 46px; height: 46px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.25);
  background: rgba(15, 23, 42, 0.78); color: #fff; font-size: 18px; font-weight: 700;
  touch-action: none; user-select: none; -webkit-user-select: none; cursor: pointer;
}
#touch-pad button.nitro { background: rgba(249, 115, 22, 0.88); width: 54px; height: 54px; border-radius: 50%; }
#touch-pad button.horn { background: rgba(250, 204, 21, 0.92); color: #0f172a; width: 54px; height: 54px; border-radius: 50%; }
body.video #taxi-toggle, body.video #taxi-hud, body.video #touch-pad { display: none; }
`;

interface HonkPuff { x: number; y: number; t: number; text: string }
interface Trail { x: number; y: number; r: number; color: string; t: number; life: number }
interface Mission { stage: "pickup" | "dropoff"; e: number; n: number; u: number }

export class TehranTaxi {
  driving = false;
  ride: RideKind = "peykan";
  partyMode = false;
  hideMission = false;
  followId: number | null = null;
  followLabel = "";
  nightLights = false;
  private btn: HTMLButtonElement;
  private hud: HTMLDivElement;
  private touchPad: HTMLDivElement;
  private showTouch = typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
  private keys = new Set<string>();
  private inv: [[number, number], [number, number]];
  private e = 0;
  private n = 0;
  private u = 0;
  private ang = 0.7;
  private speed = 0;
  private boostTimer = 0;
  private fares = 0;
  private mission: Mission | null = null;
  private honks: HonkPuff[] = [];
  private trails: Trail[] = [];
  private t = 0;
  private audioCtx: AudioContext | null = null;

  constructor(private host: TaxiHost) {
    this.ride = host.profile.state.ride;
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const M = host.enu2px;
    const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    const det = a * d - b * c || 1;
    this.inv = [[d / det, -b / det], [-c / det, a / det]];

    this.btn = document.createElement("button");
    this.btn.id = "taxi-toggle";
    this.btn.type = "button";
    this.btn.title = "Drive Tehran Vehicle (T)";
    this.btn.setAttribute("aria-label", "Drive Tehran Vehicle");
    this.btn.setAttribute("aria-pressed", "false");
    this.btn.textContent = this.rideSpec().emoji;
    this.btn.addEventListener("click", () => this.toggleDrive());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    this.hud = document.createElement("div");
    this.hud.id = "taxi-hud";
    this.hud.hidden = true;
    document.body.appendChild(this.hud);

    this.touchPad = document.createElement("div");
    this.touchPad.id = "touch-pad";
    this.touchPad.hidden = true;
    this.touchPad.innerHTML = `
      <div class="pad-group">
        <span></span><button type="button" data-k="w">▲</button><span></span>
        <button type="button" data-k="a">◀</button><button type="button" data-k="s">▼</button><button type="button" data-k="d">▶</button>
      </div>
      <div class="act-group">
        <button type="button" class="nitro" data-k="shift" title="Nitro Boost">🔥</button>
        <button type="button" class="horn" data-act="honk" title="Horn / Fire">📯</button>
      </div>
    `;
    document.body.appendChild(this.touchPad);
    this.touchPad.querySelectorAll<HTMLButtonElement>("button[data-k]").forEach((b) => {
      const k = b.dataset.k!;
      const down = (ev: Event) => { ev.preventDefault(); this.keys.add(k); };
      const up = () => { this.keys.delete(k); };
      b.addEventListener("pointerdown", down);
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("pointerleave", up);
    });
    this.touchPad.querySelector('[data-act="honk"]')?.addEventListener("pointerdown", (ev) => { ev.preventDefault(); this.honk(); });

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
    host.profile.onChange(() => {
      if (this.driving) this.renderHud();
    });
  }

  private rideSpec() {
    return RIDES.find((r) => r.id === this.ride) ?? RIDES[0];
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

  getArtPos(): [number, number] | null {
    if (!this.driving) return null;
    return this.enuToArt(this.e, this.n, this.u);
  }

  getPlayerState(): PlayerSyncState | null {
    if (!this.driving) return null;
    const [x, y] = this.enuToArt(this.e, this.n, this.u);
    return { x, y, ang: this.ang, ride: this.ride, speed: this.speed, nitro: this.keys.has("shift") || this.boostTimer > 0 };
  }

  /** Instantly place the player's ride at a specific map art position (used by Races, Crazy Taxi & District Bosses). */
  teleportToArt(ax: number, ay: number, ang = 0.7) {
    const tr = this.host.getTraffic();
    const guess = this.artToEnu(ax, ay, this.host.groundH);
    const z = tr ? tr.roadGround(guess[0], guess[1], this.host.groundH) : this.host.groundH;
    const [e, n] = this.artToEnu(ax, ay, z);
    this.e = e; this.n = n; this.u = z; this.ang = ang; this.speed = 0;
    this.host.follow(ax, ay);
  }

  giveSpeedBoost(sec = 1.6) {
    this.boostTimer = Math.max(this.boostTimer, sec);
  }

  showPop(text: string) {
    const pos = this.getArtPos();
    if (pos) this.honks.push({ x: pos[0], y: pos[1], t: this.t, text });
  }

  setRide(ride: RideKind) {
    if (!this.host.profile.state.unlockedRides.includes(ride)) return;
    this.ride = ride;
    this.host.profile.state.ride = ride;
    this.btn.textContent = this.rideSpec().emoji;
    if (this.driving) this.renderHud();
  }

  toggleDrive() {
    if (this.driving) this.stopDrive();
    else this.startDrive();
  }

  startDrive(ride?: RideKind, artOverride?: [number, number]) {
    if (ride && this.host.profile.state.unlockedRides.includes(ride)) this.setRide(ride);
    this.stopFollow();
    const spec = this.rideSpec();
    const tr = this.host.getTraffic();
    const [cx, cy] = artOverride ?? this.host.center();
    const guess = this.artToEnu(cx, cy, this.host.groundH);
    const snap = !spec.flying && !artOverride ? tr?.nearestRoadPoint(guess[0], guess[1]) : null;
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
    if (!this.hideMission) this.spawnMission("pickup");
    this.host.profile.unlockAchievement("first-ride");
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
    if (this.host.onFire?.()) return;
    const spec = this.rideSpec();
    const zOff = spec.flying ? 15 : 2.5;
    const [ax, ay] = this.enuToArt(this.e, this.n, this.u + zOff);
    const label = this.ride === "drone" ? "ZAP! 🛸"
      : this.ride === "police" ? "WEE-WOO! 🚓"
      : this.ride === "supercar" ? "TURBO! 🏎️"
      : this.ride === "heli" ? "CHOPPER! 🚁"
      : this.ride === "carpet" ? "MAGIC! 🧞✨"
      : this.ride === "moto" ? "VROOM! 🏍️"
      : (Math.random() < 0.5 ? "بوق! BEEP!" : "بیپ بیپ! 🚕");
    this.honks.push({ x: ax, y: ay, t: this.t, text: label });
    this.host.onHonk?.();
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      const now = this.audioCtx.currentTime;
      const freqs = this.ride === "police" ? [680, 920] : this.ride === "carpet" ? [523, 784, 1046] : spec.flying ? [660, 880] : [392, 493.88];
      for (const freq of freqs) {
        const osc = this.audioCtx.createOscillator(), gain = this.audioCtx.createGain();
        osc.type = this.ride === "carpet" || spec.flying ? "sine" : "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        if (this.ride === "police" || spec.flying) osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.22);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain); gain.connect(this.audioCtx.destination);
        osc.start(now); osc.stop(now + 0.25);
      }
    } catch { /* audio blocked */ }
  }

  private renderHud() {
    this.touchPad.hidden = !(this.driving && this.showTouch);
    if (this.driving) {
      this.hud.hidden = false;
      const unlocked = RIDES.filter((r) => this.host.profile.state.unlockedRides.includes(r.id));
      const rideBtns = unlocked.map((r) =>
        `<button type="button" class="${this.ride === r.id ? "ride-on" : ""}" data-ride="${r.id}" title="${r.name}">${r.emoji}</button>`
      ).join("");
      this.hud.innerHTML = `
        ${rideBtns}
        <button type="button" class="garage-btn" data-act="garage" title="Open Garage Shop">🔧 🪙${this.host.profile.state.coins}</button>
        <span class="fa">${this.fares > 0 && !this.hideMission ? `Fares:${this.fares}` : "Shift=🔥 · Space=🔫/📯"}</span>
        <button type="button" data-act="pad" title="Toggle Touch Controls">🎮</button>
        <button type="button" data-act="exit">✕</button>
      `;
      this.hud.querySelectorAll<HTMLButtonElement>("[data-ride]").forEach((b) =>
        b.addEventListener("click", () => this.setRide(b.dataset.ride as RideKind)));
      this.hud.querySelector('[data-act="garage"]')?.addEventListener("click", () => this.host.onOpenGarage?.());
      this.hud.querySelector('[data-act="pad"]')?.addEventListener("click", () => {
        this.showTouch = !this.showTouch;
        this.touchPad.hidden = !this.showTouch;
      });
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
    this.trails = this.trails.filter((p) => this.t - p.t < p.life);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    if (this.followId !== null) {
      const pos = this.host.getTraffic()?.getFollowPos(this.followId);
      if (pos) this.host.follow(pos.artX, pos.artY);
      else this.stopFollow();
      return;
    }

    if (!this.driving) return;
    const spec = this.rideSpec();
    const up = this.keys.has("w") || this.keys.has("arrowup");
    const dn = this.keys.has("s") || this.keys.has("arrowdown");
    const lt = this.keys.has("a") || this.keys.has("arrowleft");
    const rt = this.keys.has("d") || this.keys.has("arrowright");
    const nitro = this.keys.has("shift") || this.boostTimer > 0;

    const upgMult = this.host.profile.speedMult;
    const maxV = (nitro ? spec.nitroSpeed : spec.maxSpeed) * upgMult;
    const accel = up ? maxV * 1.45 : dn ? -32 : 0;
    this.speed += accel * dt;
    this.speed *= Math.exp(-dt * (accel ? 1.15 : 3.1));
    this.speed = Math.max(-18, Math.min(maxV, this.speed));

    const steerRate = (lt ? 1 : 0) - (rt ? 1 : 0);
    const turnSpeed = this.ride === "moto" || this.ride === "carpet" ? 3.2 : spec.flying ? 2.95 : 2.65;
    if (steerRate && (Math.abs(this.speed) > 0.3 || spec.flying)) {
      this.ang += steerRate * turnSpeed * dt * (this.speed >= -0.2 ? 1 : -1);
    }
    this.e += Math.cos(this.ang) * this.speed * dt;
    this.n += Math.sin(this.ang) * this.speed * dt;
    const tr = this.host.getTraffic();
    if (tr) this.u += (tr.roadGround(this.e, this.n, this.u) - this.u) * Math.min(1, dt * 8);

    const zDraw = spec.flying ? this.u + 13 + Math.sin(this.t * 4.5) * 1.4 : this.u + 0.5;
    const [ax, ay] = this.enuToArt(this.e, this.n, this.u);
    this.host.follow(ax, ay);

    // Custom Garage Trail / Nitro / Magic Carpet Sparkles
    if (Math.abs(this.speed) > 7 && (nitro || steerRate !== 0 || spec.flying || this.partyMode || this.host.profile.state.trail !== "default")) {
      const [bx, by] = this.enuToArt(this.e - Math.cos(this.ang) * 2.5, this.n - Math.sin(this.ang) * 2.5, zDraw);
      const trailSpec = TRAILS.find((t) => t.id === this.host.profile.state.trail) ?? TRAILS[0];
      const col = this.partyMode || this.host.profile.state.trail === "rainbow"
        ? `hsl(${(this.t * 280) % 360} 95% 62%)`
        : this.ride === "carpet"
          ? (Math.random() < 0.5 ? "#facc15" : "#22d3ee")
          : trailSpec.id !== "default"
            ? trailSpec.colors[Math.floor(Math.random() * trailSpec.colors.length)]
            : nitro
              ? (spec.flying ? "#22d3ee" : Math.random() < 0.5 ? "#f97316" : "#facc15")
              : spec.flying ? "#38bdf8" : "rgba(226,232,240,0.75)";
      this.trails.push({ x: bx, y: by, r: nitro ? 5.8 : 3.9, color: col, t: this.t, life: nitro ? 0.45 : 0.62 });
    }

    if (!this.hideMission && this.mission && Math.hypot(this.e - this.mission.e, this.n - this.mission.n) < 34 + this.host.profile.magnetBonus * 0.25) {
      if (this.mission.stage === "pickup") {
        this.honks.push({ x: ax, y: ay, t: this.t, text: "سوار شد! +Passenger" });
        this.spawnMission("dropoff");
      } else {
        this.fares++;
        this.honks.push({ x: ax, y: ay, t: this.t, text: `خسته نباشید! +25 🪙 🎉` });
        this.host.profile.addCoins(25, 30);
        this.host.onFareComplete?.(this.fares);
        this.spawnMission("pickup");
      }
      this.renderHud();
    }
  }

  /** Shared sprite renderer so both P1 and P2 Co-Op partner draw identically! */
  static drawVehicle(
    ctx: CanvasRenderingContext2D,
    ride: RideKind,
    P: (x: number, y: number, z: number) => [number, number],
    t: number,
    dpr: number,
    nightLights: boolean,
  ) {
    const poly = (pts: Array<[number, number]>, fill: string, alpha = 1) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath(); ctx.fill(); ctx.restore();
    };

    if (ride === "carpet") {
      const bob = 14 + Math.sin(t * 5) * 1.6;
      const [gx, gy] = P(0, 0, 0.1);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.24)";
      ctx.beginPath(); ctx.ellipse(gx, gy, 15 * dpr, 8 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Woven Persian Carpet (crimson border, turquoise center, gold medallion)
      poly([P(3.0, -1.6, bob), P(3.0, 1.6, bob), P(-3.0, 1.6, bob), P(-3.0, -1.6, bob)], "#b91c1c");
      poly([P(2.4, -1.2, bob + 0.1), P(2.4, 1.2, bob + 0.1), P(-2.4, 1.2, bob + 0.1), P(-2.4, -1.2, bob + 0.1)], "#0d9488");
      poly([P(1.1, 0, bob + 0.2), P(0, 0.7, bob + 0.2), P(-1.1, 0, bob + 0.2), P(0, -0.7, bob + 0.2)], "#facc15");
      // Golden corner tassels
      for (const [fx, fy] of [[3.2, -1.6], [3.2, 1.6], [-3.2, -1.6], [-3.2, 1.6]]) {
        const [tx, ty] = P(fx, fy, bob);
        ctx.save(); ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(tx, ty, 2.2 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      return;
    }

    if (ride === "heli") {
      const bob = 15 + Math.sin(t * 4) * 1.1;
      const [gx, gy] = P(0, 0, 0.1);
      const [ux, uy] = P(0, 0, bob);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath(); ctx.ellipse(gx, gy, 15 * dpr, 8 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      // Searchlight beam at night
      if (nightLights) {
        const g = ctx.createRadialGradient(gx, gy, 2 * dpr, gx, gy, 24 * dpr);
        g.addColorStop(0, "rgba(254,240,138,0.45)"); g.addColorStop(1, "rgba(254,240,138,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 24 * dpr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // Fuselage + tail boom + orange rescue stripe
      poly([P(2.8, -1.0, bob), P(2.8, 1.0, bob), P(-1.8, 1.0, bob), P(-1.8, -1.0, bob)], "#f8fafc");
      poly([P(2.6, -0.8, bob + 0.9), P(2.6, 0.8, bob + 0.9), P(0.4, 0.8, bob + 0.9), P(0.4, -0.8, bob + 0.9)], "#38bdf8");
      poly([P(-1.8, -0.3, bob + 0.4), P(-1.8, 0.3, bob + 0.4), P(-4.6, 0.25, bob + 0.7), P(-4.6, -0.25, bob + 0.7)], "#f97316");
      // Spinning rotor blades
      ctx.save();
      ctx.strokeStyle = "rgba(226,232,240,0.75)"; ctx.lineWidth = 2.4 * dpr;
      for (let i = 0; i < 2; i++) {
        const a = t * 24 + i * Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(ux - Math.cos(a) * 19 * dpr, uy - 5 * dpr - Math.sin(a) * 10 * dpr);
        ctx.lineTo(ux + Math.cos(a) * 19 * dpr, uy - 5 * dpr + Math.sin(a) * 10 * dpr);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (ride === "drone") {
      const bob = 12 + Math.sin(t * 4.5) * 1.4;
      const [gx, gy] = P(0, 0, 0.1);
      const [ux, uy] = P(0, 0, bob);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath(); ctx.ellipse(gx, gy, 13 * dpr, 7 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.7)"; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.ellipse(gx, gy, (15 + Math.sin(t * 7) * 3) * dpr, (8 + Math.sin(t * 7) * 1.6) * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#0e7490";
      ctx.beginPath(); ctx.ellipse(ux, uy + 2 * dpr, 14 * dpr, 7.5 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.ellipse(ux, uy, 13 * dpr, 6.5 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath(); ctx.ellipse(ux, uy - 3 * dpr, 6.5 * dpr, 4.5 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = t * 4 + (i / 6) * Math.PI * 2;
        ctx.fillStyle = i % 2 ? "#facc15" : "#38bdf8";
        ctx.beginPath(); ctx.arc(ux + Math.cos(a) * 10 * dpr, uy + Math.sin(a) * 4.8 * dpr, 1.8 * dpr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (ride === "moto") {
      const hl = 1.6, hw = 0.62;
      poly([P(hl, -hw, 0.35), P(hl + 9, -1.8, 0.05), P(hl + 9, 1.8, 0.05), P(hl, hw, 0.35)], "#fff3b0", nightLights ? 0.42 : 0.16);
      poly([P(hl + 0.4, hw + 0.4, 0.02), P(hl + 0.4, -hw - 0.4, 0.02), P(-hl - 0.4, -hw - 0.4, 0.02), P(-hl - 0.4, hw + 0.4, 0.02)], "rgba(0,0,0,0.32)");
      poly([P(hl, -hw, 0.8), P(hl, hw, 0.8), P(-hl, hw, 0.8), P(-hl, -hw, 0.8)], "#ef4444");
      poly([P(0.4, -0.5, 1.45), P(0.4, 0.5, 1.45), P(-0.6, 0.5, 1.45), P(-0.6, -0.5, 1.45)], "#1e293b");
      const [hx, hy] = P(0.05, 0, 1.9);
      ctx.save(); ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath(); ctx.arc(hx, hy, 4.2 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      return;
    }

    if (ride === "police") {
      const hl = 2.75, hw = 1.1;
      poly([P(hl, -hw * 0.6, 0.35), P(hl + 12, -hw * 2.3, 0.05), P(hl + 12, hw * 2.3, 0.05), P(hl, hw * 0.6, 0.35)], "#e0f2fe", nightLights ? 0.45 : 0.16);
      poly([P(hl + 0.5, hw + 0.5, 0.02), P(hl + 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, hw + 0.5, 0.02)], "rgba(0,0,0,0.32)");
      poly([P(hl, -hw, 0.35), P(hl, hw, 0.35), P(-hl, hw, 0.35), P(-hl, -hw, 0.35)], "#065f46");
      poly([P(hl, -hw, 1.05), P(hl, hw, 1.05), P(-hl, hw, 1.05), P(-hl, -hw, 1.05)], "#f8fafc");
      poly([P(hl * 0.3, -hw * 0.82, 1.65), P(hl * 0.3, hw * 0.82, 1.65), P(-hl * 0.48, hw * 0.82, 1.65), P(-hl * 0.48, -hw * 0.82, 1.65)], "#e2e8f0");
      // Flashing red/blue strobe lightbar!
      const [lx, ly] = P(0.05, 0, 1.95);
      const flash = Math.floor(t * 10) % 2 === 0;
      ctx.save();
      ctx.fillStyle = flash ? "#ef4444" : "#3b82f6";
      ctx.beginPath(); ctx.arc(lx - 2.5 * dpr, ly, 3.2 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = flash ? "#3b82f6" : "#ef4444";
      ctx.beginPath(); ctx.arc(lx + 2.5 * dpr, ly, 3.2 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    if (ride === "supercar") {
      const hl = 2.9, hw = 1.18;
      poly([P(hl, -hw * 0.6, 0.3), P(hl + 14, -hw * 2.5, 0.05), P(hl + 14, hw * 2.5, 0.05), P(hl, hw * 0.6, 0.3)], "#fef08a", nightLights ? 0.5 : 0.18);
      poly([P(hl + 0.5, hw + 0.5, 0.02), P(hl + 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, hw + 0.5, 0.02)], "rgba(0,0,0,0.34)");
      poly([P(hl, -hw, 0.3), P(hl, hw, 0.3), P(-hl, hw, 0.3), P(-hl, -hw, 0.3)], "#991b1b");
      poly([P(hl, -hw, 0.85), P(hl, hw, 0.85), P(-hl, hw, 0.85), P(-hl, -hw, 0.85)], "#ef4444");
      poly([P(hl * 0.9, -0.25, 0.9), P(hl * 0.9, 0.25, 0.9), P(-hl * 0.9, 0.25, 0.9), P(-hl * 0.9, -0.25, 0.9)], "#facc15");
      poly([P(hl * 0.25, -hw * 0.72, 1.35), P(hl * 0.25, hw * 0.72, 1.35), P(-hl * 0.45, hw * 0.72, 1.35), P(-hl * 0.45, -hw * 0.72, 1.35)], "#0f172a");
      return;
    }

    // Classic Yellow Tehran Peykan Taxi
    const hl = 2.6, hw = 1.05;
    poly([P(hl, -hw * 0.6, 0.35), P(hl + 11, -hw * 2.2, 0.05), P(hl + 11, hw * 2.2, 0.05), P(hl, hw * 0.6, 0.35)], "#fff3b0", nightLights ? 0.4 : 0.14);
    poly([P(hl + 0.5, hw + 0.5, 0.02), P(hl + 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, -hw - 0.5, 0.02), P(-hl - 0.5, hw + 0.5, 0.02)], "rgba(0,0,0,0.3)");
    poly([P(hl, -hw, 0.3), P(hl, hw, 0.3), P(-hl, hw, 0.3), P(-hl, -hw, 0.3)], "#eab308");
    poly([P(hl, -hw, 1.0), P(hl, hw, 1.0), P(-hl, hw, 1.0), P(-hl, -hw, 1.0)], "#facc15");
    poly([P(hl * 0.3, -hw * 0.82, 1.65), P(hl * 0.3, hw * 0.82, 1.65), P(-hl * 0.48, hw * 0.82, 1.65), P(-hl * 0.48, -hw * 0.82, 1.65)], "#fde047");
    poly([P(0.25, -0.45, 1.85), P(0.25, 0.45, 1.85), P(-0.25, 0.45, 1.85), P(-0.25, -0.45, 1.85)], "#ffffff");
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], dpr: number) {
    if (!this.driving && !this.honks.length && !this.trails.length) return;
    const proj = (e: number, n: number, u: number) => {
      const [ax, ay] = this.enuToArt(e, n, u);
      return toScreen(ax, ay);
    };

    for (const p of this.trails) {
      const a = Math.max(0, 1 - (this.t - p.t) / p.life);
      const [sx, sy] = toScreen(p.x, p.y);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.r * (0.6 + 0.7 * (1 - a)) * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.driving && !this.hideMission && this.mission) {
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

    if (this.driving) {
      const dx = Math.cos(this.ang), dy = Math.sin(this.ang);
      const rx = dy, ry = -dx;
      const P = (x: number, y: number, z: number) => proj(this.e + dx * x + rx * y, this.n + dy * x + ry * y, this.u + z);
      TehranTaxi.drawVehicle(ctx, this.ride, P, this.t, dpr, this.nightLights);

      const [tx, ty] = P(0, 0, 0.2);
      ctx.save();
      ctx.strokeStyle = this.rideSpec().flying ? "rgba(34, 211, 238, 0.85)" : "rgba(250, 204, 21, 0.85)";
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.ellipse(tx, ty, 15 * dpr, 9 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      if (!this.hideMission && this.mission) {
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
