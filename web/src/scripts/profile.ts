/**
 * Unified Game Profile, Economy (Tehran Coins 🪙), Garage Unlocks, Upgrades,
 * 16 Tehran Achievements (🏅), and Procedural Web-Audio Retro Arcade Synth (🎵).
 */

export type RideKind = "peykan" | "moto" | "drone" | "police" | "supercar" | "heli" | "carpet";
export type TrailKind = "default" | "fire" | "cyber" | "rainbow";
export type UpgradeKey = "speed" | "laser" | "shield" | "magnet";
export type BossId = "mellat" | "tabiat" | "milad" | "azadi";

export interface RideSpec {
  id: RideKind;
  name: string;
  fa: string;
  emoji: string;
  price: number;
  flying: boolean;
  maxSpeed: number;
  nitroSpeed: number;
  desc: string;
}

export const RIDES: RideSpec[] = [
  { id: "peykan", name: "Yellow Peykan Taxi", fa: "پیکان تاکسی", emoji: "🚕", price: 0, flying: false, maxSpeed: 38, nitroSpeed: 74, desc: "Classic Tehran icon with horn & fares" },
  { id: "moto", name: "Valiasr Turbo Moto", fa: "موتور توربو", emoji: "🏍️", price: 0, flying: false, maxSpeed: 48, nitroSpeed: 94, desc: "Agile Valiasr street weaver" },
  { id: "drone", name: "Mellat Hover-Drone", fa: "پهپاد ملت", emoji: "🛸", price: 0, flying: true, maxSpeed: 64, nitroSpeed: 122, desc: "Flies freely over parks & buildings" },
  { id: "police", name: "Tehran Police Cruiser", fa: "پلیس تهران", emoji: "🚓", price: 180, flying: false, maxSpeed: 54, nitroSpeed: 105, desc: "Flashing red/blue strobes + turbo pursuit" },
  { id: "supercar", name: "Alborz GT Supercar", fa: "سوپرکار البرز", emoji: "🏎️", price: 320, flying: false, maxSpeed: 66, nitroSpeed: 132, desc: "Blistering Valiasr street racer" },
  { id: "heli", name: "Alborz Rescue Heli", fa: "هلیکوپتر البرز", emoji: "🚁", price: 480, flying: true, maxSpeed: 78, nitroSpeed: 145, desc: "Twin-blade chopper with searchlight" },
  { id: "carpet", name: "Flying Persian Carpet", fa: "فرش پرنده", emoji: "🧞", price: 750, flying: true, maxSpeed: 92, nitroSpeed: 168, desc: "Legendary woven rug with golden sparkles!" },
];

export const TRAILS: Array<{ id: TrailKind; name: string; emoji: string; price: number; colors: string[] }> = [
  { id: "default", name: "Classic Smoke", emoji: "💨", price: 0, colors: ["#fb923c", "#fde047"] },
  { id: "fire", name: "Alborz Flame", emoji: "🔥", price: 120, colors: ["#ef4444", "#f97316", "#facc15"] },
  { id: "cyber", name: "Turquoise Cyber", emoji: "💎", price: 180, colors: ["#06b6d4", "#22d3ee", "#38bdf8"] },
  { id: "rainbow", name: "Neon Rainbow", emoji: "🌈", price: 280, colors: ["#f43f5e", "#facc15", "#4ade80", "#38bdf8", "#a855f7"] },
];

export const UPGRADES: Array<{ key: UpgradeKey; name: string; emoji: string; costs: number[]; desc: string }> = [
  { key: "speed", name: "Turbo Engine", emoji: "⚡", costs: [100, 220, 380], desc: "+14% top speed & nitro per level" },
  { key: "laser", name: "Plasma Core", emoji: "🔫", costs: [120, 250, 420], desc: "+25% Boss plasma bolt damage per level" },
  { key: "shield", name: "Energy Shield", emoji: "🛡️", costs: [120, 260, 450], desc: "+1 Max Heart in Boss Battles (up to 6!)" },
  { key: "magnet", name: "Coin Magnet", emoji: "🧲", costs: [90, 200, 340], desc: "Wider coin & pickup attraction radius" },
];

export interface AchievementDef {
  id: string;
  name: string;
  fa: string;
  emoji: string;
  reward: number;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-ride", name: "Valiasr Cruiser", fa: "راننده ولیعصر", emoji: "🚕", reward: 40, desc: "Take your first drive or flight in Tehran" },
  { id: "boss-mellat", name: "Mellat Defender", fa: "مدافع پارک ملت", emoji: "🤖", reward: 100, desc: "Defeat Mecha-Alborz MK.IV at Mellat Park" },
  { id: "boss-tabiat", name: "Bridge Guardian", fa: "نگهبان پل طبیعت", emoji: "🐉", reward: 140, desc: "Defeat Twin Sky-Serpents at Tabiat Bridge" },
  { id: "boss-milad", name: "Signal Breaker", fa: "شکننده سیگنال", emoji: "📡", reward: 180, desc: "Defeat Cyber-Signal Titan at Milad Tower" },
  { id: "boss-azadi", name: "Tehran Champion", fa: "قهرمان تهران", emoji: "👑", reward: 300, desc: "Defeat Omega-Azadi Dreadnought at Azadi Square" },
  { id: "all-bosses", name: "Alborz Legend", fa: "افسانه البرز", emoji: "🏆", reward: 400, desc: "Clear all 4 Tehran District Bosses!" },
  { id: "race-finish", name: "Valiasr Racer", fa: "مسابقه‌دهنده ولیعصر", emoji: "🏁", reward: 60, desc: "Finish the Valiasr Street Checkpoint Race" },
  { id: "race-gold", name: "Gold Speedster", fa: "سرعت طلایی", emoji: "🥇", reward: 150, desc: "Earn a Gold Medal (< 34s) in Valiasr Race" },
  { id: "crazy-taxi", name: "Crazy Cabby", fa: "تاکسی دیوانه", emoji: "🚖", reward: 80, desc: "Score 300+ in Crazy Taxi Tehran" },
  { id: "coin-rusher", name: "Coin Hunter", fa: "شکارچی سکه", emoji: "🪙", reward: 70, desc: "Score 10+ in Mellat Coin Rush" },
  { id: "first-buy", name: "Garage Customizer", fa: "تیونینگ گاراژ", emoji: "🔧", reward: 50, desc: "Buy your first Garage vehicle, trail, or upgrade" },
  { id: "magic-carpet", name: "1001 Nights", fa: "هزار و یک شب", emoji: "🧞", reward: 200, desc: "Unlock the Flying Persian Carpet" },
  { id: "ufo-spotter", name: "UFO Witness", fa: "ناظر بشقاب‌پرنده", emoji: "🛸", reward: 40, desc: "Summon the Mellat Park Alien UFO" },
  { id: "party-mode", name: "Neon Party", fa: "جشن نئون", emoji: "🪩", reward: 40, desc: "Activate Neon Party Mode over Tehran" },
  { id: "coop-buddy", name: "Co-Op Squad", fa: "تیم دونفره", emoji: "👥", reward: 100, desc: "Host or join a 2-Player Online Co-Op room" },
  { id: "big-bank", name: "Tehran Tycoon", fa: "ثروتمند تهران", emoji: "💎", reward: 150, desc: "Hold 1,000+ Tehran Coins at once" },
];

export interface ProfileState {
  name: string;
  coins: number;
  xp: number;
  ride: RideKind;
  trail: TrailKind;
  unlockedRides: RideKind[];
  unlockedTrails: TrailKind[];
  upgrades: Record<UpgradeKey, number>;
  bossCleared: BossId[];
  bossBestTimes: Partial<Record<BossId, number>>;
  bestRaceTime: number | null;
  bestCrazyTaxi: number;
  bestCoinRush: number;
  achievements: string[];
}

const STORAGE_KEY = "isometric-tehran-profile-v1";

const DEFAULT_PROFILE: ProfileState = {
  name: "Tehran Hero",
  coins: 150, // starter welcome coins so players can customize right away!
  xp: 0,
  ride: "drone",
  trail: "default",
  unlockedRides: ["peykan", "moto", "drone"],
  unlockedTrails: ["default"],
  upgrades: { speed: 0, laser: 0, shield: 0, magnet: 0 },
  bossCleared: [],
  bossBestTimes: {},
  bestRaceTime: null,
  bestCrazyTaxi: 0,
  bestCoinRush: 0,
  achievements: [],
};

const TOAST_CSS = `
#tehran-toast-stack {
  position: fixed; z-index: 30; left: 50%; top: calc(74px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; flex-direction: column; gap: 8px;
  pointer-events: none; width: min(360px, calc(100vw - 24px));
}
.tehran-toast {
  display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px;
  background: linear-gradient(135deg, rgba(15,23,42,0.96), rgba(30,41,59,0.96));
  border: 1.5px solid rgba(250,204,21,0.85); color: #fff;
  box-shadow: 0 10px 30px rgba(0,0,0,0.45);
  font: 700 13px/1.3 ui-sans-serif, system-ui, sans-serif;
  animation: toastPop 0.25s ease-out;
}
.tehran-toast .emo { font-size: 22px; }
.tehran-toast .sub { font-size: 11px; color: #fde047; font-weight: 600; }
@keyframes toastPop { from { opacity: 0; transform: translateY(-10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
`;

export class GameProfile {
  state: ProfileState;
  private listeners = new Set<() => void>();
  private toastStack: HTMLDivElement | null = null;

  constructor() {
    this.state = this.load();
    if (typeof document !== "undefined") {
      const s = document.createElement("style");
      s.textContent = TOAST_CSS;
      document.head.appendChild(s);
      this.toastStack = document.createElement("div");
      this.toastStack.id = "tehran-toast-stack";
      document.body.appendChild(this.toastStack);
    }
  }

  private load(): ProfileState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw) as Partial<ProfileState>;
      return {
        ...structuredClone(DEFAULT_PROFILE),
        ...parsed,
        upgrades: { ...DEFAULT_PROFILE.upgrades, ...(parsed.upgrades ?? {}) },
        unlockedRides: Array.from(new Set([...DEFAULT_PROFILE.unlockedRides, ...(parsed.unlockedRides ?? [])])),
        unlockedTrails: Array.from(new Set([...DEFAULT_PROFILE.unlockedTrails, ...(parsed.unlockedTrails ?? [])])),
        bossCleared: Array.from(new Set(parsed.bossCleared ?? [])),
        achievements: Array.from(new Set(parsed.achievements ?? [])),
      };
    } catch {
      return structuredClone(DEFAULT_PROFILE);
    }
  }

  private save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch { /* ignore */ }
    for (const fn of this.listeners) fn();
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get level(): number {
    return Math.floor(Math.sqrt(this.state.xp / 100)) + 1;
  }

  get title(): string {
    const lv = this.level;
    if (lv >= 8) return "Alborz Legend";
    if (lv >= 5) return "Tehran Hero";
    if (lv >= 3) return "Mellat Ace";
    if (lv >= 2) return "Valiasr Cruiser";
    return "Tehran Rookie";
  }

  get speedMult(): number { return 1 + this.state.upgrades.speed * 0.14; }
  get laserMult(): number { return 1 + this.state.upgrades.laser * 0.25; }
  get maxHearts(): number { return 3 + this.state.upgrades.shield; }
  get magnetBonus(): number { return this.state.upgrades.magnet * 26; }

  setName(name: string) {
    this.state.name = name.trim().slice(0, 18) || "Tehran Hero";
    this.save();
  }

  addCoins(amount: number, xpGain = Math.round(amount * 0.8), reason?: string) {
    if (amount <= 0) return;
    this.state.coins += Math.round(amount);
    this.state.xp += Math.max(0, Math.round(xpGain));
    if (reason) this.toast("🪙", `+${Math.round(amount)} Tehran Coins`, reason);
    this.save();
    if (this.state.coins >= 1000) this.unlockAchievement("big-bank");
  }

  buyRide(id: RideKind): boolean {
    const spec = RIDES.find((r) => r.id === id);
    if (!spec) return false;
    if (this.state.unlockedRides.includes(id)) {
      this.state.ride = id;
      this.save();
      return true;
    }
    if (this.state.coins < spec.price) return false;
    this.state.coins -= spec.price;
    this.state.unlockedRides.push(id);
    this.state.ride = id;
    this.toast(spec.emoji, `Unlocked ${spec.name}!`, spec.fa);
    this.save();
    this.unlockAchievement("first-buy");
    if (id === "carpet") this.unlockAchievement("magic-carpet");
    return true;
  }

  buyTrail(id: TrailKind): boolean {
    const spec = TRAILS.find((t) => t.id === id);
    if (!spec) return false;
    if (this.state.unlockedTrails.includes(id)) {
      this.state.trail = id;
      this.save();
      return true;
    }
    if (this.state.coins < spec.price) return false;
    this.state.coins -= spec.price;
    this.state.unlockedTrails.push(id);
    this.state.trail = id;
    this.toast(spec.emoji, `Equipped ${spec.name} Trail!`, "Garage upgrade active");
    this.save();
    this.unlockAchievement("first-buy");
    return true;
  }

  buyUpgrade(key: UpgradeKey): boolean {
    const spec = UPGRADES.find((u) => u.key === key);
    if (!spec) return false;
    const lv = this.state.upgrades[key];
    if (lv >= spec.costs.length) return false;
    const cost = spec.costs[lv];
    if (this.state.coins < cost) return false;
    this.state.coins -= cost;
    this.state.upgrades[key] = lv + 1;
    this.toast(spec.emoji, `${spec.name} Lv.${lv + 1}!`, spec.desc);
    this.save();
    this.unlockAchievement("first-buy");
    return true;
  }

  recordBossWin(bossId: BossId, timeSec: number, coinReward: number) {
    if (!this.state.bossCleared.includes(bossId)) this.state.bossCleared.push(bossId);
    const prev = this.state.bossBestTimes[bossId];
    if (prev === undefined || timeSec < prev) this.state.bossBestTimes[bossId] = Number(timeSec.toFixed(1));
    this.addCoins(coinReward, Math.round(coinReward * 1.2));
    this.unlockAchievement(`boss-${bossId}`);
    if (this.state.bossCleared.length >= 4) this.unlockAchievement("all-bosses");
    this.save();
  }

  recordRace(timeSec: number, coinReward: number) {
    if (this.state.bestRaceTime === null || timeSec < this.state.bestRaceTime) {
      this.state.bestRaceTime = Number(timeSec.toFixed(1));
    }
    this.addCoins(coinReward, Math.round(coinReward));
    this.unlockAchievement("race-finish");
    if (timeSec < 34) this.unlockAchievement("race-gold");
    this.save();
  }

  recordCrazyTaxi(score: number, coinReward: number) {
    if (score > this.state.bestCrazyTaxi) this.state.bestCrazyTaxi = score;
    this.addCoins(coinReward, Math.round(coinReward));
    if (score >= 300) this.unlockAchievement("crazy-taxi");
    this.save();
  }

  recordCoinRush(score: number) {
    if (score > this.state.bestCoinRush) this.state.bestCoinRush = score;
    this.addCoins(score * 8, score * 10);
    if (score >= 10) this.unlockAchievement("coin-rusher");
    this.save();
  }

  unlockAchievement(id: string) {
    if (this.state.achievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    this.state.achievements.push(id);
    this.state.coins += def.reward;
    this.state.xp += 120;
    this.toast(def.emoji, `🏅 Trophy: ${def.name}!`, `${def.fa} · +${def.reward} 🪙`);
    this.save();
  }

  toast(emoji: string, title: string, sub = "") {
    if (!this.toastStack) return;
    const el = document.createElement("div");
    el.className = "tehran-toast";
    el.innerHTML = `<span class="emo">${emoji}</span><div><div>${title}</div>${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;
    this.toastStack.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.35s"; setTimeout(() => el.remove(), 360); }, 3200);
  }
}

/**
 * Pure Web-Audio Procedural Arcade Chiptune Synth (0 external audio files!).
 * Plays an upbeat Persian-scale (Hijaz / Esfahan flavor) retro synthwave groove,
 * switching into high-energy Boss Mode automatically during boss battles!
 */
export class ArcadeMusic {
  playing = false;
  bossMode = false;
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private stepIdx = 0;
  private listeners = new Set<() => void>();

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  setBossMode(on: boolean) {
    this.bossMode = on;
  }

  toggle(): boolean {
    if (this.playing) this.stop();
    else this.start();
    return this.playing;
  }

  start() {
    if (this.playing) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") void this.ctx.resume();
      this.playing = true;
      this.stepIdx = 0;
      const tick = () => {
        if (!this.playing || !this.ctx) return;
        this.playStep(this.ctx, this.stepIdx++);
        this.timer = window.setTimeout(tick, this.bossMode ? 128 : 165);
      };
      tick();
      for (const fn of this.listeners) fn();
    } catch {
      this.playing = false;
    }
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) { clearTimeout(this.timer); this.timer = null; }
    for (const fn of this.listeners) fn();
  }

  private playStep(ctx: AudioContext, i: number) {
    const now = ctx.currentTime;
    // Hijaz-inspired arcade scale in D: D, Eb, F#, G, A, Bb, C, D
    const chillLead = [587.3, 0, 622.3, 740.0, 880.0, 0, 740.0, 622.3, 587.3, 0, 440.0, 587.3, 740.0, 622.3, 587.3, 0];
    const bossLead = [293.7, 311.1, 370.0, 440.0, 466.2, 440.0, 370.0, 311.1, 587.3, 587.3, 466.2, 440.0, 370.0, 311.1, 293.7, 440.0];
    const bassLine = [146.8, 146.8, 155.6, 146.8, 110.0, 110.0, 130.8, 146.8];

    const lead = (this.bossMode ? bossLead : chillLead)[i % 16];
    const bass = bassLine[Math.floor(i / 2) % bassLine.length];

    if (lead > 0) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = this.bossMode ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(lead, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(this.bossMode ? 0.024 : 0.02, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (this.bossMode ? 0.11 : 0.14));
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.16);
    }
    if (i % 2 === 0) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(bass, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.032, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.17);
    }
  }
}
