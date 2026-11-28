/**
 * Mellat Blox · 3D Tehran World — Profile, Pets, Outfits & Crisp Roblox-Style Web Audio SFX!
 */

export type ToolSlot = 1 | 2 | 3 | 4; // 1=Foot, 2=Car, 3=Blaster, 4=Jetpack
export type HatKind = "none" | "cap" | "crown" | "headphones" | "shades";
export type PetKind = "cat" | "owl" | "robo" | "dragon" | "simurgh";

export interface PetDef {
  id: PetKind;
  name: string;
  emoji: string;
  rarity: "Common" | "Rare" | "Epic" | "Legendary" | "Mythic";
  color: number;
  accent: number;
  hex: string;
  coinMult: number;
  dmgMult: number;
  weight: number;
}

export const BLOX_PETS: PetDef[] = [
  { id: "cat", name: "Mellat Cyber-Cat", emoji: "🐱", rarity: "Common", color: 0xf97316, accent: 0xfef3c7, hex: "#f97316", coinMult: 1.2, dmgMult: 1.1, weight: 40 },
  { id: "owl", name: "Alborz Snow Owl", emoji: "🦉", rarity: "Rare", color: 0x38bdf8, accent: 0xf8fafc, hex: "#38bdf8", coinMult: 1.35, dmgMult: 1.2, weight: 28 },
  { id: "robo", name: "Mini-Mecha Buddy", emoji: "🤖", rarity: "Epic", color: 0xa855f7, accent: 0x22d3ee, hex: "#a855f7", coinMult: 1.5, dmgMult: 1.35, weight: 18 },
  { id: "dragon", name: "Tabiat Baby Dragon", emoji: "🐉", rarity: "Legendary", color: 0x10b981, accent: 0xfacc15, hex: "#10b981", coinMult: 1.8, dmgMult: 1.5, weight: 10 },
  { id: "simurgh", name: "Golden Simurgh", emoji: "🦅", rarity: "Mythic", color: 0xfacc15, accent: 0xf43f5e, hex: "#f43f5e", coinMult: 2.5, dmgMult: 1.8, weight: 4 },
];

export interface AvatarColors {
  skin: string;
  shirt: string;
  pants: string;
  hat: HatKind;
}

export interface BloxSave {
  name: string;
  coins: number;
  avatar: AvatarColors;
  pets: PetKind[];
  equippedPet: PetKind | null;
  tycoonStep: number; // 0..6
  obbyWins: number;
  bossWins: number;
  supercar: boolean;
}

const SAVE_KEY = "mellat-blox-3d-v1";

export const DEFAULT_SAVE: BloxSave = {
  name: "TehranBlox",
  coins: 120,
  avatar: { skin: "#fcd34d", shirt: "#0ea5e9", pants: "#1e3a8a", hat: "cap" },
  pets: [],
  equippedPet: null,
  tycoonStep: 0,
  obbyWins: 0,
  bossWins: 0,
  supercar: false,
};

export function loadBloxSave(): BloxSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const p = JSON.parse(raw) as Partial<BloxSave>;
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...p,
      avatar: { ...DEFAULT_SAVE.avatar, ...(p.avatar ?? {}) },
      pets: Array.from(new Set(p.pets ?? [])),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeBloxSave(save: BloxSave) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

/** Zero-latency procedural Web Audio SFX + cheerful Roblox-style lobby synth loop */
export class BloxAudio {
  musicOn = false;
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;

  private ensure(): AudioContext | null {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return this.ctx;
    } catch { return null; }
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType = "triangle", vol = 0.06, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  jump() { this.tone(240, 560, 0.14, "sine", 0.055); }
  bounce() { this.tone(260, 920, 0.24, "sine", 0.07); }
  coin() { this.tone(880, 1320, 0.09, "square", 0.04); this.tone(1320, 1760, 0.1, "square", 0.035, 0.07); }
  checkpoint() { this.tone(523, 659, 0.1, "triangle", 0.06); this.tone(659, 784, 0.1, "triangle", 0.06, 0.08); this.tone(784, 1046, 0.18, "triangle", 0.065, 0.16); }
  oof() { this.tone(290, 110, 0.22, "sawtooth", 0.07); this.tone(160, 75, 0.18, "triangle", 0.06, 0.06); }
  laser() { this.tone(880, 260, 0.1, "sawtooth", 0.038); }
  hit() { this.tone(220, 90, 0.09, "square", 0.045); }
  build() { this.tone(330, 660, 0.12, "triangle", 0.065); this.tone(495, 990, 0.16, "triangle", 0.06, 0.09); }
  hatch() { this.tone(440, 880, 0.12, "triangle", 0.06); this.tone(660, 1320, 0.14, "triangle", 0.065, 0.1); this.tone(880, 1760, 0.28, "sine", 0.07, 0.22); }
  boom() { this.tone(150, 38, 0.35, "sawtooth", 0.075); }

  toggleMusic(): boolean {
    if (this.musicOn) {
      this.musicOn = false;
      if (this.timer !== null) { clearTimeout(this.timer); this.timer = null; }
    } else {
      this.musicOn = true;
      this.step = 0;
      const tick = () => {
        if (!this.musicOn) return;
        const melody = [523.2, 659.3, 784.0, 659.3, 880.0, 784.0, 659.3, 587.3, 523.2, 587.3, 659.3, 784.0, 1046.5, 784.0, 659.3, 0];
        const bass = [130.8, 130.8, 164.8, 164.8, 174.6, 174.6, 196.0, 196.0];
        const n = melody[this.step % 16];
        if (n > 0) this.tone(n, n * 1.005, 0.14, "triangle", 0.022);
        if (this.step % 2 === 0) {
          const b = bass[Math.floor(this.step / 2) % 8];
          this.tone(b, b, 0.18, "sine", 0.028);
        }
        this.step++;
        this.timer = window.setTimeout(tick, 185);
      };
      tick();
    }
    return this.musicOn;
  }
}
