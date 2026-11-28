/**
 * Bilingual Landmark Cards guide drawer + clickable map pins (places.ts `effects.landmarks`).
 * Toggleable from a corner button or by pressing "L"; shows Persian + English names, architectural
 * specs, and 1-click smooth fly-to for Tehran's iconic landmarks.
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";
import { TEHRAN_LANDMARKS, type LandmarkCard } from "../../../pipeline/src/landmarks/tehran-guide.ts";

export interface LandmarksHost {
  bounds: [[number, number], [number, number]]; // [[y0, x0], [y1, x1]]
  groundH: number;
  renderedAreas?: string[];
  go(x: number, y: number, widthM: number, label: string): void;
}

const CSS = `
#landmarks-toggle { order: 1; }
#landmarks-panel {
  position: fixed; z-index: 12; top: calc(62px + env(safe-area-inset-top, 0px));
  right: calc(12px + env(safe-area-inset-right, 0px));
  width: min(340px, calc(100vw - 24px)); max-height: calc(100vh - 110px);
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: 14px; background: rgba(255, 255, 255, 0.94); backdrop-filter: blur(10px);
  color: #1f2a37; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
  font: 400 13px/1.45 ui-sans-serif, system-ui, -apple-system, sans-serif;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
#landmarks-panel[hidden] { display: none; }
#landmarks-panel header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 14px; border-bottom: 1px solid rgba(31, 42, 55, 0.1);
}
#landmarks-panel header h2 { margin: 0; font-size: 14px; font-weight: 700; display: flex; gap: 8px; align-items: baseline; }
#landmarks-panel header h2 .fa { font-weight: 600; color: #0e7490; font-size: 13px; }
#landmarks-panel header button {
  border: 0; background: transparent; cursor: pointer; font-size: 18px; line-height: 1;
  color: #64748b; padding: 2px 6px; border-radius: 6px;
}
#landmarks-panel header button:hover { background: rgba(0,0,0,0.06); color: #1f2a37; }
#landmarks-list { overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 8px; }
.lm-card {
  display: flex; flex-direction: column; gap: 4px; text-align: left; width: 100%;
  border: 1px solid rgba(31, 42, 55, 0.1); border-radius: 10px; padding: 10px 11px;
  background: #fff; cursor: pointer; font: inherit; color: inherit;
  transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
}
.lm-card:hover:not(:disabled) { border-color: #0e7490; box-shadow: 0 2px 10px rgba(14, 116, 144, 0.14); }
.lm-card:disabled { opacity: 0.62; cursor: default; background: #f8fafc; }
.lm-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.lm-en { font-weight: 700; font-size: 13.5px; color: #0f172a; }
.lm-fa { font-weight: 600; font-size: 13px; color: #0e7490; direction: rtl; }
.lm-meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 11px; color: #64748b; }
.lm-badge {
  display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
  background: rgba(14, 116, 144, 0.12); color: #0e7490;
}
.lm-badge.soon { background: rgba(100, 116, 139, 0.14); color: #475569; }
.lm-desc { margin: 2px 0 0; font-size: 12px; color: #334155; }
.lm-desc-fa { margin: 2px 0 0; font-size: 11.5px; color: #475569; direction: rtl; text-align: right; }
body.video #landmarks-panel, body.video #landmarks-toggle { display: none; }
`;

interface ResolvedLandmark {
  card: LandmarkCard;
  x: number;
  y: number;
  inBounds: boolean;
}

export class Landmarks {
  private panel: HTMLElement;
  private btn: HTMLButtonElement;
  private openState = false;
  readonly items: ResolvedLandmark[];

  constructor(private host: LandmarksHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const [[y0, x0], [y1, x1]] = host.bounds;
    const rendered = host.renderedAreas ? new Set(host.renderedAreas) : null;
    this.items = TEHRAN_LANDMARKS.map((card) => {
      const [x, y] = llhToPixel(card.at[0], card.at[1], card.h ?? host.groundH);
      const inBounds = rendered ? rendered.has(card.area) : (x >= x0 && x <= x1 && y >= y0 && y <= y1);
      return { card, x, y, inBounds };
    });

    // Corner toggle button (pin / monument icon)
    this.btn = document.createElement("button");
    this.btn.id = "landmarks-toggle";
    this.btn.type = "button";
    this.btn.title = "Tehran Landmarks (L)";
    this.btn.setAttribute("aria-label", "Tehran Landmarks");
    this.btn.setAttribute("aria-pressed", "false");
    this.btn.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>`;
    this.btn.addEventListener("click", () => this.toggle());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    // Floating bilingual landmark cards drawer
    this.panel = document.createElement("aside");
    this.panel.id = "landmarks-panel";
    this.panel.hidden = true;
    this.panel.innerHTML = `
      <header>
        <h2><span>Tehran Landmarks</span><span class="fa" dir="rtl">نشانه‌های تهران</span></h2>
        <button type="button" aria-label="Close landmarks">×</button>
      </header>
      <div id="landmarks-list"></div>
    `;
    this.panel.querySelector("header button")!.addEventListener("click", () => this.toggle(false));
    const list = this.panel.querySelector("#landmarks-list")!;
    // In-bounds landmarks first, then upcoming expansion landmarks
    const sorted = [...this.items].sort((a, b) => Number(b.inBounds) - Number(a.inBounds));
    for (const entry of sorted) {
      const { card, x, y, inBounds } = entry;
      const item = document.createElement("button");
      item.type = "button";
      item.className = "lm-card";
      item.disabled = !inBounds;
      const meta = [card.district, card.year, card.height, card.architect].filter(Boolean).join(" · ");
      const badge = !inBounds
        ? `<span class="lm-badge soon">Expansion area</span>`
        : card.featured ? `<span class="lm-badge">3D Model</span>` : "";
      item.innerHTML = `
        <div class="lm-top"><span class="lm-en">${card.nameEn}</span><span class="lm-fa">${card.nameFa}</span></div>
        <div class="lm-meta"><span>${meta}</span>${badge}</div>
        <p class="lm-desc">${card.summary}</p>
        <p class="lm-desc-fa">${card.summaryFa}</p>
      `;
      if (inBounds) {
        item.addEventListener("click", () => {
          host.go(x, y, card.widthM, `${card.nameFa} · ${card.nameEn}`);
          if (window.innerWidth <= 640) this.toggle(false);
        });
      }
      list.appendChild(item);
    }
    document.body.appendChild(this.panel);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key.toLowerCase() === "l") this.toggle();
    });
  }

  toggle(force?: boolean) {
    this.openState = force ?? !this.openState;
    this.panel.hidden = !this.openState;
    this.btn.setAttribute("aria-pressed", String(this.openState));
  }

  /** Draw subtle interactive landmark pin markers at city/district zoom, fading out up close so 3D monuments stay unobstructed. */
  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], px: number, dpr: number) {
    if (px < 0.08 || px > 0.52) return;
    const alpha = px > 0.38 ? Math.max(0, (0.52 - px) / 0.14) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const { card, x, y, inBounds } of this.items) {
      if (!inBounds || !card.featured) continue;
      const [sx, sy] = toScreen(x, y);
      // Small turquoise pin + crisp Persian/English label offset above the monument crown
      const lift = 36 * dpr * Math.min(1.4, px / 0.25);
      ctx.beginPath();
      ctx.arc(sx, sy - lift, 5.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = "#0e7490";
      ctx.fill();
      ctx.lineWidth = 1.6 * dpr;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      if (px >= 0.16) {
        const label = `${card.nameEn} · ${card.nameFa}`;
        ctx.font = `600 ${11.5 * dpr}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.lineWidth = 3 * dpr;
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.fillStyle = "#0f172a";
        ctx.strokeText(label, sx, sy - lift - 10 * dpr);
        ctx.fillText(label, sx, sy - lift - 10 * dpr);
      }
    }
    ctx.restore();
  }
}
