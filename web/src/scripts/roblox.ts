/**
 * Roblox-Inspired Pack for Isometric Tehran!
 *   1. 🏃‍♂️ Mellat Sky Obby — Floating neon obstacle course over Mellat Park & Valiasr with Checkpoints,
 *      Spinning Red Kill-Lasers ("OOF!" respawn), Green Speed Pads, and a 👑 Finish Crown!
 *   2. 🏭 Mellat Arcade Tycoon — Step-on glowing green Tycoon Pads in Mellat Park to build & upgrade your
 *      4-tier Arcade HQ (Coin Dropper → Arcade Stand → Drone Hangar → Neon Tower) printing passive 🪙!
 *   3. 🐾 Floating Pet Companion — Hatched pets (🐱 🦉 🤖 🛸 🐉 🦅) orbit beside your ride everywhere!
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";
import type { GameProfile, RideKind } from "./profile.ts";

export interface RobloxHost {
  profile: GameProfile;
  getPlayerArtPos(): [number, number] | null;
  startRideAt(ride: RideKind, artX: number, artY: number): void;
  teleportToArt(artX: number, artY: number): void;
  giveSpeedBoost(sec: number): void;
  setHideFreeMission(hide: boolean): void;
  burstFirework(artX: number, artY: number): void;
  launchVictoryFireworks(): void;
  onBeforeStart?: () => void;
}

interface ObbyPad {
  x: number;
  y: number;
  r: number;
  color: string;
  boost?: boolean;
  laser?: { len: number; speed: number; phase: number };
}

interface Pop { x: number; y: number; text: string; color: string; t: number }

const OBBY_COORDS: Array<[number, number, boolean, boolean]> = [
  // [lat, lon, hasBoost, hasSpinningLaser]
  [35.7764, 51.4140, false, false], // Start
  [35.7772, 51.4134, true, false],
  [35.7780, 51.4129, false, true],
  [35.7788, 51.4123, true, false],
  [35.7796, 51.4116, false, true],
  [35.7791, 51.4106, true, false],
  [35.7783, 51.4099, false, true],
  [35.7776, 51.4107, true, false],
  [35.7783, 51.4113, false, false], // Crown Finish!
];

const TYCOON_TIERS = [
  { lv: 1, name: "Coin Dropper", cost: 80, income: 6, color: "#38bdf8" },
  { lv: 2, name: "Arcade Stand", cost: 180, income: 14, color: "#a855f7" },
  { lv: 3, name: "Drone Hangar", cost: 340, income: 26, color: "#f59e0b" },
  { lv: 4, name: "Neon Tower HQ", cost: 580, income: 48, color: "#ec4899" },
];

const CSS = `
#obby-hud {
  position: fixed; z-index: 16; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
  padding: 9px 15px; border-radius: 16px;
  background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(10px);
  border: 1.5px solid rgba(236, 72, 153, 0.75); color: #fff;
  box-shadow: 0 8px 28px rgba(236, 72, 153, 0.25);
  font: 700 13px/1.3 ui-sans-serif, system-ui, sans-serif;
  max-width: calc(100vw - 24px);
}
#obby-hud[hidden] { display: none; }
#obby-hud .pill { padding: 2px 9px; border-radius: 999px; background: linear-gradient(90deg, #ec4899, #8b5cf6); color: #fff; font-weight: 800; }
#obby-hud button {
  border: 0; border-radius: 999px; padding: 4px 10px; cursor: pointer;
  background: rgba(255,255,255,0.16); color: #fff; font: 700 12px ui-sans-serif, sans-serif;
}
#obby-modal {
  position: fixed; z-index: 22; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: min(370px, calc(100vw - 32px)); padding: 20px; border-radius: 20px; text-align: center;
  background: rgba(15, 23, 42, 0.97); backdrop-filter: blur(14px); color: #fff;
  border: 2px solid rgba(236, 72, 153, 0.75); box-shadow: 0 18px 48px rgba(0,0,0,0.65);
  font: 600 14px/1.45 ui-sans-serif, system-ui, sans-serif;
}
#obby-modal[hidden] { display: none; }
#obby-modal h2 { margin: 0 0 6px; font-size: 22px; }
#obby-modal .crown { font-size: 46px; margin: 4px 0; }
#obby-modal .meta { font-size: 13px; color: #cbd5e1; margin-bottom: 14px; }
#obby-modal .btns { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
#obby-modal button {
  border: 0; border-radius: 12px; padding: 10px 15px; cursor: pointer; font: 700 13px ui-sans-serif, sans-serif;
  background: linear-gradient(90deg, #ec4899, #8b5cf6); color: #fff;
}
#obby-modal button.sec { background: rgba(255,255,255,0.14); }
body.video #obby-hud, body.video #obby-modal { display: none; }
`;

export class TehranRoblox {
  obbyActive = false;
  tycoonActive = true;
  private hud: HTMLDivElement;
  private modal: HTMLDivElement;
  private pads: ObbyPad[] = [];
  private checkpoint = 0;
  private elapsed = 0;
  private oofCooldown = 0;
  private tycoonPos: [number, number];
  private tycoonTimer = 5;
  private tycoonBank = 0;
  private petPos: [number, number] | null = null;
  private pops: Pop[] = [];
  private t = 0;
  private audioCtx: AudioContext | null = null;

  constructor(private host: RobloxHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    this.tycoonPos = llhToPixel(35.77883, 51.41288, 1470);

    this.hud = document.createElement("div");
    this.hud.id = "obby-hud";
    this.hud.hidden = true;
    document.body.appendChild(this.hud);

    this.modal = document.createElement("div");
    this.modal.id = "obby-modal";
    this.modal.hidden = true;
    document.body.appendChild(this.modal);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.obbyActive) this.stopObby();
    });
  }

  private sfx(f0: number, f1: number, dur = 0.16, type: OscillatorType = "triangle") {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator(), g = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.05, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g); g.connect(this.audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch { /* ignore */ }
  }

  startObby() {
    this.host.onBeforeStart?.();
    this.obbyActive = true;
    this.modal.hidden = true;
    this.hud.hidden = false;
    this.host.setHideFreeMission(true);

    const colors = ["#06b6d4", "#22c55e", "#f59e0b", "#ec4899", "#8b5cf6", "#38bdf8", "#f43f5e", "#10b981", "#facc15"];
    this.pads = OBBY_COORDS.map(([lat, lon, boost, hasLaser], i) => {
      const [x, y] = llhToPixel(lat, lon, 1470);
      return {
        x, y,
        r: i === OBBY_COORDS.length - 1 ? 46 : 38,
        color: colors[i % colors.length],
        boost,
        laser: hasLaser ? { len: 46, speed: 2.1 + i * 0.2, phase: i * 1.1 } : undefined,
      };
    });
    this.checkpoint = 0;
    this.elapsed = 0;
    this.oofCooldown = 0;
    const p0 = this.pads[0];
    const ride = this.host.profile.state.ride;
    this.host.startRideAt(ride, p0.x, p0.y);
    this.pops.push({ x: p0.x, y: p0.y - 26, text: "🏃 SKY OBBY! GO!", color: "#ec4899", t: this.t });
    this.sfx(523, 1046, 0.24);
    this.renderHud();
  }

  stopObby() {
    this.obbyActive = false;
    this.hud.hidden = true;
    this.modal.hidden = true;
    this.host.setHideFreeMission(false);
  }

  focusTycoon() {
    const ride = this.host.profile.state.ride;
    this.host.startRideAt(ride, this.tycoonPos[0] - 40, this.tycoonPos[1] + 25);
    this.pops.push({ x: this.tycoonPos[0], y: this.tycoonPos[1] - 32, text: "🏭 MELLAT TYCOON BASE!", color: "#4ade80", t: this.t });
  }

  private renderHud() {
    this.hud.innerHTML = `
      <span class="pill">🏃 MELLAT SKY OBBY</span>
      <span>⏱️ ${this.elapsed.toFixed(1)}s</span>
      <span style="color:#fde047">Stage ${this.checkpoint + 1}/${this.pads.length}</span>
      <span style="color:#38bdf8">Dodge 🔴 Lasers!</span>
      <button type="button" data-act="stop">✕ Quit</button>
    `;
    this.hud.querySelector('[data-act="stop"]')?.addEventListener("click", () => this.stopObby());
  }

  private finishObby() {
    const time = this.elapsed;
    const coins = time < 32 ? 200 : 140;
    this.host.profile.recordObby(time, coins);
    this.host.launchVictoryFireworks();
    this.obbyActive = false;
    this.hud.hidden = true;
    this.host.setHideFreeMission(false);
    this.modal.hidden = false;
    this.modal.innerHTML = `
      <h2>👑 SKY OBBY COMPLETE!</h2>
      <div class="crown">👑</div>
      <div class="meta">Cleared in <b>${time.toFixed(1)}s</b> · Best: <b>${this.host.profile.state.bestObbyTime}s</b> · Reward: <b>+${coins} 🪙</b></div>
      <div class="btns">
        <button type="button" data-act="again">🏃 Obby Again</button>
        <button type="button" class="sec" data-act="close">Close</button>
      </div>
    `;
    this.modal.querySelector('[data-act="again"]')?.addEventListener("click", () => this.startObby());
    this.modal.querySelector('[data-act="close"]')?.addEventListener("click", () => { this.modal.hidden = true; });
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.pops = this.pops.filter((p) => this.t - p.t < 1.5);
    if (this.oofCooldown > 0) this.oofCooldown = Math.max(0, this.oofCooldown - dt);

    const player = this.host.getPlayerArtPos();

    // Floating Pet Companion smooth follow
    if (player && this.host.profile.activePet) {
      const tx = player[0] - 24 + Math.cos(this.t * 3.2) * 8;
      const ty = player[1] - 18 + Math.sin(this.t * 4.5) * 6;
      if (!this.petPos) this.petPos = [tx, ty];
      else {
        this.petPos[0] += (tx - this.petPos[0]) * Math.min(1, dt * 7);
        this.petPos[1] += (ty - this.petPos[1]) * Math.min(1, dt * 7);
      }
    } else {
      this.petPos = null;
    }

    // Mellat Arcade Tycoon passive coin printer & step-on pad
    const tyLv = this.host.profile.state.tycoonLevel;
    if (tyLv > 0) {
      this.tycoonTimer -= dt;
      if (this.tycoonTimer <= 0) {
        this.tycoonTimer = 6.0;
        const inc = TYCOON_TIERS[tyLv - 1]?.income ?? 6;
        this.tycoonBank = Math.min(500, this.tycoonBank + inc);
      }
    }
    if (player && this.tycoonActive) {
      // Collect bank coins by passing near base
      if (this.tycoonBank > 0 && Math.hypot(player[0] - this.tycoonPos[0], player[1] - this.tycoonPos[1]) < 46) {
        const take = this.tycoonBank;
        this.tycoonBank = 0;
        this.host.profile.addCoins(take, Math.round(take * 0.5));
        this.pops.push({ x: this.tycoonPos[0], y: this.tycoonPos[1] - 24, text: `🏭 +${take} 🪙 COLLECTED!`, color: "#4ade80", t: this.t });
        this.sfx(700, 1100, 0.14);
      }
      // Step-on green upgrade pad (shifted +42px right of base)
      const nextTier = TYCOON_TIERS[tyLv];
      if (nextTier && Math.hypot(player[0] - (this.tycoonPos[0] + 46), player[1] - (this.tycoonPos[1] + 10)) < 26) {
        if (this.host.profile.upgradeTycoon(nextTier.cost)) {
          this.host.burstFirework(this.tycoonPos[0], this.tycoonPos[1] - 20);
          this.pops.push({ x: this.tycoonPos[0], y: this.tycoonPos[1] - 32, text: `🏭 BUILT ${nextTier.name.toUpperCase()}!`, color: "#facc15", t: this.t });
        }
      }
    }

    if (!this.obbyActive) return;
    this.elapsed += dt;
    if (player) {
      // Check next checkpoint pad
      const nextPad = this.pads[this.checkpoint + 1];
      if (nextPad && Math.hypot(player[0] - nextPad.x, player[1] - nextPad.y) < nextPad.r + 12) {
        this.checkpoint++;
        if (nextPad.boost) this.host.giveSpeedBoost(1.6);
        this.host.burstFirework(nextPad.x, nextPad.y - 16);
        this.sfx(600 + this.checkpoint * 60, 1100 + this.checkpoint * 50, 0.16);
        this.pops.push({
          x: nextPad.x, y: nextPad.y - 24,
          text: this.checkpoint === this.pads.length - 1 ? "👑 CROWN!" : `🚩 CHECKPOINT ${this.checkpoint}!`,
          color: "#4ade80", t: this.t,
        });
        if (this.checkpoint >= this.pads.length - 1) {
          this.finishObby();
          return;
        }
      }

      // Check spinning red kill-lasers on nearby pads!
      if (this.oofCooldown <= 0) {
        for (const pad of this.pads) {
          if (!pad.laser) continue;
          const ang = this.t * pad.laser.speed + pad.laser.phase;
          const lx = Math.cos(ang), ly = Math.sin(ang);
          const rx = player[0] - pad.x, ry = player[1] - pad.y;
          const proj = rx * lx + ry * ly;
          if (Math.abs(proj) < pad.laser.len && Math.abs(rx * ly - ry * lx) < 12) {
            this.oofCooldown = 1.1;
            const cp = this.pads[this.checkpoint];
            this.host.teleportToArt(cp.x, cp.y);
            this.pops.push({ x: cp.x, y: cp.y - 26, text: "💥 OOF! BACK TO CHECKPOINT!", color: "#f43f5e", t: this.t });
            this.sfx(220, 75, 0.25, "sawtooth");
            break;
          }
        }
      }
    }
    this.renderHud();
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], dpr: number) {
    // 1. Draw Mellat Arcade Tycoon Base & Step-On Pad in Mellat Park
    if (this.tycoonActive) {
      const tyLv = this.host.profile.state.tycoonLevel;
      const [bx, by] = toScreen(this.tycoonPos[0], this.tycoonPos[1]);
      const tier = tyLv > 0 ? TYCOON_TIERS[tyLv - 1] : null;
      const nextTier = TYCOON_TIERS[tyLv];

      ctx.save();
      // Tycoon base floor mat
      ctx.fillStyle = "rgba(15,23,42,0.72)";
      ctx.strokeStyle = tier ? tier.color : "#4ade80";
      ctx.lineWidth = 2.2 * dpr;
      ctx.beginPath(); ctx.ellipse(bx, by, 28 * dpr, 15 * dpr, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (tier) {
        // Isometric Tycoon Building rising per level!
        const h = (12 + tyLv * 9) * dpr;
        ctx.fillStyle = tier.color; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath(); ctx.roundRect(bx - 12 * dpr, by - h, 24 * dpr, h, 4 * dpr); ctx.fill(); ctx.stroke();
        ctx.font = `800 ${10 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
        ctx.fillStyle = "#fff";
        ctx.fillText(`🏭 Lv.${tyLv}${this.tycoonBank > 0 ? ` · 🪙${this.tycoonBank}` : ""}`, bx, by - h - 7 * dpr);
      } else {
        ctx.font = `800 ${10 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
        ctx.fillStyle = "#4ade80";
        ctx.fillText("🏭 TYCOON PLOT", bx, by - 14 * dpr);
      }

      // Step-on glowing green upgrade button pad
      if (nextTier) {
        const [px, py] = toScreen(this.tycoonPos[0] + 46, this.tycoonPos[1] + 10);
        const canAfford = this.host.profile.state.coins >= nextTier.cost;
        ctx.fillStyle = canAfford ? "rgba(34, 197, 94, 0.85)" : "rgba(100, 116, 139, 0.72)";
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath(); ctx.ellipse(px, py, 16 * dpr, 9 * dpr, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = `800 ${9.5 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
        ctx.fillStyle = "#fff";
        ctx.fillText(`+${nextTier.name} (${nextTier.cost}🪙)`, px, py - 12 * dpr);
      }
      ctx.restore();
    }

    // 2. Draw Mellat Sky Obby neon platforms, checkpoints, spinning lasers & Crown
    if (this.obbyActive) {
      // Connecting neon path line
      ctx.save();
      ctx.strokeStyle = "rgba(236, 72, 153, 0.45)";
      ctx.lineWidth = 3 * dpr;
      ctx.setLineDash([6 * dpr, 6 * dpr]);
      ctx.beginPath();
      this.pads.forEach((p, i) => {
        const [sx, sy] = toScreen(p.x, p.y);
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();

      this.pads.forEach((pad, i) => {
        const [sx, sy] = toScreen(pad.x, pad.y);
        const reached = i <= this.checkpoint;
        const isNext = i === this.checkpoint + 1;
        const pulse = isNext ? 1 + Math.sin(this.t * 6) * 0.14 : 1;

        ctx.save();
        ctx.fillStyle = reached ? "rgba(34,197,94,0.38)" : "rgba(15,23,42,0.82)";
        ctx.strokeStyle = reached ? "#4ade80" : pad.color;
        ctx.lineWidth = (isNext ? 4 : 2.5) * dpr;
        ctx.beginPath();
        ctx.ellipse(sx, sy, pad.r * 0.75 * pulse * dpr, pad.r * 0.42 * pulse * dpr, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Spinning red kill-laser bar
        if (pad.laser) {
          const ang = this.t * pad.laser.speed + pad.laser.phase;
          const [x1, y1] = toScreen(pad.x - Math.cos(ang) * pad.laser.len, pad.y - Math.sin(ang) * pad.laser.len);
          const [x2, y2] = toScreen(pad.x + Math.cos(ang) * pad.laser.len, pad.y + Math.sin(ang) * pad.laser.len);
          ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 6 * dpr; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2 * dpr;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }

        ctx.font = `900 ${11.5 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
        ctx.fillStyle = "#fff";
        const tag = i === this.pads.length - 1 ? "👑 FINISH" : i === 0 ? "START" : pad.boost ? `⚡ CP ${i}` : `🚩 ${i}`;
        ctx.fillText(tag, sx, sy - 16 * dpr);
        ctx.restore();
      });
    }

    // 3. Draw Floating Pet Companion orbiting the player!
    const pet = this.host.profile.activePet;
    if (pet && this.petPos) {
      const [sx, sy] = toScreen(this.petPos[0], this.petPos[1]);
      ctx.save();
      ctx.fillStyle = "rgba(15,23,42,0.84)"; ctx.strokeStyle = pet.color; ctx.lineWidth = 2.2 * dpr;
      ctx.beginPath(); ctx.arc(sx, sy, 13 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = `${15 * dpr}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(pet.emoji, sx, sy);
      ctx.restore();
    }

    // 4. Floating popups
    for (const p of this.pops) {
      const age = this.t - p.t;
      const [sx, sy] = toScreen(p.x, p.y);
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 1.5);
      ctx.font = `900 ${13.5 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.lineWidth = 3.5 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.92)"; ctx.fillStyle = p.color;
      ctx.strokeText(p.text, sx, sy - (18 + age * 34) * dpr);
      ctx.fillText(p.text, sx, sy - (18 + age * 34) * dpr);
      ctx.restore();
    }
  }
}
