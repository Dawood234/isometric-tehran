/**
 * Tehran Living Details:
 * - Animated pedal boats & duck families gliding across Mellat Park lake and Park-e Elahi pond
 * - Curated Tehran park cats lounging in Mellat Park, Azadi Square, Tabiat Bridge, and Jordan
 * - Clickable cat petting with floating Persian/English meow bubbles ("میو 🐾")
 */
import { llhToPixel } from "../../../pipeline/src/camera.ts";

interface Boat {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  speed: number;
  phase: number;
  color: string;
  duck?: boolean;
}

interface ParkCat {
  id: string;
  x: number;
  y: number;
  fur: string;
  shade: string;
  name: string;
  phase: number;
  sx: number;
  sy: number;
}

interface Bubble {
  x: number;
  y: number;
  text: string;
  t: number;
}

const MEOWS = ["میو 🐾", "خرخر 🧡", "Meow 🐾", "پیشی! 🐱"];

export class TehranLife {
  private boats: Boat[] = [];
  private cats: ParkCat[] = [];
  private bubbles: Bubble[] = [];
  private t = 0;

  constructor() {
    // Mellat Park Lake pedal boats & ducks (35.7782, 51.4108, h ~1468)
    const [mlx, mly] = llhToPixel(35.77815, 51.41095, 1468);
    this.boats.push(
      { cx: mlx - 18, cy: mly + 14, rx: 38, ry: 22, speed: 0.24, phase: 0.3, color: "#ef4444" },
      { cx: mlx + 10, cy: mly - 6, rx: 30, ry: 18, speed: -0.20, phase: 2.1, color: "#eab308" },
      { cx: mlx - 6, cy: mly + 24, rx: 24, ry: 14, speed: 0.31, phase: 4.0, color: "#06b6d4" },
      { cx: mlx + 18, cy: mly - 30, rx: 16, ry: 10, speed: 0.36, phase: 1.2, color: "#ffffff", duck: true },
      { cx: mlx - 24, cy: mly + 32, rx: 14, ry: 9, speed: -0.32, phase: 3.4, color: "#ffffff", duck: true },
    );
    // Park-e Elahi pond (just south of Azadi Square, 35.6966, 51.3372, h ~1165)
    const [elx, ely] = llhToPixel(35.69665, 51.33725, 1165);
    this.boats.push(
      { cx: elx, cy: ely, rx: 22, ry: 14, speed: 0.26, phase: 0.9, color: "#f97316" },
      { cx: elx + 10, cy: ely + 14, rx: 14, ry: 9, speed: -0.34, phase: 2.7, color: "#ffffff", duck: true },
    );

    // Friendly Tehran park cats in Mellat Park, Azadi Square, Tabiat Bridge, and Jordan
    const addCat = (id: string, lat: number, lon: number, h: number, fur: string, shade: string, name: string) => {
      const [x, y] = llhToPixel(lat, lon, h);
      this.cats.push({ id, x, y, fur, shade, name, phase: Math.random() * 10, sx: -999, sy: -999 });
    };
    addCat("mellat-ginger", 35.77883, 51.41288, 1475, "#e08435", "#a8561c", "Mellat Ginger");
    addCat("mellat-lake", 35.7776, 51.4116, 1472, "#f3efe6", "#c6bfb2", "Lake Snowball");
    addCat("mellat-valiasr", 35.7798, 51.4139, 1478, "#2b2c32", "#14151a", "Valiasr Tuxedo");
    addCat("mellat-cineplex", 35.7749, 51.4090, 1458, "#e6c38c", "#b58b4e", "Cineplex Pishi");
    addCat("azadi-lawn", 35.6993, 51.3387, 1170, "#d9863f", "#9e531d", "Azadi Marmalade");
    addCat("azadi-west", 35.7001, 51.3373, 1170, "#8d8a86", "#585652", "Azadi Tabby");
    addCat("tabiat-cat", 35.7544, 51.4200, 1420, "#e9e3d6", "#c9762f", "Tabiat Calico");
  }

  spawnMeow(artX: number, artY: number, text?: string) {
    const pick = text ?? MEOWS[Math.floor(Math.random() * MEOWS.length)];
    this.bubbles.push({ x: artX, y: artY, text: pick, t: this.t });
  }

  hitTestCat(sx: number, sy: number, maxDist = 26): { artX: number; artY: number; name: string } | null {
    for (const c of this.cats) {
      if (Math.hypot(c.sx - sx, c.sy - sy) <= maxDist) {
        this.spawnMeow(c.x, c.y);
        return { artX: c.x, artY: c.y, name: c.name };
      }
    }
    return null;
  }

  step(dt: number) {
    this.t += Math.min(dt, 0.1);
    this.bubbles = this.bubbles.filter((b) => this.t - b.t < 2.2);
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], px: number, dpr: number, view: [number, number, number, number]) {
    const [vx0, vy0, vx1, vy1] = view;
    // 1. Boats & ducks on Mellat Park lake & Park-e Elahi pond
    if (px >= 0.18) {
      for (const b of this.boats) {
        const ang = this.t * b.speed + b.phase;
        const ax = b.cx + Math.cos(ang) * b.rx;
        const ay = b.cy + Math.sin(ang) * b.ry;
        const [sx, sy] = toScreen(ax, ay);
        if (sx < vx0 - 40 || sy < vy0 - 40 || sx > vx1 + 40 || sy > vy1 + 40) continue;
        const tx = -Math.sin(ang) * b.rx * Math.sign(b.speed);
        const ty = Math.cos(ang) * b.ry * Math.sign(b.speed);
        const rot = Math.atan2(ty, tx);
        const s = Math.max(0.75, Math.min(2.2, px * 1.15)) * dpr;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        // Gentle V-wake ripple
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(-4 * s, 0); ctx.lineTo(-12 * s, -4 * s);
        ctx.moveTo(-4 * s, 0); ctx.lineTo(-12 * s, 4 * s);
        ctx.stroke();

        if (b.duck) {
          // Cute white duck + tiny duckling trailing behind
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.ellipse(0, 0, 3.0 * s, 1.9 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.arc(3.1 * s, 0, 0.9 * s, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.beginPath(); ctx.ellipse(-5.5 * s, 0.4 * s, 1.6 * s, 1.1 * s, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          // Pedal boat hull + canopy
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.beginPath(); ctx.ellipse(0, 1.4 * s, 6.2 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = b.color;
          ctx.beginPath(); ctx.ellipse(0, 0, 5.8 * s, 2.8 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-2.6 * s, -1.7 * s, 4.4 * s, 3.4 * s);
          ctx.strokeStyle = "rgba(15,23,42,0.45)";
          ctx.lineWidth = 0.7 * s;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 2. Curated park cats lounging in Mellat Park, Azadi, Tabiat
    for (const c of this.cats) {
      c.sx = -999; c.sy = -999;
      if (px < 0.32) continue;
      const [sx, sy] = toScreen(c.x, c.y);
      if (sx < vx0 - 30 || sy < vy0 - 30 || sx > vx1 + 30 || sy > vy1 + 30) continue;
      c.sx = sx; c.sy = sy;
      const s = Math.max(0.85, Math.min(2.1, px * 1.15)) * dpr;
      const wag = Math.sin(this.t * 3.2 + c.phase) * 2.2 * s;
      ctx.save();
      ctx.translate(sx, sy);
      // Soft shadow
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath(); ctx.ellipse(0, 2 * s, 4.8 * s, 2.2 * s, 0, 0, Math.PI * 2); ctx.fill();
      // Curled tail wagging gently
      ctx.strokeStyle = c.shade; ctx.lineWidth = 1.4 * s; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-3 * s, 0.5 * s); ctx.quadraticCurveTo(-7 * s, -2 * s + wag, -5.5 * s, -4.5 * s + wag * 0.5); ctx.stroke();
      // Body + head + pointy ears
      ctx.fillStyle = c.fur;
      ctx.beginPath(); ctx.ellipse(0, 0, 4.2 * s, 2.8 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3.0 * s, -2.5 * s, 2.3 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.shade;
      ctx.beginPath(); ctx.moveTo(1.5 * s, -4.2 * s); ctx.lineTo(2.1 * s, -6.5 * s); ctx.lineTo(3.2 * s, -4.5 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(3.3 * s, -4.5 * s); ctx.lineTo(4.6 * s, -6.3 * s); ctx.lineTo(4.9 * s, -3.9 * s); ctx.fill();
      ctx.restore();
    }

    // 3. Floating meow / purr bubbles
    for (const b of this.bubbles) {
      const age = this.t - b.t;
      const a = Math.max(0, 1 - Math.max(0, age - 1.2));
      const [sx, sy] = toScreen(b.x, b.y);
      const y = sy - (16 + age * 22) * dpr;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `700 ${12 * dpr}px ui-sans-serif, system-ui, sans-serif`;
      const tw = ctx.measureText(b.text).width + 14 * dpr;
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.strokeStyle = "#0e7490";
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.roundRect(sx - tw / 2, y - 13 * dpr, tw, 22 * dpr, 11 * dpr);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(b.text, sx, y - 2 * dpr);
      ctx.restore();
    }
  }
}
