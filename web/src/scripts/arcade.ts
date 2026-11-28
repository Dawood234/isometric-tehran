/**
 * Mellat Park Arcade ("بازی پارک ملت", press "J" or click 🎮 button):
 * Built for gamers who know Mellat Park, Valiasr, Jordan, and Tabiat Bridge!
 *   1. 60-Second Mellat Coin Rush: spinning gold coins + 5x Star Coins across Mellat Park, Lake, Valiasr & Tabiat
 *      with combo multipliers, retro 8-bit synth SFX, and saved High Score
 *   2. Fireworks Over Mellat Lake (🎆): booming multi-color fireworks bursts + Shift-click anywhere to launch!
 *   3. Alien UFO Visit (🛸): glowing saucer zooms over Mellat Park & beams objects skyward!
 *   4. Golden Supply Drop (🪂): race to a parachute loot crate in Mellat Park / Jordan for +500 bonus points!
 *   5. Neon Party Mode (🪩): turns Mellat Park Lake & your ride into a glowing laser-beam disco!
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";
import type { RideKind } from "./taxi.ts";
import type { GameProfile } from "./profile.ts";

export interface ArcadeHost {
  profile: GameProfile;
  getPlayerArtPos(): [number, number] | null;
  startRide(ride: RideKind): void;
  startBoss(): void;
  openHub(tab?: "campaign" | "arcade" | "garage" | "coop" | "trophies"): void;
  startRace(): void;
  startCrazyTaxi(): void;
  setPartyMode(on: boolean): void;
  setNightMode(): void;
  onCoopFirework?: (x: number, y: number) => void;
  go(x: number, y: number, widthM: number, label: string): void;
}

interface Coin { x: number; y: number; star: boolean; taken: boolean; phase: number }
interface Spark { x: number; y: number; vx: number; vy: number; color: string; life: number; maxLife: number; size: number }
interface FloatText { x: number; y: number; text: string; color: string; t: number }
interface SupplyDrop { x: number; y: number; alt: number; landed: boolean; label: string }
interface Ufo { x: number; y: number; tx: number; ty: number; stage: "in" | "beam" | "out"; timer: number; bob: number }

const CSS = `
#arcade-toggle { order: 0; font-size: 18px; background: linear-gradient(135deg, #06b6d4, #6366f1) !important; color: #fff !important; }
#arcade-panel {
  position: fixed; z-index: 15; top: calc(62px + env(safe-area-inset-top, 0px));
  right: calc(60px + env(safe-area-inset-right, 0px));
  width: min(310px, calc(100vw - 24px)); padding: 12px; border-radius: 16px;
  background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(12px);
  color: #f8fafc; box-shadow: 0 10px 36px rgba(0,0,0,0.45);
  border: 1px solid rgba(56, 189, 248, 0.35);
  font: 500 12.5px/1.4 ui-sans-serif, system-ui, sans-serif;
  display: flex; flex-direction: column; gap: 9px;
}
#arcade-panel[hidden] { display: none; }
#arcade-panel header { display: flex; justify-content: space-between; align-items: center; }
#arcade-panel header h3 { margin: 0; font-size: 14.5px; font-weight: 800; display: flex; gap: 7px; align-items: baseline; }
#arcade-panel header .fa { color: #38bdf8; font-size: 12.5px; font-weight: 600; }
#arcade-panel header button { border: 0; background: transparent; color: #94a3b8; font-size: 18px; cursor: pointer; }
.arc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.arc-btn {
  border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; padding: 8px 9px;
  background: rgba(255,255,255,0.08); color: #f8fafc; cursor: pointer;
  font: 700 12px/1.25 ui-sans-serif, sans-serif; text-align: left; display: flex; align-items: center; gap: 6px;
  transition: transform 0.12s, background 0.15s, border-color 0.15s;
}
.arc-btn:hover { background: rgba(255,255,255,0.16); border-color: rgba(56, 189, 248, 0.6); transform: translateY(-1px); }
.arc-btn.rush { grid-column: 1 / -1; background: linear-gradient(90deg, #f59e0b, #ef4444); border: 0; justify-content: center; font-size: 13px; padding: 10px; }
.arc-btn.on { background: linear-gradient(90deg, #06b6d4, #8b5cf6); border-color: transparent; }
.arc-stats {
  display: flex; justify-content: space-between; padding: 6px 10px; border-radius: 10px;
  background: rgba(255,255,255,0.06); font: 700 12px ui-monospace, monospace; color: #fde047;
}
.arc-tip { font-size: 11px; color: #94a3b8; text-align: center; }
#rush-banner {
  position: fixed; z-index: 15; left: 50%; top: calc(14px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; gap: 14px; align-items: center;
  padding: 7px 16px; border-radius: 999px; background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(250, 204, 21, 0.55); color: #fff;
  font: 800 14px ui-monospace, monospace; box-shadow: 0 6px 24px rgba(0,0,0,0.4);
}
#rush-banner[hidden] { display: none; }
#rush-banner .gold { color: #facc15; }
#rush-banner .combo { color: #38bdf8; }
body.video #arcade-toggle, body.video #arcade-panel, body.video #rush-banner { display: none; }
`;

const BEST_KEY = "isometric-tehran-arcade-best-v1";
const FW_COLORS = ["#facc15", "#38bdf8", "#fb7185", "#4ade80", "#c084fc", "#fb923c", "#ffffff"];

export class TehranArcade {
  partyMode = false;
  private btn: HTMLButtonElement;
  private panel: HTMLDivElement;
  private banner: HTMLDivElement;
  private openState = false;
  private rushActive = false;
  private rushTime = 0;
  private score = 0;
  private best = 0;
  private combo = 1;
  private comboTimer = 0;
  private coins: Coin[] = [];
  private sparks: Spark[] = [];
  private floats: FloatText[] = [];
  private drop: SupplyDrop | null = null;
  private ufo: Ufo | null = null;
  private fwBurstQueue: number[] = [];
  private mellatLake: [number, number];
  private mellatCineplex: [number, number];
  private t = 0;
  private audioCtx: AudioContext | null = null;

  constructor(private host: ArcadeHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    this.mellatLake = llhToPixel(35.7782, 51.4109, 1470);
    this.mellatCineplex = llhToPixel(35.7745, 51.4084, 1455);
    try { this.best = Number(localStorage.getItem(BEST_KEY) ?? "0") || 0; } catch { /* ignore */ }

    this.btn = document.createElement("button");
    this.btn.id = "arcade-toggle";
    this.btn.type = "button";
    this.btn.title = "Mellat Park Arcade · بازی پارک ملت (J)";
    this.btn.setAttribute("aria-label", "Open Mellat Park Arcade");
    this.btn.setAttribute("aria-pressed", "false");
    this.btn.textContent = "🎮";
    this.btn.addEventListener("click", () => this.toggle());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    this.panel = document.createElement("div");
    this.panel.id = "arcade-panel";
    this.panel.hidden = true;
    document.body.appendChild(this.panel);

    this.banner = document.createElement("div");
    this.banner.id = "rush-banner";
    this.banner.hidden = true;
    document.body.appendChild(this.banner);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key.toLowerCase() === "j") this.toggle();
    });

    this.renderPanel();
  }

  toggle(force?: boolean) {
    this.openState = force ?? !this.openState;
    this.panel.hidden = !this.openState;
    this.btn.setAttribute("aria-pressed", String(this.openState));
  }

  private tone(freq: number, endFreq: number, dur = 0.14, type: OscillatorType = "triangle", vol = 0.05) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const g = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g); g.connect(this.audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.01);
    } catch { /* audio blocked */ }
  }

  private renderPanel() {
    this.panel.innerHTML = `
      <header>
        <h3><span>🎮 Mellat Arcade</span><span class="fa" dir="rtl">بازی پارک ملت</span></h3>
        <button type="button" aria-label="Close">×</button>
      </header>
      <div class="arc-stats">
        <span>🪙 BANK: ${this.host.profile.state.coins}</span>
        <span>🏆 BEST: ${this.best}</span>
      </div>
      <div class="arc-grid">
        <button type="button" class="arc-btn rush" style="background:linear-gradient(90deg,#0ea5e9,#6366f1);" data-act="hub">🎮 Full Game Hub · Garage · 2P Co-Op</button>
        <button type="button" class="arc-btn rush" style="background:linear-gradient(90deg,#dc2626,#9333ea);" data-act="boss">🤖 Defend Mellat Park! (Boss Battle)</button>
        <button type="button" class="arc-btn" data-act="race">🏁 Valiasr Race</button>
        <button type="button" class="arc-btn" data-act="crazy">🚕 Crazy Taxi</button>
        <button type="button" class="arc-btn rush" data-act="rush">${this.rushActive ? "⏱️ Restart 60s Coin Rush!" : "🪙 60s Mellat Coin Rush!"}</button>
        <button type="button" class="arc-btn" data-act="fireworks">🎆 Fireworks</button>
        <button type="button" class="arc-btn" data-act="ufo">👾 Alien UFO</button>
        <button type="button" class="arc-btn" data-act="drop">🪂 Loot Airdrop</button>
        <button type="button" class="arc-btn ${this.partyMode ? "on" : ""}" data-act="party">🪩 Neon Party</button>
      </div>
      <div class="arc-tip">H = Game Hub · K = Boss Battle · Shift+Click = Fireworks 🎆</div>
    `;
    this.panel.querySelector("header button")?.addEventListener("click", () => this.toggle(false));
    this.panel.querySelector('[data-act="hub"]')?.addEventListener("click", () => { this.toggle(false); this.host.openHub("campaign"); });
    this.panel.querySelector('[data-act="boss"]')?.addEventListener("click", () => { this.toggle(false); this.host.startBoss(); });
    this.panel.querySelector('[data-act="race"]')?.addEventListener("click", () => { this.toggle(false); this.host.startRace(); });
    this.panel.querySelector('[data-act="crazy"]')?.addEventListener("click", () => { this.toggle(false); this.host.startCrazyTaxi(); });
    this.panel.querySelector('[data-act="rush"]')?.addEventListener("click", () => this.startCoinRush());
    this.panel.querySelector('[data-act="fireworks"]')?.addEventListener("click", () => this.launchFireworksShow());
    this.panel.querySelector('[data-act="ufo"]')?.addEventListener("click", () => this.spawnUfo());
    this.panel.querySelector('[data-act="drop"]')?.addEventListener("click", () => this.spawnSupplyDrop());
    this.panel.querySelector('[data-act="party"]')?.addEventListener("click", () => this.toggleParty());
  }

  /** Scatter 28 spinning gold coins + 5 giant turquoise Star Coins around Mellat Park, Lake, Valiasr & Jordan! */
  startCoinRush() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.rushTime = 60;
    this.rushActive = true;
    this.coins = [];
    // Center around Mellat Park / Valiasr / Jordan (or current player position if already driving elsewhere)
    const center = this.host.getPlayerArtPos() ?? llhToPixel(35.77883, 51.41288, 1475);
    if (!this.host.getPlayerArtPos()) {
      this.host.go(center[0], center[1], 680, "");
      this.host.startRide("drone");
    }
    // Create fun curved trails & rings of coins right over Mellat Park lake, paths, and Valiasr Street
    for (let i = 0; i < 32; i++) {
      const ring = i < 10 ? 0 : i < 22 ? 1 : 2;
      const rad = ring === 0 ? 180 + (i % 3) * 35 : ring === 1 ? 380 + (i % 4) * 40 : 620 + (i % 5) * 45;
      const ang = (i / (ring === 0 ? 10 : ring === 1 ? 12 : 10)) * Math.PI * 2 + ring * 0.4;
      this.coins.push({
        x: center[0] + Math.cos(ang) * rad,
        y: center[1] + Math.sin(ang) * rad * 0.72,
        star: i % 6 === 0,
        taken: false,
        phase: i * 0.6,
      });
    }
    this.banner.hidden = false;
    this.tone(523, 784, 0.2, "square", 0.045);
    this.toggle(false);
    this.renderPanel();
  }

  launchFireworksShow(atArtX?: number, atArtY?: number) {
    if (atArtX !== undefined && atArtY !== undefined) {
      this.burstFirework(atArtX, atArtY);
      this.host.onCoopFirework?.(atArtX, atArtY);
      return;
    }
    this.host.setNightMode();
    const [lx, ly] = this.mellatLake;
    this.host.go(lx, ly, 900, "");
    this.burstFirework(lx, ly - 50);
    this.host.onCoopFirework?.(lx, ly - 50);
    this.fwBurstQueue = [0.35, 0.7, 1.1, 1.5, 1.95, 2.4, 2.9];
  }

  burstFirework(artX: number, artY: number) {
    const col1 = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const col2 = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
      const spd = 70 + Math.random() * 190;
      this.sparks.push({
        x: artX, y: artY,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 45,
        color: i % 2 ? col1 : col2,
        life: 0.9 + Math.random() * 0.65, maxLife: 1.55,
        size: 2.6 + Math.random() * 2.4,
      });
    }
    this.tone(180 + Math.random() * 120, 60, 0.22, "sawtooth", 0.04);
  }

  spawnUfo() {
    const [lx, ly] = this.mellatLake;
    this.host.go(lx, ly, 950, "");
    this.ufo = { x: lx - 680, y: ly - 420, tx: lx + 15, ty: ly - 25, stage: "in", timer: 0, bob: 0 };
    this.host.profile.unlockAchievement("ufo-spotter");
    this.tone(320, 880, 0.45, "sine", 0.045);
    this.toggle(false);
  }

  spawnSupplyDrop() {
    const base = this.host.getPlayerArtPos() ?? this.mellatLake;
    const ang = Math.random() * Math.PI * 2, dist = 260 + Math.random() * 260;
    const names = ["🍕 Giant Pizza Crate", "🍦 Saffron Ice Cream Drop", "⚡ Turbo Loot Box"];
    this.drop = {
      x: base[0] + Math.cos(ang) * dist,
      y: base[1] + Math.sin(ang) * dist * 0.72,
      alt: 280,
      landed: false,
      label: names[Math.floor(Math.random() * names.length)],
    };
    this.floats.push({ x: this.drop.x, y: this.drop.y - 40, text: `🪂 ${this.drop.label} incoming!`, color: "#38bdf8", t: this.t });
    this.tone(440, 660, 0.2, "triangle", 0.045);
    if (!this.host.getPlayerArtPos()) this.host.startRide("peykan");
    this.toggle(false);
  }

  toggleParty() {
    this.partyMode = !this.partyMode;
    this.host.setPartyMode(this.partyMode);
    if (this.partyMode) {
      this.host.setNightMode();
      this.launchFireworksShow();
      this.host.profile.unlockAchievement("party-mode");
    }
    this.renderPanel();
  }

  private addScore(pts: number, x: number, y: number, label?: string) {
    this.score += pts;
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem(BEST_KEY, String(this.best)); } catch { /* ignore */ }
    }
    this.floats.push({ x, y, text: label ?? `+${pts}`, color: "#facc15", t: this.t });
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;

    // Queued Mellat Park Lake firework show bursts
    if (this.fwBurstQueue.length) {
      this.fwBurstQueue = this.fwBurstQueue.map((w) => w - dt);
      while (this.fwBurstQueue.length && this.fwBurstQueue[0] <= 0) {
        this.fwBurstQueue.shift();
        const [lx, ly] = this.mellatLake;
        this.burstFirework(lx + (Math.random() - 0.5) * 320, ly + (Math.random() - 0.5) * 180 - 60);
      }
    }

    // Fireworks sparks physics (in art px)
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 170 * dt;
      s.vx *= Math.exp(-dt * 1.4);
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    this.floats = this.floats.filter((f) => this.t - f.t < 1.6);

    // UFO animation over Mellat Park
    if (this.ufo) {
      this.ufo.bob += dt * 4;
      if (this.ufo.stage === "in") {
        this.ufo.x += (this.ufo.tx - this.ufo.x) * Math.min(1, dt * 2.2);
        this.ufo.y += (this.ufo.ty - this.ufo.y) * Math.min(1, dt * 2.2);
        if (Math.hypot(this.ufo.tx - this.ufo.x, this.ufo.ty - this.ufo.y) < 12) {
          this.ufo.stage = "beam"; this.ufo.timer = 5.5;
          this.floats.push({ x: this.ufo.x, y: this.ufo.y - 40, text: "🛸 Scanning Mellat Park!", color: "#4ade80", t: this.t });
        }
      } else if (this.ufo.stage === "beam") {
        this.ufo.timer -= dt;
        this.ufo.x += Math.sin(this.t * 1.6) * 28 * dt;
        if (this.ufo.timer <= 0) {
          this.ufo.stage = "out";
          this.tone(880, 1760, 0.35, "sine", 0.045);
        }
      } else {
        this.ufo.x += 620 * dt;
        this.ufo.y -= 380 * dt;
        if (this.ufo.x > this.ufo.tx + 1200) this.ufo = null;
      }
    }

    // Parachute Supply Drop
    const player = this.host.getPlayerArtPos();
    if (this.drop) {
      if (!this.drop.landed) {
        this.drop.alt = Math.max(0, this.drop.alt - 58 * dt);
        if (this.drop.alt === 0) this.drop.landed = true;
      }
      if (player && this.drop.landed && Math.hypot(player[0] - this.drop.x, player[1] - this.drop.y) < 46 + this.host.profile.magnetBonus * 0.5) {
        this.addScore(500, this.drop.x, this.drop.y, `${this.drop.label} +80 🪙! 🎉`);
        this.host.profile.addCoins(80, 90);
        this.burstFirework(this.drop.x, this.drop.y - 20);
        this.tone(587, 1174, 0.25, "square", 0.05);
        this.drop = null;
        this.renderPanel();
      }
    }

    // 60s Mellat Coin Rush
    if (this.rushActive) {
      this.rushTime = Math.max(0, this.rushTime - dt);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }
      if (player) {
        const grabR = 42 + this.host.profile.magnetBonus;
        for (const c of this.coins) {
          if (c.taken) continue;
          if (Math.hypot(player[0] - c.x, player[1] - c.y) < grabR) {
            c.taken = true;
            const pts = (c.star ? 250 : 50) * this.combo;
            this.addScore(pts, c.x, c.y, c.star ? `⭐ +${pts} (x${this.combo})` : `+${pts}`);
            this.combo = Math.min(8, this.combo + 1);
            this.comboTimer = 4.2;
            this.tone(c.star ? 880 : 660, c.star ? 1320 : 990, 0.13, "square", 0.04);
          }
        }
      }
      const remaining = this.coins.filter((c) => !c.taken).length;
      this.banner.innerHTML = `<span>⏱️ ${Math.ceil(this.rushTime)}s</span><span class="gold">🪙 ${this.score}</span><span class="combo">x${this.combo}</span><span>Left: ${remaining}</span>`;
      if (this.rushTime <= 0 || remaining === 0) {
        this.rushActive = false;
        const collected = this.coins.filter((c) => c.taken).length;
        this.host.profile.recordCoinRush(collected);
        const msg = remaining === 0 ? `🏆 ALL COINS! SCORE: ${this.score}` : `⏱️ TIME! SCORE: ${this.score}`;
        this.banner.innerHTML = `<span class="gold">${msg}</span><span>+${collected * 8} 🪙</span>`;
        if (player) this.burstFirework(player[0], player[1] - 30);
        this.renderPanel();
        setTimeout(() => { if (!this.rushActive) this.banner.hidden = true; }, 4500);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], k: number, dpr: number) {
    // 1. Neon Party Mode laser beams from Mellat Cineplex & Mellat Lake!
    if (this.partyMode) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const origins = [this.mellatLake, this.mellatCineplex];
      for (const [ox, oy] of origins) {
        const [sx, sy] = toScreen(ox, oy);
        for (let i = 0; i < 5; i++) {
          const ang = Math.sin(this.t * (1.2 + i * 0.25) + i * 1.4) * 1.2 - Math.PI / 2;
          const len = 360 * dpr;
          const grad = ctx.createLinearGradient(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
          grad.addColorStop(0, `hsla(${(this.t * 90 + i * 72) % 360}, 95%, 60%, 0.45)`);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 8 * dpr;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2. Spinning Gold Coins & 5x Star Coins
    for (const c of this.coins) {
      if (c.taken) continue;
      const [sx, sy] = toScreen(c.x, c.y);
      const bob = Math.sin(this.t * 4.5 + c.phase) * 4 * dpr;
      const spin = Math.max(0.25, Math.abs(Math.cos(this.t * 3.8 + c.phase)));
      const r = (c.star ? 11 : 7.5) * dpr;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath(); ctx.ellipse(sx, sy + 6 * dpr, r * 0.7, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.star ? "#22d3ee" : "#facc15";
      ctx.strokeStyle = c.star ? "#ffffff" : "#b45309";
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath(); ctx.ellipse(sx, sy - 6 * dpr + bob, r * spin, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 3. Parachute Loot Supply Drop
    if (this.drop) {
      const [sx, sy] = toScreen(this.drop.x, this.drop.y);
      const cy = sy - this.drop.alt * k;
      ctx.save();
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5 * dpr;
      ctx.beginPath(); ctx.ellipse(sx, sy, 18 * dpr, 10 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      if (!this.drop.landed) {
        // Parachute canopy + lines
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath(); ctx.moveTo(sx - 14 * dpr, cy - 26 * dpr); ctx.lineTo(sx, cy - 4 * dpr); ctx.lineTo(sx + 14 * dpr, cy - 26 * dpr); ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath(); ctx.arc(sx, cy - 26 * dpr, 16 * dpr, Math.PI, 0); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#f59e0b"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 * dpr;
      ctx.fillRect(sx - 9 * dpr, cy - 9 * dpr, 18 * dpr, 16 * dpr);
      ctx.strokeRect(sx - 9 * dpr, cy - 9 * dpr, 18 * dpr, 16 * dpr);
      ctx.fillStyle = "#fff"; ctx.font = `700 ${11 * dpr}px ui-sans-serif, sans-serif`; ctx.textAlign = "center";
      ctx.fillText(this.drop.label, sx, cy - (this.drop.landed ? 16 : 46) * dpr);
      ctx.restore();
    }

    // 4. Alien UFO Visit with glowing green tractor beam!
    if (this.ufo) {
      const [sx, sy] = toScreen(this.ufo.x, this.ufo.y);
      const uy = sy - (68 + Math.sin(this.ufo.bob) * 8) * dpr;
      ctx.save();
      if (this.ufo.stage === "beam") {
        const grad = ctx.createLinearGradient(sx, uy, sx, sy + 10 * dpr);
        grad.addColorStop(0, "rgba(74, 222, 128, 0.58)");
        grad.addColorStop(1, "rgba(74, 222, 128, 0.05)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(sx - 12 * dpr, uy + 6 * dpr); ctx.lineTo(sx + 12 * dpr, uy + 6 * dpr); ctx.lineTo(sx + 48 * dpr, sy + 10 * dpr); ctx.lineTo(sx - 48 * dpr, sy + 10 * dpr); ctx.closePath(); ctx.fill();
        // Playful floating cat/cow emoji rising inside the tractor beam!
        const lift = ((this.t * 45) % 62) * dpr;
        ctx.font = `${15 * dpr}px sans-serif`; ctx.textAlign = "center";
        ctx.fillText("🐱", sx + Math.sin(this.t * 6) * 8 * dpr, sy - lift);
      }
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath(); ctx.ellipse(sx, sy + 4 * dpr, 24 * dpr, 12 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.beginPath(); ctx.ellipse(sx, uy + 3 * dpr, 28 * dpr, 11 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath(); ctx.ellipse(sx, uy, 26 * dpr, 10 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#4ade80";
      ctx.beginPath(); ctx.ellipse(sx, uy - 5 * dpr, 12 * dpr, 7.5 * dpr, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 7; i++) {
        const a = this.t * 5 + (i / 7) * Math.PI * 2;
        ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
        ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 20 * dpr, uy + Math.sin(a) * 7 * dpr, 2.5 * dpr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 5. Fireworks sparks
    if (this.sparks.length) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const s of this.sparks) {
        const [sx, sy] = toScreen(s.x, s.y);
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(sx, sy, s.size * dpr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 6. Floating arcade score popups
    for (const f of this.floats) {
      const age = this.t - f.t;
      const [sx, sy] = toScreen(f.x, f.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
      ctx.font = `800 ${14 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.9)"; ctx.fillStyle = f.color;
      ctx.strokeText(f.text, sx, sy - (18 + age * 34) * dpr);
      ctx.fillText(f.text, sx, sy - (18 + age * 34) * dpr);
      ctx.restore();
    }
  }
}
