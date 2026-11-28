/**
 * "Find It in Tehran · پیدا کن" — Bilingual Scavenger Hunt Mini-Game.
 * Toggle via corner trophy button or press "G".
 * Tracks playful Tehran discoveries (Azadi turquoise pools, Mellat lake bridge, Tabiat Bridge, Milad Tower,
 * petting a Tehran street cat, spotting a red BRT bus, and honking your Yellow Taxi) with isometric confetti!
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";

export interface GameHost {
  renderedAreas: string[];
  go(x: number, y: number, widthM: number, label: string): void;
}

interface Quest {
  id: string;
  area?: string; // if set, only included when that area is rendered
  en: string;
  fa: string;
  hint: string;
  spot?: { x: number; y: number; radiusArtPx: number; flyW: number };
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rot: number;
  vrot: number;
  life: number;
}

const CSS = `
#game-toggle { order: 5; font-size: 16px; }
#game-panel {
  position: fixed; z-index: 13; top: calc(62px + env(safe-area-inset-top, 0px));
  left: calc(12px + env(safe-area-inset-left, 0px));
  width: min(330px, calc(100vw - 24px)); max-height: calc(100vh - 120px);
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: 14px; background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(10px);
  color: #1f2a37; box-shadow: 0 8px 28px rgba(0,0,0,0.28);
  font: 400 13px/1.4 ui-sans-serif, system-ui, sans-serif;
}
#game-panel[hidden] { display: none; }
#game-panel header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px; border-bottom: 1px solid rgba(15,23,42,0.1);
}
#game-panel header h2 { margin: 0; font-size: 14px; font-weight: 700; display: flex; gap: 8px; align-items: baseline; }
#game-panel header .fa { color: #0e7490; font-size: 13px; }
#game-panel header button { border: 0; background: transparent; font-size: 18px; color: #64748b; cursor: pointer; padding: 2px 6px; }
#game-progress { padding: 8px 14px 4px; font-size: 12px; font-weight: 600; color: #0e7490; display: flex; justify-content: space-between; align-items: center; }
#game-bar { height: 5px; margin: 4px 14px 8px; border-radius: 99px; background: #e2e8f0; overflow: hidden; }
#game-bar > i { display: block; height: 100%; background: linear-gradient(90deg, #06b6d4, #22c55e); transition: width 0.35s ease; }
#game-list { overflow-y: auto; padding: 4px 10px 10px; display: flex; flex-direction: column; gap: 6px; }
.q-item {
  display: flex; gap: 9px; align-items: flex-start; padding: 8px 10px; border-radius: 10px;
  border: 1px solid rgba(15,23,42,0.09); background: #fff; text-align: left;
}
.q-item.done { background: #f0fdf4; border-color: rgba(34, 197, 94, 0.35); }
.q-check { font-size: 15px; line-height: 1.2; flex-shrink: 0; }
.q-body { flex: 1; min-width: 0; }
.q-en { font-weight: 600; font-size: 12.5px; color: #0f172a; }
.q-item.done .q-en { text-decoration: line-through; color: #15803d; }
.q-fa { font-size: 11.5px; color: #0e7490; direction: rtl; text-align: right; margin-top: 1px; }
.q-hint { font-size: 11px; color: #64748b; margin-top: 2px; }
.q-go { border: 0; background: #e0f2fe; color: #0369a1; border-radius: 999px; padding: 3px 8px; font: 600 11px ui-sans-serif, sans-serif; cursor: pointer; flex-shrink: 0; }
.q-go:hover { background: #bae6fd; }
#game-foot { padding: 8px 12px; border-top: 1px solid rgba(15,23,42,0.08); display: flex; gap: 8px; justify-content: space-between; align-items: center; }
#game-foot button {
  border: 0; border-radius: 8px; padding: 6px 10px; font: 600 12px ui-sans-serif, sans-serif; cursor: pointer;
  background: #0e7490; color: #fff;
}
#game-foot button.sec { background: #f1f5f9; color: #334155; }
#game-toast {
  position: fixed; z-index: 15; left: 50%; top: calc(56px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%) scale(0.92); opacity: 0; pointer-events: none;
  padding: 8px 16px; border-radius: 999px; background: #0f172a; color: #fff;
  font: 700 13px/1.3 ui-sans-serif, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,0.34);
  transition: opacity 0.25s ease, transform 0.25s ease;
}
#game-toast.show { opacity: 1; transform: translateX(-50%) scale(1); }
body.video #game-toggle, body.video #game-panel, body.video #game-toast { display: none; }
`;

const STORAGE_KEY = "isometric-tehran-quests-v1";
const CONFETTI_COLORS = ["#facc15", "#06b6d4", "#ef4444", "#22c55e", "#f97316", "#a855f7"];

export class TehranGame {
  private btn: HTMLButtonElement;
  private panel: HTMLElement;
  private toast: HTMLDivElement;
  private toastTimer = 0;
  private quests: Quest[] = [];
  private done = new Set<string>();
  private confetti: Confetti[] = [];
  private openState = false;

  constructor(private host: GameHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const rendered = new Set(host.renderedAreas);
    const spot = (lat: number, lon: number, h: number, radiusArtPx: number, flyW: number) => {
      const [x, y] = llhToPixel(lat, lon, h);
      return { x, y, radiusArtPx, flyW };
    };

    const all: Quest[] = [
      {
        id: "mellat-bridge", area: "tehran-mellat",
        en: "Click the footbridge across Mellat Park lake",
        fa: "روی پل عابر دریاچهٔ پارک ملت کلیک کن",
        hint: "Look inside the turquoise lake in Mellat Park",
        spot: spot(35.77825, 51.41095, 1468, 125, 650),
      },
      {
        id: "azadi-pools", area: "tehran-azadi",
        en: "Click Azadi Tower's turquoise marble plinth",
        fa: "روی برج آزادی و حوض‌های فیروزه‌ای کلیک کن",
        hint: "Center of Azadi Square (District 9)",
        spot: spot(35.69973, 51.33807, 1170, 140, 580),
      },
      {
        id: "tabiat-span", area: "tehran-tabiat",
        en: "Spot the 3-level curving Tabiat Bridge",
        fa: "پل طبیعت بر فراز بزرگراه مدرس را پیدا کن",
        hint: "Connecting Ab-o-Atash Park and Taleghani Park",
        spot: spot(35.75417, 51.42028, 1410, 160, 620),
      },
      {
        id: "milad-crown", area: "tehran-milad",
        en: "Find Tehran's 435 m Milad Tower",
        fa: "برج میلاد ۴۳۵ متری را پیدا کن",
        hint: "Rises high above Gisha / Shahrak-e Gharb",
        spot: spot(35.74484, 51.37532, 1380, 180, 780),
      },
      {
        id: "pet-cat",
        en: "Pet a Tehran street or park cat",
        fa: "یک گربهٔ پارک ملت یا خیابان را نوازش کن",
        hint: "Zoom into Mellat Park or Azadi Square and click a cat",
      },
      {
        id: "ride-brt",
        en: "Click a passing red-and-white BRT bus",
        fa: "روی یک اتوبوس تندرو (BRT) قرمز کلیک کن",
        hint: "Watch Valiasr Street or Azadi Square for red buses",
      },
      {
        id: "taxi-honk",
        en: "Drive the Yellow Taxi (T) & honk (Space)",
        fa: "تاکسی زرد را بران (T) و بوق بزن (Space)",
        hint: "Press T or click the 🚕 button, then hit Space!",
      },
    ];
    this.quests = all.filter((q) => !q.area || rendered.has(q.area));

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) saved.forEach((id) => this.done.add(String(id)));
    } catch { /* ignore */ }

    this.btn = document.createElement("button");
    this.btn.id = "game-toggle";
    this.btn.type = "button";
    this.btn.title = "Find It in Tehran · Scavenger Hunt (G)";
    this.btn.setAttribute("aria-label", "Find It in Tehran Mini-Game");
    this.btn.setAttribute("aria-pressed", "false");
    this.btn.textContent = "🏆";
    this.btn.addEventListener("click", () => this.toggle());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    this.panel = document.createElement("aside");
    this.panel.id = "game-panel";
    this.panel.hidden = true;
    document.body.appendChild(this.panel);

    this.toast = document.createElement("div");
    this.toast.id = "game-toast";
    document.body.appendChild(this.toast);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key.toLowerCase() === "g") this.toggle();
    });

    this.renderPanel();
  }

  toggle(force?: boolean) {
    this.openState = force ?? !this.openState;
    this.panel.hidden = !this.openState;
    this.btn.setAttribute("aria-pressed", String(this.openState));
  }

  private save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.done])); } catch { /* ignore */ }
  }

  complete(id: string, screenX?: number, screenY?: number) {
    const q = this.quests.find((x) => x.id === id);
    if (!q || this.done.has(id)) return;
    this.done.add(id);
    this.save();
    this.renderPanel();
    const completed = this.quests.filter((x) => this.done.has(x.id)).length;
    const allDone = completed === this.quests.length;
    this.showToast(allDone ? `🎉 Tehran Explorer Complete! (${completed}/${this.quests.length})` : `✅ Found: ${q.en} (${completed}/${this.quests.length})`);
    this.burst(screenX ?? window.innerWidth * 0.5, screenY ?? window.innerHeight * 0.45, allDone ? 95 : 42);
  }

  /** Check if a map click (global art coords + screen coords) hit any spot-based quest. */
  checkMapClick(artX: number, artY: number, sx: number, sy: number) {
    for (const q of this.quests) {
      if (!q.spot || this.done.has(q.id)) continue;
      if (Math.hypot(artX - q.spot.x, artY - q.spot.y) <= q.spot.radiusArtPx) {
        this.complete(q.id, sx, sy);
        return true;
      }
    }
    return false;
  }

  private showToast(msg: string) {
    this.toast.textContent = msg;
    this.toast.classList.add("show");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove("show"), 3200);
  }

  private burst(sx: number, sy: number, count: number) {
    const dpr = window.devicePixelRatio || 1;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (90 + Math.random() * 240) * dpr;
      this.confetti.push({
        x: sx * dpr, y: sy * dpr,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 120 * dpr,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: (4 + Math.random() * 4.5) * dpr,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 10,
        life: 1.6 + Math.random() * 0.9,
      });
    }
  }

  private renderPanel() {
    const count = this.quests.filter((q) => this.done.has(q.id)).length;
    const pct = this.quests.length ? Math.round((count / this.quests.length) * 100) : 0;
    this.panel.innerHTML = `
      <header>
        <h2><span>🏆 Find It in Tehran</span><span class="fa" dir="rtl">پیدا کن</span></h2>
        <button type="button" aria-label="Close">×</button>
      </header>
      <div id="game-progress"><span>Progress: ${count} / ${this.quests.length}</span><span>${pct}%</span></div>
      <div id="game-bar"><i style="width:${pct}%"></i></div>
      <div id="game-list"></div>
      <div id="game-foot">
        <button type="button" class="sec" data-act="reset">Reset</button>
        <button type="button" data-act="share">Copy Score</button>
      </div>
    `;
    this.panel.querySelector("header button")!.addEventListener("click", () => this.toggle(false));
    const list = this.panel.querySelector("#game-list")!;
    for (const q of this.quests) {
      const isDone = this.done.has(q.id);
      const row = document.createElement("div");
      row.className = `q-item${isDone ? " done" : ""}`;
      row.innerHTML = `
        <span class="q-check">${isDone ? "✅" : "⬜"}</span>
        <div class="q-body">
          <div class="q-en">${q.en}</div>
          <div class="q-fa" dir="rtl">${q.fa}</div>
          <div class="q-hint">${q.hint}</div>
        </div>
        ${q.spot ? `<button type="button" class="q-go" title="Hint: fly near area">Hint</button>` : ""}
      `;
      if (q.spot) {
        row.querySelector(".q-go")!.addEventListener("click", () => {
          this.host.go(q.spot!.x, q.spot!.y, q.spot!.flyW * 1.45, "");
        });
      }
      list.appendChild(row);
    }
    this.panel.querySelector('[data-act="reset"]')?.addEventListener("click", () => {
      this.done.clear(); this.save(); this.renderPanel();
    });
    this.panel.querySelector('[data-act="share"]')?.addEventListener("click", () => {
      const txt = `🏆 Isometric Tehran Explorer: ${count}/${this.quests.length} gems found! Explore Tehran in 3D: ${location.origin}${location.pathname}`;
      navigator.clipboard?.writeText(txt).then(() => this.showToast("📋 Score copied to clipboard!")).catch(() => this.showToast(txt));
    });
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    const dpr = window.devicePixelRatio || 1;
    for (const c of this.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 420 * dpr * dt;
      c.rot += c.vrot * dt;
      c.life -= dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.confetti.length) return;
    ctx.save();
    for (const c of this.confetti) {
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size * 0.35, c.size, c.size * 0.7);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.restore();
  }
}
