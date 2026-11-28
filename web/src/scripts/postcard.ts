/**
 * Tehran Postcard & Custom Pin Sharing ("Wish You Were in Tehran"):
 * - Drop a custom bilingual note/pin anywhere on the map (encoded right into ?pin=x,y,note URL!)
 * - 1-click "Snap Isometric Postcard" PNG download: composites live OpenSeadragon tiles + live overlay
 *   (traffic, boats, night lights, snow) into a framed 1600×1000 Tehran postcard with Persian+English stamp!
 */
export interface PostcardHost {
  getMapCanvas(): HTMLCanvasElement | null;
  getOverlayCanvas(): HTMLCanvasElement;
  getMood(): string;
  center(): [number, number];
  go(x: number, y: number, widthM: number, label: string): void;
}

interface UserPin {
  x: number;
  y: number;
  note: string;
}

const CSS = `
#postcard-toggle { order: 6; font-size: 16px; }
#postcard-menu {
  position: fixed; z-index: 14; top: calc(62px + env(safe-area-inset-top, 0px));
  right: calc(60px + env(safe-area-inset-right, 0px));
  width: 245px; padding: 10px; border-radius: 14px;
  background: rgba(255, 255, 255, 0.96); backdrop-filter: blur(10px);
  color: #0f172a; box-shadow: 0 8px 28px rgba(0,0,0,0.28);
  font: 500 12.5px/1.4 ui-sans-serif, system-ui, sans-serif;
  display: flex; flex-direction: column; gap: 8px;
}
#postcard-menu[hidden] { display: none; }
#postcard-menu h3 { margin: 0; font-size: 13.5px; font-weight: 700; display: flex; justify-content: space-between; }
#postcard-menu .fa { color: #0e7490; font-size: 12px; }
#postcard-menu button {
  width: 100%; border: 0; border-radius: 9px; padding: 8px 10px; cursor: pointer;
  font: 600 12.5px ui-sans-serif, sans-serif; text-align: left; display: flex; align-items: center; gap: 8px;
  background: #f1f5f9; color: #0f172a; transition: background 0.15s;
}
#postcard-menu button:hover { background: #e2e8f0; }
#postcard-menu button[hidden] { display: none; }
#postcard-menu button.primary { background: #0e7490; color: #fff; }
#postcard-menu button.primary:hover { background: #0891b2; }
#postcard-menu button.active { background: #dc2626; color: #fff; }
#postcard-status { font-size: 11.5px; color: #0e7490; min-height: 16px; }
body.pin-picking #map { cursor: crosshair !important; }
body.video #postcard-toggle, body.video #postcard-menu { display: none; }
`;

export class TehranPostcard {
  pickingPin = false;
  pin: UserPin | null = null;
  private btn: HTMLButtonElement;
  private menu: HTMLDivElement;
  private openState = false;
  private statusEl!: HTMLElement;

  constructor(private host: PostcardHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    this.btn = document.createElement("button");
    this.btn.id = "postcard-toggle";
    this.btn.type = "button";
    this.btn.title = "Snap Postcard & Drop Pin (P)";
    this.btn.setAttribute("aria-label", "Snap Tehran Postcard or Drop Custom Pin");
    this.btn.setAttribute("aria-pressed", "false");
    this.btn.textContent = "📸";
    this.btn.addEventListener("click", () => this.toggle());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    this.menu = document.createElement("div");
    this.menu.id = "postcard-menu";
    this.menu.hidden = true;
    this.menu.innerHTML = `
      <h3><span>Postcard & Pin</span><span class="fa" dir="rtl">کارت‌پستال</span></h3>
      <button type="button" class="primary" data-act="snap">📸 Snap Isometric Postcard</button>
      <button type="button" data-act="pin">📍 Drop Custom Note Pin</button>
      <button type="button" data-act="copy" hidden>🔗 Copy Shareable Pin Link</button>
      <button type="button" data-act="clear" hidden>✕ Remove Pin</button>
      <div id="postcard-status"></div>
    `;
    document.body.appendChild(this.menu);
    this.statusEl = this.menu.querySelector("#postcard-status")!;

    this.menu.querySelector('[data-act="snap"]')?.addEventListener("click", () => this.snapPostcard());
    this.menu.querySelector('[data-act="pin"]')?.addEventListener("click", () => this.togglePickMode());
    this.menu.querySelector('[data-act="copy"]')?.addEventListener("click", () => this.copyPinLink());
    this.menu.querySelector('[data-act="clear"]')?.addEventListener("click", () => this.clearPin());

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key.toLowerCase() === "p" && !e.shiftKey) { e.preventDefault(); this.toggle(); }
      if (e.key === "Escape" && this.pickingPin) this.togglePickMode(false);
    });

    // Restore custom pin from URL ?pin=x,y,note
    const raw = new URLSearchParams(location.search).get("pin");
    if (raw) {
      const parts = raw.split(",");
      const x = Number(parts[0]), y = Number(parts[1]);
      const note = decodeURIComponent(parts.slice(2).join(",") || "Tehran Pin · نشان من");
      if (Number.isFinite(x) && Number.isFinite(y)) {
        this.pin = { x, y, note };
        this.syncPinButtons();
        setTimeout(() => this.host.go(x, y, 750, ""), 600);
      }
    }
  }

  toggle(force?: boolean) {
    this.openState = force ?? !this.openState;
    this.menu.hidden = !this.openState;
    this.btn.setAttribute("aria-pressed", String(this.openState));
  }

  togglePickMode(force?: boolean) {
    this.pickingPin = force ?? !this.pickingPin;
    document.body.classList.toggle("pin-picking", this.pickingPin);
    const pinBtn = this.menu.querySelector('[data-act="pin"]')!;
    pinBtn.classList.toggle("active", this.pickingPin);
    pinBtn.textContent = this.pickingPin ? "🎯 Click anywhere on the map…" : "📍 Drop Custom Note Pin";
    this.statusEl.textContent = this.pickingPin ? "Tap any spot in Tehran to place your pin." : "";
  }

  placePin(artX: number, artY: number) {
    this.togglePickMode(false);
    const note = window.prompt("Short note for your Tehran pin (Persian or English):", this.pin?.note ?? "اینجا تهران است 🇮🇷") ?? "";
    if (!note.trim()) return;
    this.pin = { x: Math.round(artX), y: Math.round(artY), note: note.trim().slice(0, 60) };
    const url = new URL(location.href);
    url.searchParams.set("pin", `${this.pin.x},${this.pin.y},${encodeURIComponent(this.pin.note)}`);
    history.replaceState(null, "", url.toString());
    this.syncPinButtons();
    this.statusEl.textContent = "Pin dropped! Click 'Copy Shareable Pin Link' to share.";
  }

  private clearPin() {
    this.pin = null;
    const url = new URL(location.href);
    url.searchParams.delete("pin");
    history.replaceState(null, "", url.toString());
    this.syncPinButtons();
    this.statusEl.textContent = "Pin removed.";
  }

  private copyPinLink() {
    navigator.clipboard?.writeText(location.href)
      .then(() => { this.statusEl.textContent = "✅ Link copied to clipboard!"; })
      .catch(() => { this.statusEl.textContent = location.href; });
  }

  private syncPinButtons() {
    (this.menu.querySelector('[data-act="copy"]') as HTMLElement).hidden = !this.pin;
    (this.menu.querySelector('[data-act="clear"]') as HTMLElement).hidden = !this.pin;
  }

  snapPostcard() {
    const mapCanvas = this.host.getMapCanvas();
    const ovCanvas = this.host.getOverlayCanvas();
    if (!mapCanvas) { this.statusEl.textContent = "Map is still loading…"; return; }

    const W = 1600, H = 1000, PAD = 44, FOOT = 96;
    const out = document.createElement("canvas");
    out.width = W; out.height = H;
    const c = out.getContext("2d")!;

    // Warm cream postcard stock background
    c.fillStyle = "#faf6ee";
    c.fillRect(0, 0, W, H);

    // Compute cover-fit crop of the map into the inner frame
    const fw = W - PAD * 2, fh = H - PAD - FOOT;
    const srcW = mapCanvas.width, srcH = mapCanvas.height;
    const scale = Math.max(fw / srcW, fh / srcH);
    const dw = srcW * scale, dh = srcH * scale;
    const dx = PAD + (fw - dw) / 2, dy = PAD + (fh - dh) / 2;

    c.save();
    c.beginPath();
    c.roundRect(PAD, PAD, fw, fh, 10);
    c.clip();
    const mood = this.host.getMood();
    try { c.drawImage(mapCanvas, dx, dy, dw, dh); } catch { /* tainted canvas fallback */ }
    c.drawImage(ovCanvas, dx, dy, dw, dh);
    c.restore();

    // Subtle crisp border around photo frame
    c.strokeStyle = "rgba(15, 23, 42, 0.16)";
    c.lineWidth = 2;
    c.beginPath(); c.roundRect(PAD, PAD, fw, fh, 10); c.stroke();

    // Postcard footer caption & Persian/English postage stamp
    const fy = H - FOOT / 2 + 4;
    c.fillStyle = "#0f172a";
    c.font = "700 28px ui-serif, Georgia, serif";
    c.textBaseline = "middle";
    c.fillText("Greetings from TEHRAN", PAD + 6, fy - 12);
    c.fillStyle = "#0e7490";
    c.font = "600 18px ui-sans-serif, system-ui, sans-serif";
    c.fillText("سلام از تهران · Isometric Tehran", PAD + 6, fy + 16);

    // Decorative turquoise stamp box on the bottom-right
    const sx = W - PAD - 190, sy = H - FOOT + 14;
    c.strokeStyle = "#0e7490";
    c.lineWidth = 2;
    c.setLineDash([5, 4]);
    c.strokeRect(sx, sy, 186, 66);
    c.setLineDash([]);
    c.fillStyle = "#0e7490";
    c.font = "700 14px ui-monospace, monospace";
    c.textAlign = "center";
    c.fillText("TEHRAN · IRAN", sx + 93, sy + 24);
    c.fillStyle = "#475569";
    c.font = "500 12px ui-monospace, monospace";
    c.fillText(`35.7°N 51.4°E · ${mood.toUpperCase()}`, sx + 93, sy + 46);

    try {
      const a = document.createElement("a");
      a.download = `isometric-tehran-${mood}.png`;
      a.href = out.toDataURL("image/png");
      a.click();
      this.statusEl.textContent = "✅ Postcard PNG downloaded!";
    } catch {
      this.statusEl.textContent = "Could not export image in this browser.";
    }
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], dpr: number) {
    if (!this.pin) return;
    const [sx, sy] = toScreen(this.pin.x, this.pin.y);
    ctx.save();
    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(sx, sy, 7 * dpr, 3 * dpr, 0, 0, Math.PI * 2); ctx.fill();
    // Pin body
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - 11 * dpr, sy - 16 * dpr, sx - 11 * dpr, sy - 30 * dpr, sx, sy - 30 * dpr);
    ctx.bezierCurveTo(sx + 11 * dpr, sy - 30 * dpr, sx + 11 * dpr, sy - 16 * dpr, sx, sy);
    ctx.fillStyle = "#0e7490"; ctx.fill();
    ctx.lineWidth = 2 * dpr; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.beginPath(); ctx.arc(sx, sy - 21 * dpr, 3.5 * dpr, 0, Math.PI * 2); ctx.fillStyle = "#facc15"; ctx.fill();
    // Pill label
    ctx.font = `700 ${12.5 * dpr}px ui-sans-serif, system-ui, sans-serif`;
    const tw = ctx.measureText(this.pin.note).width + 18 * dpr;
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.strokeStyle = "#0e7490"; ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - 58 * dpr, tw, 24 * dpr, 12 * dpr); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0f172a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(this.pin.note, sx, sy - 46 * dpr);
    ctx.restore();
  }
}
