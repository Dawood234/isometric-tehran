/**
 * Tehran Atmosphere Switcher (Day → Sunset → Night Lights → Alborz Snow).
 * Toggle via corner button or press "M".
 * - Sunset: warm amber Alborz golden hour grade + rose-gold vignette
 * - Night: crisp deep-indigo wash, illuminated landmark halos (turquoise Azadi Tower, amber Tabiat Bridge,
 *   Milad Tower beacon, Mellat Park / Valiasr warm streetlamps), plus triggers vehicle headlights in Traffic
 * - Snow: cool Alborz winter tint + multi-depth diagonal snowfall across Tehran
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";

export type Mood = "day" | "sunset" | "night" | "snow";

interface GlowPoint {
  x: number;
  y: number;
  r: number;      // radius in art px
  color: string;
  pulse?: number; // subtle breathing speed
}

interface Flake {
  x: number; // 0..1
  y: number; // 0..1
  z: number; // depth 0.4..1.3
  drift: number;
}

const MOODS: Mood[] = ["day", "sunset", "night", "snow"];
const LABELS: Record<Mood, { en: string; fa: string; icon: string }> = {
  day: { en: "Alborz Morning", fa: "صبح تهران", icon: "☀️" },
  sunset: { en: "Tehran Sunset", fa: "غروب تهران", icon: "🌇" },
  night: { en: "Tehran Night", fa: "شب تهران", icon: "🌙" },
  snow: { en: "Alborz Snow", fa: "برف تهران", icon: "❄️" },
};

const CSS = `
#mood-toggle { order: 4; font-size: 17px; }
#mood-toast {
  position: fixed; z-index: 14; left: 50%; top: calc(16px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%) translateY(-8px); opacity: 0; pointer-events: none;
  padding: 6px 14px; border-radius: 999px; background: rgba(15, 23, 42, 0.88); color: #fff;
  font: 600 13px/1.3 ui-sans-serif, system-ui, sans-serif; box-shadow: 0 4px 18px rgba(0,0,0,0.3);
  transition: opacity 0.22s ease, transform 0.22s ease; display: flex; gap: 8px; align-items: center;
}
#mood-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
#mood-toast .fa { color: #67e8f9; font-weight: 500; }
body.video #mood-toggle, body.video #mood-toast { display: none; }
`;

export class Atmosphere {
  mood: Mood = "day";
  private btn: HTMLButtonElement;
  private toast: HTMLDivElement;
  private toastTimer = 0;
  private glows: GlowPoint[] = [];
  private flakes: Flake[] = [];
  private t = 0;

  constructor(private onChange: (mood: Mood) => void) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    // Curated Tehran night-light pools (Azadi turquoise floodlights, Valiasr/Mellat warm lamps, Tabiat & Milad glows)
    const addGlow = (lat: number, lon: number, h: number, r: number, color: string, pulse = 0) => {
      const [x, y] = llhToPixel(lat, lon, h);
      this.glows.push({ x, y, r, color, pulse });
    };
    // Azadi Tower turquoise + white illumination
    addGlow(35.69973, 51.33807, 1170, 260, "rgba(34, 211, 238, 0.52)", 1.1);
    addGlow(35.69973, 51.33807, 1190, 140, "rgba(255, 250, 220, 0.65)", 0.7);
    // Azadi Square garden perimeter warm lamps
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      addGlow(35.69973 + Math.sin(ang) * 0.0011, 51.33807 + Math.cos(ang) * 0.0017, 1170, 95, "rgba(255, 206, 120, 0.36)");
    }
    // Mellat Park lake reflections + Valiasr Street golden sycamore lamps
    addGlow(35.7782, 51.4108, 1470, 220, "rgba(56, 189, 248, 0.42)", 0.9);
    addGlow(35.7745, 51.4084, 1455, 145, "rgba(253, 186, 116, 0.48)"); // Mellat Cineplex
    for (let i = 0; i < 12; i++) {
      const f = i / 11;
      addGlow(35.770 + f * 0.018, 51.4118 + f * 0.0044, 1475, 105, "rgba(255, 212, 132, 0.40)");
    }
    // Tabiat Bridge warm-white + turquoise span glow
    addGlow(35.75417, 51.42028, 1425, 240, "rgba(255, 215, 135, 0.55)", 1.0);
    addGlow(35.7544, 51.4185, 1410, 150, "rgba(45, 212, 191, 0.38)");
    // Milad Tower lotus head + crimson aviation beacon
    addGlow(35.74484, 51.37532, 1650, 260, "rgba(56, 189, 248, 0.56)", 1.3);
    addGlow(35.74484, 51.37532, 1780, 110, "rgba(248, 113, 113, 0.72)", 2.8);

    // Seed snow particles
    for (let i = 0; i < 190; i++) {
      this.flakes.push({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.9, drift: Math.random() * Math.PI * 2 });
    }

    this.btn = document.createElement("button");
    this.btn.id = "mood-toggle";
    this.btn.type = "button";
    this.btn.title = "Atmosphere: Day / Sunset / Night / Snow (M)";
    this.btn.setAttribute("aria-label", "Change Tehran atmosphere");
    this.btn.textContent = LABELS.day.icon;
    this.btn.addEventListener("click", () => this.cycle());
    document.getElementById("corner-buttons")?.appendChild(this.btn);

    this.toast = document.createElement("div");
    this.toast.id = "mood-toast";
    document.body.appendChild(this.toast);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key.toLowerCase() === "m") this.cycle();
    });

    const initial = new URLSearchParams(location.search).get("mood") as Mood | null;
    if (initial && MOODS.includes(initial)) this.set(initial, false);
  }

  cycle() {
    const next = MOODS[(MOODS.indexOf(this.mood) + 1) % MOODS.length];
    this.set(next, true);
  }

  set(mood: Mood, announce = true) {
    this.mood = mood;
    document.body.dataset.mood = mood;
    this.btn.textContent = LABELS[mood].icon;
    this.btn.setAttribute("aria-pressed", String(mood !== "day"));
    this.onChange(mood);
    if (announce) {
      const { en, fa, icon } = LABELS[mood];
      this.toast.innerHTML = `<span>${icon} ${en}</span><span class="fa" dir="rtl">${fa}</span>`;
      this.toast.classList.add("show");
      window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => this.toast.classList.remove("show"), 2000);
    }
  }

  step(dt: number) {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    if (this.mood !== "snow") return;
    for (const f of this.flakes) {
      f.y += dt * (0.08 + 0.14 * f.z);
      f.x += dt * (-0.03 * f.z + Math.sin(this.t * 1.4 + f.drift) * 0.018);
      if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); }
      if (f.x < -0.03) f.x = 1.03;
      if (f.x > 1.03) f.x = -0.03;
    }
  }

  /** Step 1: uniform atmospheric tint over map + buildings (before night headlights & landmark lights). */
  drawWash(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (this.mood === "day") return;
    ctx.save();
    if (this.mood === "sunset") {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "rgba(255, 134, 48, 0.20)");
      grad.addColorStop(0.55, "rgba(244, 114, 182, 0.08)");
      grad.addColorStop(1, "rgba(76, 29, 149, 0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (this.mood === "night") {
      ctx.fillStyle = "rgba(8, 16, 44, 0.56)";
      ctx.fillRect(0, 0, w, h);
    } else if (this.mood === "snow") {
      ctx.fillStyle = "rgba(214, 232, 250, 0.14)";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  /** Step 2: glowing landmark halos, streetlamps, and Alborz snow (drawn above night wash & traffic). */
  drawLights(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], k: number, w: number, h: number, dpr: number) {
    if (this.mood === "day" || this.mood === "sunset") return;
    ctx.save();
    if (this.mood === "night") {
      ctx.globalCompositeOperation = "lighter";
      for (const g of this.glows) {
        const [sx, sy] = toScreen(g.x, g.y);
        const rr = Math.max(22 * dpr, g.r * k);
        if (sx < -rr || sy < -rr || sx > w + rr || sy > h + rr) continue;
        const pulse = g.pulse ? 0.85 + 0.15 * Math.sin(this.t * g.pulse) : 1;
        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, rr * pulse);
        grad.addColorStop(0, g.color);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, rr * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(6, 10, 26, 0)");
      vig.addColorStop(1, "rgba(4, 8, 22, 0.35)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    } else if (this.mood === "snow") {
      for (const f of this.flakes) {
        const sx = f.x * w, sy = f.y * h, r = (1.2 + 1.9 * f.z) * dpr;
        ctx.globalAlpha = 0.5 + 0.4 * Math.min(1, f.z);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
