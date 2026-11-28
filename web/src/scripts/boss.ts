/**
 * "Defend Mellat Park · دفاع از پارک ملت" — Giant Isometric Mecha-Boss Battle!
 * Trigger from the 🎮 Mellat Arcade menu or press "K":
 *   - Giant stomping Mecha-Alborz marches down Valiasr Street toward Mellat Park Lake
 *   - Fly your Hover-Drone (or ride Turbo Moto / Peykan Taxi) and press Space / Click / Fire button to shoot plasma bolts
 *   - Dodge stomp shockwaves, plasma orbs & Phase 2 enraged mini-drones
 *   - Grab glowing Mellat Park power-ups (⚡ Rapid Fire, ❤️ Shield Heart, 💥 Mega Blast)
 *   - Defeat the boss for a chain-reaction explosion, S/A/B rank, and a victory fireworks finale!
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";
import type { RideKind } from "./taxi.ts";

export interface BossHost {
  getPlayerArtPos(): [number, number] | null;
  startRide(ride: RideKind): void;
  setNightMode(): void;
  burstFirework(artX: number, artY: number): void;
  launchVictoryFireworks(): void;
  go(x: number, y: number, widthM: number, label: string): void;
}

interface Bolt { x: number; y: number; vx: number; vy: number; life: number; power: number; crit: boolean }
interface EnemyOrb { x: number; y: number; vx: number; vy: number; life: number; r: number }
interface Shockwave { x: number; y: number; r: number; maxR: number; hitPlayer: boolean; color: string }
interface Minion { x: number; y: number; ang: number; hp: number; flash: number }
interface PowerUp { x: number; y: number; kind: "rapid" | "heal" | "mega"; phase: number }
interface Pop { x: number; y: number; text: string; color: string; t: number }
interface Blast { x: number; y: number; r: number; maxR: number; life: number; maxLife: number; color: string }

const CSS = `
#boss-hud {
  position: fixed; z-index: 16; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); width: min(460px, calc(100vw - 24px));
  padding: 10px 14px; border-radius: 16px;
  background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(10px);
  border: 1.5px solid rgba(239, 68, 68, 0.65); color: #fff;
  box-shadow: 0 8px 32px rgba(239, 68, 68, 0.28);
  font: 700 12.5px/1.3 ui-sans-serif, system-ui, sans-serif;
}
#boss-hud[hidden] { display: none; }
.boss-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; }
.boss-name { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: #fca5a5; }
.boss-name .phase { padding: 1px 6px; border-radius: 999px; font-size: 10.5px; background: #dc2626; color: #fff; }
.boss-hp-wrap { height: 11px; border-radius: 999px; background: rgba(255,255,255,0.14); overflow: hidden; margin-bottom: 7px; }
.boss-hp-fill { height: 100%; background: linear-gradient(90deg, #ef4444, #f97316, #facc15); transition: width 0.12s ease-out; }
.boss-hp-fill.enraged { background: linear-gradient(90deg, #dc2626, #ec4899, #f97316); }
.boss-row { display: flex; justify-content: space-between; align-items: center; font-size: 12px; gap: 8px; flex-wrap: wrap; }
.boss-hearts { font-size: 15px; letter-spacing: 2px; }
.boss-buff { color: #38bdf8; font-weight: 800; }
.boss-actions { display: flex; gap: 6px; }
.boss-actions button {
  border: 0; border-radius: 999px; padding: 4px 10px; cursor: pointer; font: 700 11.5px ui-sans-serif, sans-serif;
  background: rgba(255,255,255,0.16); color: #fff;
}
.boss-actions button.fire-btn { background: linear-gradient(90deg, #06b6d4, #3b82f6); }
.boss-actions button:hover { filter: brightness(1.15); }
#boss-modal {
  position: fixed; z-index: 18; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: min(360px, calc(100vw - 32px)); padding: 20px; border-radius: 20px; text-align: center;
  background: rgba(15, 23, 42, 0.96); backdrop-filter: blur(14px); color: #fff;
  border: 2px solid rgba(56, 189, 248, 0.7); box-shadow: 0 18px 48px rgba(0,0,0,0.6);
  font: 600 14px/1.45 ui-sans-serif, system-ui, sans-serif;
}
#boss-modal[hidden] { display: none; }
#boss-modal h2 { margin: 0 0 6px; font-size: 22px; }
#boss-modal .fa { color: #38bdf8; font-size: 15px; margin-bottom: 10px; }
#boss-modal .rank { font-size: 42px; font-weight: 900; color: #facc15; margin: 4px 0 8px; text-shadow: 0 0 24px rgba(250,204,21,0.6); }
#boss-modal .meta { font-size: 12.5px; color: #cbd5e1; margin-bottom: 14px; }
#boss-modal .btns { display: flex; gap: 8px; justify-content: center; }
#boss-modal button {
  border: 0; border-radius: 12px; padding: 10px 16px; cursor: pointer; font: 700 13px ui-sans-serif, sans-serif;
  background: linear-gradient(90deg, #06b6d4, #6366f1); color: #fff;
}
#boss-modal button.sec { background: rgba(255,255,255,0.14); }
body.video #boss-hud, body.video #boss-modal { display: none; }
`;

const WINS_KEY = "isometric-tehran-boss-wins-v1";

export class MellatBossBattle {
  active = false;
  private hud: HTMLDivElement;
  private modal: HTMLDivElement;
  private bossX = 0;
  private bossY = 0;
  private goalX = 0;
  private goalY = 0;
  private hp = 1200;
  private maxHp = 1200;
  private hearts = 3;
  private invuln = 0;
  private rapidTimer = 0;
  private fireCooldown = 0;
  private attackTimer = 0;
  private stompTimer = 0;
  private powerTimer = 0;
  private bossFlash = 0;
  private dyingTimer = 0;
  private elapsed = 0;
  private wins = 0;
  private bolts: Bolt[] = [];
  private orbs: EnemyOrb[] = [];
  private waves: Shockwave[] = [];
  private minions: Minion[] = [];
  private powerUps: PowerUp[] = [];
  private pops: Pop[] = [];
  private blasts: Blast[] = [];
  private holdingFire = false;
  private t = 0;
  private audioCtx: AudioContext | null = null;

  constructor(private host: BossHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    try { this.wins = Number(localStorage.getItem(WINS_KEY) ?? "0") || 0; } catch { /* ignore */ }

    this.hud = document.createElement("div");
    this.hud.id = "boss-hud";
    this.hud.hidden = true;
    document.body.appendChild(this.hud);

    this.modal = document.createElement("div");
    this.modal.id = "boss-modal";
    this.modal.hidden = true;
    document.body.appendChild(this.modal);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      const k = e.key.toLowerCase();
      if (k === "k") { e.preventDefault(); this.active ? this.stop() : this.start(); return; }
      if (!this.active) return;
      if (k === " ") { e.preventDefault(); this.holdingFire = true; this.fire(); }
      if (k === "escape") this.stop();
    });
    window.addEventListener("keyup", (e) => {
      if (e.key === " ") this.holdingFire = false;
    });
  }

  private sfx(f0: number, f1: number, dur = 0.14, type: OscillatorType = "sawtooth", vol = 0.05) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator(), g = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g); g.connect(this.audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch { /* audio blocked */ }
  }

  start() {
    this.active = true;
    this.modal.hidden = true;
    this.hud.hidden = false;
    this.host.setNightMode();

    // Launch Hover-Drone first so we know the exact on-screen battle arena!
    this.host.startRide("drone");
    const player = this.host.getPlayerArtPos() ?? llhToPixel(35.77883, 51.41288, 1470);

    // Spawn giant Mecha-Alborz right on-screen on Valiasr / Mellat Park facing the player!
    this.bossX = player[0] + 175;
    this.bossY = player[1] - 25;
    this.goalX = player[0] + 65;
    this.goalY = player[1] - 10;
    this.hp = this.maxHp;
    this.hearts = 3;
    this.invuln = 1.5;
    this.rapidTimer = 0;
    this.fireCooldown = 0;
    this.attackTimer = 1.2;
    this.stompTimer = 0.8;
    this.powerTimer = 6.5;
    this.bossFlash = 0;
    this.dyingTimer = 0;
    this.elapsed = 0;
    this.bolts = []; this.orbs = []; this.waves = []; this.minions = []; this.pops = []; this.blasts = [];
    this.powerUps = [
      { x: player[0] - 110, y: player[1] + 55, kind: "rapid", phase: 0.4 },
    ];

    this.waves.push({ x: this.bossX, y: this.bossY, r: 16, maxR: 185, hitPlayer: true, color: "#f97316" });
    this.pops.push({ x: this.bossX, y: this.bossY - 70, text: "🤖 MECHA-ALBORZ INCOMING!", color: "#f87171", t: this.t });
    this.sfx(140, 55, 0.45, "sawtooth", 0.07);
    this.renderHud();
  }

  stop() {
    this.active = false;
    this.holdingFire = false;
    this.hud.hidden = true;
    this.modal.hidden = true;
    this.bolts = []; this.orbs = []; this.waves = []; this.minions = []; this.powerUps = [];
  }

  /** Fire plasma bolt(s) from the player's ride toward an optional target art point (or auto-aim at boss/minion). */
  fire(targetX?: number, targetY?: number): boolean {
    if (!this.active || this.dyingTimer > 0) return false;
    if (this.fireCooldown > 0) return true;
    const player = this.host.getPlayerArtPos();
    if (!player) return false;

    const rapid = this.rapidTimer > 0;
    this.fireCooldown = rapid ? 0.11 : 0.21;

    // Pick nearest minion if closer, otherwise aim straight at the boss (or clicked point)
    let tx = targetX ?? this.bossX, ty = targetY ?? (this.bossY - 24);
    if (targetX === undefined && this.minions.length) {
      let bestD = Math.hypot(this.bossX - player[0], this.bossY - player[1]);
      for (const m of this.minions) {
        const d = Math.hypot(m.x - player[0], m.y - player[1]);
        if (d < bestD * 0.72) { bestD = d; tx = m.x; ty = m.y; }
      }
    }
    const baseAng = Math.atan2(ty - player[1], tx - player[0]);
    const spread = rapid ? [-0.11, 0, 0.11] : [0];
    for (const off of spread) {
      const a = baseAng + off;
      const crit = Math.random() < 0.22;
      this.bolts.push({
        x: player[0], y: player[1],
        vx: Math.cos(a) * 620, vy: Math.sin(a) * 620,
        life: 1.35, power: crit ? 52 : 30, crit,
      });
    }
    this.sfx(rapid ? 920 : 760, 320, 0.09, "square", 0.035);
    return true;
  }

  private renderHud() {
    const pct = Math.max(0, Math.round((this.hp / this.maxHp) * 100));
    const enraged = this.hp <= this.maxHp * 0.5;
    const heartsStr = "❤️".repeat(this.hearts) + "🖤".repeat(Math.max(0, 3 - this.hearts));
    this.hud.innerHTML = `
      <div class="boss-top">
        <span class="boss-name">🤖 MECHA-ALBORZ MK.IV ${enraged ? `<span class="phase">⚡ ENRAGED!</span>` : `<span class="phase">PHASE 1</span>`}</span>
        <span>${pct}% HP · 🏆 ${this.wins}</span>
      </div>
      <div class="boss-hp-wrap"><div class="boss-hp-fill${enraged ? " enraged" : ""}" style="width:${pct}%"></div></div>
      <div class="boss-row">
        <span class="boss-hearts">${heartsStr}</span>
        <span class="boss-buff">${this.rapidTimer > 0 ? `⚡ RAPID FIRE ${Math.ceil(this.rapidTimer)}s` : "Space / Click = 🔫 Fire · Shift = 🔥 Dodge"}</span>
        <span class="boss-actions">
          <button type="button" class="fire-btn" data-act="fire">🔫 FIRE</button>
          <button type="button" data-act="quit">✕</button>
        </span>
      </div>
    `;
    const fireBtn = this.hud.querySelector('[data-act="fire"]');
    fireBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); this.holdingFire = true; this.fire(); });
    fireBtn?.addEventListener("pointerup", () => { this.holdingFire = false; });
    fireBtn?.addEventListener("pointerleave", () => { this.holdingFire = false; });
    this.hud.querySelector('[data-act="quit"]')?.addEventListener("click", () => this.stop());
  }

  private damageBoss(dmg: number, x: number, y: number, crit = false) {
    if (this.dyingTimer > 0) return;
    const wasPhase1 = this.hp > this.maxHp * 0.5;
    this.hp = Math.max(0, this.hp - dmg);
    this.bossFlash = 0.1;
    this.pops.push({ x, y: y - 24, text: crit ? `CRIT -${dmg}!` : `-${dmg}`, color: crit ? "#facc15" : "#38bdf8", t: this.t });
    this.blasts.push({ x, y, r: 4, maxR: crit ? 28 : 16, life: 0.25, maxLife: 0.25, color: crit ? "#facc15" : "#22d3ee" });
    this.sfx(crit ? 260 : 190, 90, 0.08, "triangle", 0.04);

    if (wasPhase1 && this.hp <= this.maxHp * 0.5 && this.hp > 0) {
      this.pops.push({ x: this.bossX, y: this.bossY - 60, text: "⚡ PHASE 2: ENRAGED!", color: "#f43f5e", t: this.t });
      this.waves.push({ x: this.bossX, y: this.bossY, r: 16, maxR: 260, hitPlayer: false, color: "#f43f5e" });
      this.minions.push(
        { x: this.bossX + 70, y: this.bossY, ang: 0, hp: 90, flash: 0 },
        { x: this.bossX - 70, y: this.bossY, ang: Math.PI, hp: 90, flash: 0 },
      );
      this.sfx(110, 420, 0.35, "sawtooth", 0.06);
    }

    if (this.hp <= 0) {
      this.dyingTimer = 2.0;
      this.orbs = []; this.waves = []; this.minions = [];
      this.wins++;
      try { localStorage.setItem(WINS_KEY, String(this.wins)); } catch { /* ignore */ }
      this.host.burstFirework(this.bossX, this.bossY - 20);
      this.sfx(220, 45, 0.55, "sawtooth", 0.07);
    }
    this.renderHud();
  }

  private hitPlayer(px: number, py: number) {
    if (this.invuln > 0 || this.dyingTimer > 0) return;
    this.hearts = Math.max(0, this.hearts - 1);
    this.invuln = 1.6;
    this.pops.push({ x: px, y: py - 24, text: "💥 SHIELD HIT!", color: "#f87171", t: this.t });
    this.blasts.push({ x: px, y: py, r: 6, maxR: 34, life: 0.35, maxLife: 0.35, color: "#ef4444" });
    this.sfx(160, 50, 0.25, "sawtooth", 0.06);
    this.renderHud();
    if (this.hearts <= 0) this.showResult(false);
  }

  private showResult(won: boolean) {
    this.active = false;
    this.holdingFire = false;
    this.hud.hidden = true;
    const rank = this.elapsed < 28 ? "S" : this.elapsed < 45 ? "A" : "B";
    this.modal.hidden = false;
    this.modal.innerHTML = won ? `
      <h2>🏆 MELLAT PARK SAVED!</h2>
      <div class="fa" dir="rtl">پارک ملت نجات یافت! آفرین قهرمان!</div>
      <div class="rank">RANK ${rank}</div>
      <div class="meta">Mecha-Alborz defeated in <b>${this.elapsed.toFixed(1)}s</b> · Total Boss Wins: <b>${this.wins}</b></div>
      <div class="btns">
        <button type="button" data-act="again">🤖 Fight Again</button>
        <button type="button" class="sec" data-act="close">Keep Exploring</button>
      </div>
    ` : `
      <h2>🛡️ Shields Down!</h2>
      <div class="fa" dir="rtl">دوباره تلاش کن قهرمان!</div>
      <div class="meta">Mecha-Alborz still had <b>${Math.round((this.hp / this.maxHp) * 100)}% HP</b> left. Tip: grab ⚡ Rapid Fire & ❤️ Shields!</div>
      <div class="btns">
        <button type="button" data-act="again">🔁 Rematch!</button>
        <button type="button" class="sec" data-act="close">Close</button>
      </div>
    `;
    this.modal.querySelector('[data-act="again"]')?.addEventListener("click", () => this.start());
    this.modal.querySelector('[data-act="close"]')?.addEventListener("click", () => { this.modal.hidden = true; });
    if (won) this.host.launchVictoryFireworks();
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.pops = this.pops.filter((p) => this.t - p.t < 1.3);
    for (const b of this.blasts) { b.life -= dt; b.r = b.maxR * (1 - b.life / b.maxLife); }
    this.blasts = this.blasts.filter((b) => b.life > 0);

    if (!this.active) return;

    // Chain-reaction boss defeat explosion!
    if (this.dyingTimer > 0) {
      this.dyingTimer -= dt;
      if (Math.random() < dt * 7) {
        const bx = this.bossX + (Math.random() - 0.5) * 90, by = this.bossY + (Math.random() - 0.5) * 70 - 20;
        this.host.burstFirework(bx, by);
        this.blasts.push({ x: bx, y: by, r: 8, maxR: 52, life: 0.45, maxLife: 0.45, color: "#facc15" });
      }
      if (this.dyingTimer <= 0) this.showResult(true);
      return;
    }

    this.elapsed += dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.bossFlash > 0) this.bossFlash -= dt;
    if (this.rapidTimer > 0) {
      const prev = Math.ceil(this.rapidTimer);
      this.rapidTimer = Math.max(0, this.rapidTimer - dt);
      if (Math.ceil(this.rapidTimer) !== prev) this.renderHud();
    }
    if (this.holdingFire) this.fire();

    const enraged = this.hp <= this.maxHp * 0.5;
    const player = this.host.getPlayerArtPos();

    // Boss patrols around the arena and pursues if player flies far away
    if (player && Math.hypot(player[0] - this.goalX, player[1] - this.goalY) > 220) {
      this.goalX += (player[0] - this.goalX) * Math.min(1, dt * 0.65);
      this.goalY += (player[1] - this.goalY) * Math.min(1, dt * 0.65);
    }
    const targetX = this.goalX + Math.cos(this.t * (enraged ? 0.65 : 0.42)) * 125;
    const targetY = this.goalY + Math.sin(this.t * (enraged ? 0.55 : 0.36)) * 85;
    const dx = targetX - this.bossX, dy = targetY - this.bossY;
    const dist = Math.hypot(dx, dy) || 1;
    const spd = enraged ? 62 : 42;
    this.bossX += (dx / dist) * Math.min(dist, spd * dt);
    this.bossY += (dy / dist) * Math.min(dist, spd * dt);

    // Periodic stomp shockwaves
    this.stompTimer -= dt;
    if (this.stompTimer <= 0) {
      this.stompTimer = enraged ? 2.8 : 4.2;
      this.waves.push({ x: this.bossX, y: this.bossY, r: 16, maxR: enraged ? 250 : 210, hitPlayer: false, color: enraged ? "#f43f5e" : "#f97316" });
      this.sfx(95, 42, 0.22, "sine", 0.055);
    }

    // Periodic aimed plasma orbs
    this.attackTimer -= dt;
    if (this.attackTimer <= 0 && player) {
      this.attackTimer = enraged ? 1.7 : 2.5;
      const base = Math.atan2(player[1] - this.bossY, player[0] - this.bossX);
      const fan = enraged ? [-0.32, 0, 0.32] : [0];
      for (const off of fan) {
        this.orbs.push({ x: this.bossX, y: this.bossY - 26, vx: Math.cos(base + off) * 185, vy: Math.sin(base + off) * 185, life: 4.0, r: 11 });
      }
      this.sfx(340, 140, 0.14, "sawtooth", 0.035);
    }

    // Spawn helpful Mellat Park power-ups
    this.powerTimer -= dt;
    if (this.powerTimer <= 0 && this.powerUps.length < 2) {
      this.powerTimer = 8.5;
      const kinds: Array<"rapid" | "heal" | "mega"> = this.hearts < 3 ? ["heal", "rapid", "mega"] : ["rapid", "mega", "rapid"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const ang = Math.random() * Math.PI * 2, rad = 140 + Math.random() * 140;
      this.powerUps.push({ x: this.bossX + Math.cos(ang) * rad, y: this.bossY + Math.sin(ang) * rad * 0.72, kind, phase: Math.random() * 6 });
    }

    // Update minions orbiting boss
    for (const m of this.minions) {
      m.ang += dt * 1.9;
      m.x = this.bossX + Math.cos(m.ang) * 85;
      m.y = this.bossY + Math.sin(m.ang) * 52;
      if (m.flash > 0) m.flash -= dt;
    }

    // Player bolts collision with boss, minions & enemy orbs
    for (const b of this.bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (Math.hypot(b.x - this.bossX, b.y - (this.bossY - 20)) < 48) {
        b.life = 0;
        this.damageBoss(b.power, b.x, b.y, b.crit);
        continue;
      }
      for (const m of this.minions) {
        if (m.hp > 0 && Math.hypot(b.x - m.x, b.y - m.y) < 24) {
          b.life = 0; m.hp -= b.power; m.flash = 0.1;
          this.blasts.push({ x: m.x, y: m.y, r: 4, maxR: 18, life: 0.25, maxLife: 0.25, color: "#38bdf8" });
          if (m.hp <= 0) {
            this.pops.push({ x: m.x, y: m.y - 16, text: "💥 DRONE DOWN!", color: "#4ade80", t: this.t });
            this.host.burstFirework(m.x, m.y);
          }
          break;
        }
      }
      for (const o of this.orbs) {
        if (o.life > 0 && Math.hypot(b.x - o.x, b.y - o.y) < 20) {
          b.life = 0; o.life = 0;
          this.pops.push({ x: o.x, y: o.y, text: "BLOCKED!", color: "#67e8f9", t: this.t });
          break;
        }
      }
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);
    this.minions = this.minions.filter((m) => m.hp > 0);

    // Enemy orbs vs player
    for (const o of this.orbs) {
      o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
      if (player && Math.hypot(o.x - player[0], o.y - player[1]) < 24) {
        o.life = 0;
        this.hitPlayer(player[0], player[1]);
      }
    }
    this.orbs = this.orbs.filter((o) => o.life > 0);

    // Expanding shockwaves vs player
    for (const w of this.waves) {
      w.r += (enraged ? 150 : 120) * dt;
      if (player && !w.hitPlayer) {
        const d = Math.hypot(player[0] - w.x, (player[1] - w.y) * 1.35);
        if (Math.abs(d - w.r) < 16) { w.hitPlayer = true; this.hitPlayer(player[0], player[1]); }
      }
    }
    this.waves = this.waves.filter((w) => w.r < w.maxR);

    // Power-up pickups
    if (player) {
      for (let i = this.powerUps.length - 1; i >= 0; i--) {
        const p = this.powerUps[i];
        if (Math.hypot(player[0] - p.x, player[1] - p.y) < 38) {
          this.powerUps.splice(i, 1);
          if (p.kind === "rapid") {
            this.rapidTimer = 7.5;
            this.pops.push({ x: p.x, y: p.y, text: "⚡ TRIPLE RAPID FIRE!", color: "#38bdf8", t: this.t });
          } else if (p.kind === "heal") {
            this.hearts = Math.min(3, this.hearts + 1);
            this.pops.push({ x: p.x, y: p.y, text: "❤️ SHIELD RESTORED!", color: "#4ade80", t: this.t });
          } else {
            this.pops.push({ x: p.x, y: p.y, text: "💥 MEGA BLAST -180!", color: "#facc15", t: this.t });
            this.damageBoss(180, this.bossX, this.bossY - 24, true);
          }
          this.sfx(660, 1320, 0.2, "square", 0.045);
          this.renderHud();
        }
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], k: number, dpr: number) {
    if (!this.active && !this.blasts.length && !this.pops.length) return;

    // 1. Shockwave rings on the ground
    for (const w of this.waves) {
      const [sx, sy] = toScreen(w.x, w.y);
      const a = Math.max(0, 1 - w.r / w.maxR);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 4 * dpr;
      ctx.beginPath();
      ctx.ellipse(sx, sy, w.r * k, w.r * k * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Mellat Park Power-Ups
    for (const p of this.powerUps) {
      const [sx, sy] = toScreen(p.x, p.y);
      const bob = Math.sin(this.t * 5 + p.phase) * 5 * dpr;
      const col = p.kind === "rapid" ? "#38bdf8" : p.kind === "heal" ? "#4ade80" : "#facc15";
      const icon = p.kind === "rapid" ? "⚡" : p.kind === "heal" ? "❤️" : "💥";
      ctx.save();
      ctx.fillStyle = "rgba(15,23,42,0.88)"; ctx.strokeStyle = col; ctx.lineWidth = 2.5 * dpr;
      ctx.beginPath(); ctx.arc(sx, sy - 8 * dpr + bob, 14 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = `${15 * dpr}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(icon, sx, sy - 8 * dpr + bob);
      ctx.restore();
    }

    // 3. Giant Isometric Mecha-Alborz Boss!
    if (this.active) {
      const [bx, by] = toScreen(this.bossX, this.bossY);
      const enraged = this.hp <= this.maxHp * 0.5;
      const stride = Math.sin(this.t * (enraged ? 9 : 6)) * 6 * dpr;
      const shake = this.dyingTimer > 0 ? (Math.random() - 0.5) * 10 * dpr : 0;
      const s = Math.max(0.9, Math.min(1.6, k * 1.4)) * dpr;
      const cx = bx + shake, cy = by;
      const armor = this.bossFlash > 0 ? "#ffffff" : enraged ? "#991b1b" : "#334155";
      const trim = this.bossFlash > 0 ? "#ffffff" : enraged ? "#f43f5e" : "#dc2626";
      const core = enraged ? "#fb7185" : "#22d3ee";

      ctx.save();
      // Giant ground shadow + threat ring
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.beginPath(); ctx.ellipse(cx, cy + 6 * s, 32 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = enraged ? "rgba(244,63,94,0.75)" : "rgba(239,68,68,0.5)";
      ctx.lineWidth = 2.5 * dpr;
      ctx.beginPath(); ctx.ellipse(cx, cy + 4 * s, 38 * s, 19 * s, 0, 0, Math.PI * 2); ctx.stroke();

      // Articulated Mecha Legs (stomping stride) + foot thrusters
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(cx - 18 * s, cy - 22 * s + stride * 0.6, 12 * s, 26 * s);
      ctx.fillRect(cx + 6 * s, cy - 22 * s - stride * 0.6, 12 * s, 26 * s);
      ctx.fillStyle = trim;
      ctx.fillRect(cx - 20 * s, cy + 1 * s + stride * 0.6, 16 * s, 5 * s);
      ctx.fillRect(cx + 4 * s, cy + 1 * s - stride * 0.6, 16 * s, 5 * s);
      // Armored Torso
      ctx.fillStyle = armor; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.2 * s;
      ctx.beginPath(); ctx.roundRect(cx - 26 * s, cy - 62 * s, 52 * s, 42 * s, 9 * s); ctx.fill(); ctx.stroke();
      // Shoulder Cannon Pods + glowing plasma barrels
      ctx.fillStyle = trim;
      ctx.beginPath(); ctx.roundRect(cx - 37 * s, cy - 58 * s, 13 * s, 26 * s, 4 * s); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(cx + 24 * s, cy - 58 * s, 13 * s, 26 * s, 4 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(cx - 30.5 * s, cy - 34 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 30.5 * s, cy - 34 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill();
      // Glowing Reactor Core on chest
      const glow = ctx.createRadialGradient(cx, cy - 40 * s, 2 * s, cx, cy - 40 * s, 18 * s);
      glow.addColorStop(0, "#ffffff"); glow.addColorStop(0.42, core); glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, cy - 40 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
      // Mecha Head + glowing scanning cyclops visor + twin antennae
      ctx.fillStyle = armor;
      ctx.beginPath(); ctx.roundRect(cx - 16 * s, cy - 79 * s, 32 * s, 19 * s, 6 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = enraged ? "#facc15" : "#ef4444";
      ctx.fillRect(cx - 12 * s, cy - 73 * s, 24 * s, 6.5 * s);
      ctx.strokeStyle = trim; ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 8 * s, cy - 79 * s); ctx.lineTo(cx - 13 * s, cy - 92 * s);
      ctx.moveTo(cx + 8 * s, cy - 79 * s); ctx.lineTo(cx + 13 * s, cy - 92 * s);
      ctx.stroke();
      // Floating mini boss tag
      ctx.font = `900 ${11 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.92)"; ctx.fillStyle = enraged ? "#fb7185" : "#fca5a5";
      ctx.strokeText(enraged ? "⚡ MECHA-ALBORZ (ENRAGED)" : "🤖 MECHA-ALBORZ MK.IV", cx, cy - 98 * s);
      ctx.fillText(enraged ? "⚡ MECHA-ALBORZ (ENRAGED)" : "🤖 MECHA-ALBORZ MK.IV", cx, cy - 98 * s);
      ctx.restore();

      // Off-screen boss radar pointer if player flies away
      const W = ctx.canvas.width, H = ctx.canvas.height, pad = 42 * dpr;
      if (bx < 0 || bx > W || by < 0 || by > H) {
        const ang = Math.atan2(by - H * 0.5, bx - W * 0.5);
        const rx = Math.max(pad, Math.min(W - pad, bx));
        const ry = Math.max(pad + 60 * dpr, Math.min(H - pad - 50 * dpr, by));
        ctx.save();
        ctx.translate(rx, ry);
        ctx.fillStyle = "rgba(220,38,38,0.92)"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 * dpr;
        ctx.beginPath(); ctx.arc(0, 0, 18 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.rotate(ang);
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.moveTo(11 * dpr, 0); ctx.lineTo(-6 * dpr, -7 * dpr); ctx.lineTo(-6 * dpr, 7 * dpr); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // 4. Orbiting Mini-Drone Minions
    for (const m of this.minions) {
      const [sx, sy] = toScreen(m.x, m.y);
      ctx.save();
      ctx.fillStyle = m.flash > 0 ? "#ffffff" : "#f43f5e";
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath(); ctx.arc(sx, sy - 12 * dpr, 9 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(sx, sy - 12 * dpr, 3.5 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 5. Enemy Plasma Orbs
    for (const o of this.orbs) {
      const [sx, sy] = toScreen(o.x, o.y);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "#c084fc";
      ctx.beginPath(); ctx.arc(sx, sy, 9 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(sx, sy, 4 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 6. Player Cyan Plasma Bolts
    for (const b of this.bolts) {
      const [sx, sy] = toScreen(b.x, b.y);
      const ang = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(sx, sy); ctx.rotate(ang);
      ctx.fillStyle = b.crit ? "#facc15" : "#22d3ee";
      ctx.beginPath(); ctx.roundRect(-10 * dpr, -3 * dpr, 20 * dpr, 6 * dpr, 3 * dpr); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.roundRect(-6 * dpr, -1.5 * dpr, 12 * dpr, 3 * dpr, 1.5 * dpr); ctx.fill();
      ctx.restore();
    }

    // 7. Impact Blasts
    for (const b of this.blasts) {
      const [sx, sy] = toScreen(b.x, b.y);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(sx, sy, b.r * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 8. Floating damage & alert numbers
    for (const p of this.pops) {
      const age = this.t - p.t;
      const [sx, sy] = toScreen(p.x, p.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 1.3);
      ctx.font = `900 ${14 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.92)"; ctx.fillStyle = p.color;
      ctx.strokeText(p.text, sx, sy - (16 + age * 36) * dpr);
      ctx.fillText(p.text, sx, sy - (16 + age * 36) * dpr);
      ctx.restore();
    }
  }
}
