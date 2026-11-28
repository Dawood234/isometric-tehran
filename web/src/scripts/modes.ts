/**
 * Replayable Tehran Arcade Mini-Games:
 *   1. 🏁 Valiasr Street Checkpoint Race (8 holographic gates + speed boosts + Gold/Silver/Bronze medals)
 *   2. 🚕 Crazy Taxi Tehran (90s combo blitz: VIP pickups, +8s time bonuses & big Tehran Coin payouts!)
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";
import type { GameProfile, RideKind } from "./profile.ts";

export interface ModesHost {
  profile: GameProfile;
  getPlayerArtPos(): [number, number] | null;
  startRideAt(ride: RideKind, artX: number, artY: number): void;
  setHideFreeMission(hide: boolean): void;
  giveSpeedBoost(sec: number): void;
  burstFirework(artX: number, artY: number): void;
  launchVictoryFireworks(): void;
  onBeforeStart?: () => void;
}

const RACE_WAYPOINTS: Array<[number, number, string]> = [
  [35.7764, 51.4141, "Valiasr South Gate"],
  [35.7782, 51.4133, "Valiasr Plane Trees"],
  [35.7802, 51.4126, "Mellat North Curve"],
  [35.7808, 51.4105, "Mellat Cineplex Straight"],
  [35.7793, 51.4094, "Mellat Lake Bend"],
  [35.7774, 51.4104, "Park Fountain Chicane"],
  [35.7768, 51.4123, "Niayesh Overpass"],
  [35.7786, 51.4128, "FINISH · Mellat Plaza!"],
];

const TAXI_SPOTS: Array<[number, number, string]> = [
  [35.7788, 51.4128, "Mellat Park Main Gate"],
  [35.7807, 51.4105, "Mellat Cineplex"],
  [35.7779, 51.4107, "Mellat Lake Boathouse"],
  [35.7765, 51.4140, "Valiasr & Niayesh"],
  [35.7812, 51.4135, "Jordan Boulevard"],
  [35.7796, 51.4152, "Africa (Jordan) Towers"],
  [35.7755, 51.4119, "Sabet Pasal Palace"],
  [35.7784, 51.4091, "Mellat West Lawn"],
];

const CSS = `
#modes-hud {
  position: fixed; z-index: 16; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
  padding: 9px 15px; border-radius: 16px;
  background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(10px);
  border: 1.5px solid rgba(250, 204, 21, 0.65); color: #fff;
  box-shadow: 0 8px 28px rgba(0,0,0,0.45);
  font: 700 13px/1.3 ui-sans-serif, system-ui, sans-serif;
  max-width: calc(100vw - 24px);
}
#modes-hud[hidden] { display: none; }
#modes-hud .pill { padding: 2px 9px; border-radius: 999px; background: #facc15; color: #0f172a; font-weight: 800; }
#modes-hud .cyan { color: #38bdf8; }
#modes-hud .green { color: #4ade80; }
#modes-hud button {
  border: 0; border-radius: 999px; padding: 4px 10px; cursor: pointer;
  background: rgba(255,255,255,0.16); color: #fff; font: 700 12px ui-sans-serif, sans-serif;
}
#modes-modal {
  position: fixed; z-index: 22; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: min(370px, calc(100vw - 32px)); padding: 20px; border-radius: 20px; text-align: center;
  background: rgba(15, 23, 42, 0.97); backdrop-filter: blur(14px); color: #fff;
  border: 2px solid rgba(250, 204, 21, 0.75); box-shadow: 0 18px 48px rgba(0,0,0,0.65);
  font: 600 14px/1.45 ui-sans-serif, system-ui, sans-serif;
}
#modes-modal[hidden] { display: none; }
#modes-modal h2 { margin: 0 0 6px; font-size: 22px; }
#modes-modal .medal { font-size: 44px; margin: 4px 0; }
#modes-modal .meta { font-size: 13px; color: #cbd5e1; margin-bottom: 14px; }
#modes-modal .btns { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
#modes-modal button {
  border: 0; border-radius: 12px; padding: 10px 15px; cursor: pointer; font: 700 13px ui-sans-serif, sans-serif;
  background: linear-gradient(90deg, #f59e0b, #ef4444); color: #fff;
}
#modes-modal button.sec { background: rgba(255,255,255,0.14); }
body.video #modes-hud, body.video #modes-modal { display: none; }
`;

interface Pop { x: number; y: number; text: string; color: string; t: number }

export class TehranModes {
  mode: "none" | "race" | "crazy-taxi" = "none";
  private hud: HTMLDivElement;
  private modal: HTMLDivElement;
  private gates: Array<{ x: number; y: number; name: string }> = [];
  private gateIdx = 0;
  private raceElapsed = 0;
  private taxiTime = 0;
  private taxiScore = 0;
  private taxiCombo = 1;
  private taxiFares = 0;
  private taxiStage: "pickup" | "dropoff" = "pickup";
  private taxiTarget: { x: number; y: number; name: string } | null = null;
  private pops: Pop[] = [];
  private t = 0;
  private audioCtx: AudioContext | null = null;

  constructor(private host: ModesHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    this.hud = document.createElement("div");
    this.hud.id = "modes-hud";
    this.hud.hidden = true;
    document.body.appendChild(this.hud);

    this.modal = document.createElement("div");
    this.modal.id = "modes-modal";
    this.modal.hidden = true;
    document.body.appendChild(this.modal);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.mode !== "none") this.stop();
    });
  }

  private beep(f0: number, f1: number, dur = 0.16) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator(), g = this.audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.05, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g); g.connect(this.audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch { /* ignore */ }
  }

  startRace() {
    this.host.onBeforeStart?.();
    this.mode = "race";
    this.modal.hidden = true;
    this.hud.hidden = false;
    this.host.setHideFreeMission(true);
    this.gates = RACE_WAYPOINTS.map(([lat, lon, name]) => {
      const [x, y] = llhToPixel(lat, lon, 1470);
      return { x, y, name };
    });
    this.gateIdx = 0;
    this.raceElapsed = 0;
    const startPt = llhToPixel(35.7756, 51.4146, 1470);
    const ride = this.host.profile.state.ride;
    this.host.startRideAt(ride, startPt[0], startPt[1]);
    this.pops.push({ x: startPt[0], y: startPt[1] - 25, text: "🏁 GO! VALIASR RACE!", color: "#facc15", t: this.t });
    this.beep(523, 1046, 0.25);
    this.renderHud();
  }

  startCrazyTaxi() {
    this.host.onBeforeStart?.();
    this.mode = "crazy-taxi";
    this.modal.hidden = true;
    this.hud.hidden = false;
    this.host.setHideFreeMission(true);
    this.taxiTime = 90;
    this.taxiScore = 0;
    this.taxiCombo = 1;
    this.taxiFares = 0;
    this.taxiStage = "pickup";
    const startPt = llhToPixel(35.7788, 51.4128, 1470);
    const ride = this.host.profile.state.ride;
    this.host.startRideAt(ride, startPt[0], startPt[1]);
    this.pickNextTaxiTarget(startPt[0], startPt[1]);
    this.pops.push({ x: startPt[0], y: startPt[1] - 25, text: "🚕 CRAZY TAXI! 90s GO!", color: "#facc15", t: this.t });
    this.beep(440, 880, 0.25);
    this.renderHud();
  }

  stop() {
    this.mode = "none";
    this.hud.hidden = true;
    this.modal.hidden = true;
    this.host.setHideFreeMission(false);
  }

  private pickNextTaxiTarget(px: number, py: number) {
    const candidates = TAXI_SPOTS.map(([lat, lon, name]) => {
      const [x, y] = llhToPixel(lat, lon, 1470);
      return { x, y, name, d: Math.hypot(x - px, y - py) };
    }).filter((c) => c.d > 140);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? { x: px + 180, y: py - 80, name: "Valiasr St" };
    this.taxiTarget = { x: pick.x, y: pick.y, name: pick.name };
  }

  private renderHud() {
    if (this.mode === "race") {
      const gate = this.gates[this.gateIdx];
      this.hud.innerHTML = `
        <span class="pill">🏁 VALIASR RACE</span>
        <span>⏱️ ${this.raceElapsed.toFixed(1)}s</span>
        <span class="cyan">Gate ${this.gateIdx + 1}/${this.gates.length}: ${gate?.name ?? ""}</span>
        <button type="button" data-act="stop">✕ Quit</button>
      `;
    } else if (this.mode === "crazy-taxi") {
      this.hud.innerHTML = `
        <span class="pill">🚕 CRAZY TAXI</span>
        <span>⏱️ ${Math.ceil(this.taxiTime)}s</span>
        <span class="green">Score: ${this.taxiScore} (${this.taxiCombo}×)</span>
        <span class="cyan">${this.taxiStage === "pickup" ? "🙋 Pickup" : "🏁 Drop-off"}: ${this.taxiTarget?.name ?? ""}</span>
        <button type="button" data-act="stop">✕ Quit</button>
      `;
    } else {
      return;
    }
    this.hud.querySelector('[data-act="stop"]')?.addEventListener("click", () => this.stop());
  }

  private finishRace() {
    const time = this.raceElapsed;
    const medal = time < 34 ? "🥇 GOLD" : time < 48 ? "🥈 SILVER" : "🥉 BRONZE";
    const coins = time < 34 ? 180 : time < 48 ? 110 : 65;
    this.host.profile.recordRace(time, coins);
    this.host.launchVictoryFireworks();
    this.mode = "none";
    this.hud.hidden = true;
    this.host.setHideFreeMission(false);
    this.modal.hidden = false;
    this.modal.innerHTML = `
      <h2>🏁 VALIASR RACE COMPLETE!</h2>
      <div class="medal">${medal}</div>
      <div class="meta">Time: <b>${time.toFixed(1)}s</b> · Best: <b>${this.host.profile.state.bestRaceTime}s</b> · Reward: <b>+${coins} 🪙</b></div>
      <div class="btns">
        <button type="button" data-act="again">🏁 Race Again</button>
        <button type="button" class="sec" data-act="close">Close</button>
      </div>
    `;
    this.modal.querySelector('[data-act="again"]')?.addEventListener("click", () => this.startRace());
    this.modal.querySelector('[data-act="close"]')?.addEventListener("click", () => { this.modal.hidden = true; });
  }

  private finishCrazyTaxi() {
    const score = this.taxiScore;
    const coins = Math.max(40, Math.round(score * 0.45));
    this.host.profile.recordCrazyTaxi(score, coins);
    this.host.launchVictoryFireworks();
    this.mode = "none";
    this.hud.hidden = true;
    this.host.setHideFreeMission(false);
    this.modal.hidden = false;
    this.modal.innerHTML = `
      <h2>🚕 CRAZY TAXI FINISH!</h2>
      <div class="medal">${score >= 450 ? "🏆 LEGEND" : score >= 250 ? "⭐ PRO CABBY" : "🚕 NICE RUN"}</div>
      <div class="meta">Score: <b>${score}</b> · Fares: <b>${this.taxiFares}</b> · Reward: <b>+${coins} 🪙</b></div>
      <div class="btns">
        <button type="button" data-act="again">🚕 Play Again</button>
        <button type="button" class="sec" data-act="close">Close</button>
      </div>
    `;
    this.modal.querySelector('[data-act="again"]')?.addEventListener("click", () => this.startCrazyTaxi());
    this.modal.querySelector('[data-act="close"]')?.addEventListener("click", () => { this.modal.hidden = true; });
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.pops = this.pops.filter((p) => this.t - p.t < 1.5);
    if (this.mode === "none") return;

    const player = this.host.getPlayerArtPos();
    const reach = 52 + this.host.profile.magnetBonus * 0.5;

    if (this.mode === "race") {
      this.raceElapsed += dt;
      const g = this.gates[this.gateIdx];
      if (player && g && Math.hypot(player[0] - g.x, player[1] - g.y) < reach) {
        this.gateIdx++;
        this.host.giveSpeedBoost(1.5);
        this.host.burstFirework(g.x, g.y - 16);
        this.beep(660 + this.gateIdx * 55, 1100 + this.gateIdx * 40, 0.16);
        this.pops.push({ x: g.x, y: g.y - 24, text: `⚡ GATE ${this.gateIdx}/${this.gates.length}! BOOST!`, color: "#4ade80", t: this.t });
        if (this.gateIdx >= this.gates.length) {
          this.finishRace();
          return;
        }
      }
      this.renderHud();
    } else if (this.mode === "crazy-taxi") {
      this.taxiTime -= dt;
      if (this.taxiTime <= 0) {
        this.finishCrazyTaxi();
        return;
      }
      if (player && this.taxiTarget && Math.hypot(player[0] - this.taxiTarget.x, player[1] - this.taxiTarget.y) < reach) {
        if (this.taxiStage === "pickup") {
          this.taxiStage = "dropoff";
          this.beep(587, 880, 0.14);
          this.pops.push({ x: this.taxiTarget.x, y: this.taxiTarget.y - 22, text: "🙋 VIP ON BOARD! GO!", color: "#38bdf8", t: this.t });
        } else {
          this.taxiFares++;
          const pts = 100 * this.taxiCombo;
          this.taxiScore += pts;
          this.taxiCombo = Math.min(5, this.taxiCombo + 1);
          this.taxiTime = Math.min(99, this.taxiTime + 8);
          this.taxiStage = "pickup";
          this.host.burstFirework(this.taxiTarget.x, this.taxiTarget.y - 18);
          this.beep(740, 1320, 0.2);
          this.pops.push({ x: this.taxiTarget.x, y: this.taxiTarget.y - 24, text: `💰 +${pts} PTS · +8s!`, color: "#facc15", t: this.t });
        }
        this.pickNextTaxiTarget(player[0], player[1]);
      }
      this.renderHud();
    }
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], dpr: number) {
    if (this.mode === "none" && !this.pops.length) return;
    const player = this.host.getPlayerArtPos();

    const drawTargetBeacon = (x: number, y: number, color: string, label: string) => {
      const [sx, sy] = toScreen(x, y);
      const pulse = 1 + Math.sin(this.t * 6) * 0.2;
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 4 * dpr;
      ctx.beginPath(); ctx.ellipse(sx, sy, 28 * pulse * dpr, 15 * pulse * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      // Holographic vertical pillar
      const grad = ctx.createLinearGradient(sx, sy, sx, sy - 64 * dpr);
      grad.addColorStop(0, color); grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.4; ctx.fillStyle = grad;
      ctx.fillRect(sx - 16 * dpr, sy - 64 * dpr, 32 * dpr, 64 * dpr);
      ctx.globalAlpha = 1;
      ctx.font = `900 ${12 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.92)"; ctx.fillStyle = "#fff";
      ctx.strokeText(label, sx, sy - 38 * dpr);
      ctx.fillText(label, sx, sy - 38 * dpr);
      ctx.restore();

      // Directional GPS arrow right around player!
      if (player) {
        const [px, py] = toScreen(player[0], player[1]);
        const ang = Math.atan2(sy - py, sx - px);
        const ax = px + Math.cos(ang) * 34 * dpr, ay = py + Math.sin(ang) * 24 * dpr;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = color; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath(); ctx.moveTo(11 * dpr, 0); ctx.lineTo(-6 * dpr, -6 * dpr); ctx.lineTo(-6 * dpr, 6 * dpr); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
    };

    if (this.mode === "race") {
      const cur = this.gates[this.gateIdx];
      const next = this.gates[this.gateIdx + 1];
      if (next) {
        const [nx, ny] = toScreen(next.x, next.y);
        ctx.save(); ctx.globalAlpha = 0.45; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5 * dpr;
        ctx.beginPath(); ctx.ellipse(nx, ny, 22 * dpr, 12 * dpr, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      if (cur) drawTargetBeacon(cur.x, cur.y, this.gateIdx === this.gates.length - 1 ? "#facc15" : "#4ade80", `🏁 GATE ${this.gateIdx + 1}/${this.gates.length}`);
    } else if (this.mode === "crazy-taxi" && this.taxiTarget) {
      drawTargetBeacon(
        this.taxiTarget.x, this.taxiTarget.y,
        this.taxiStage === "pickup" ? "#22d3ee" : "#4ade80",
        this.taxiStage === "pickup" ? `🙋 VIP · ${this.taxiTarget.name}` : `🏁 DROP-OFF · ${this.taxiTarget.name}`,
      );
    }

    for (const p of this.pops) {
      const age = this.t - p.t;
      const [sx, sy] = toScreen(p.x, p.y);
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 1.5);
      ctx.font = `900 ${14 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.lineWidth = 3.5 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.92)"; ctx.fillStyle = p.color;
      ctx.strokeText(p.text, sx, sy - (18 + age * 34) * dpr);
      ctx.fillText(p.text, sx, sy - (18 + age * 34) * dpr);
      ctx.restore();
    }
  }
}
