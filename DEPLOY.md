# Free Hosting Guide — Isometric Tehran: Arcade

**Isometric Tehran** is a 100% static web game (HTML + JS + AVIF map tiles + peer-to-peer WebRTC Co-Op), so it costs **$0/month** to host and scale!

---

## Option 1: Cloudflare Pages (Recommended — Unlimited Bandwidth & Fastest Global CDN)

Why Cloudflare Pages beats GitHub Pages as your game grows:
- **Unlimited bandwidth** (no 100 GB/month cap)
- **300+ global edge locations** (fast tile loading worldwide)
- **Auto-deploys** every time you push to `Dawood234/isometric-tehran`
- **Free custom domain** + automatic HTTPS

### 5-Step Setup (Free, No Credit Card Needed)
1. On **Workers & Pages**, click the blue **`Create application`** button (top right).
2. Switch to the **`Pages`** tab at the top (next to *Workers*), then click **`Connect to Git`** (or **`Get started`** under *Import an existing Git repository*).
3. Connect GitHub and select **`Dawood234/isometric-tehran`** (Production branch: `main`).
4. Fill in the build settings:
   - **Project name:** `isometric-tehran`
   - **Framework preset:** `Astro` (or `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `web/dist`
   - *(No environment variables needed — Tehran tiles are bundled automatically!)*
5. Click **`Save and Deploy`**. Within ~1 minute, your game is live at **`https://isometric-tehran.pages.dev/`**!

> **Note:** Cloudflare Pages supports up to **20,000 files** per site (this project currently uses ~4,300 files, with each file well under Cloudflare's 25 MB per-file limit). If you ever expand to cover all of Tehran (> 20,000 tiles), move `data/web/regions/tehran/` into **Cloudflare R2** (10 GB free, $0 egress) and set `HOSTING.origin` in `pipeline/src/hosting.ts`.

---

## Option 2: itch.io (Best for Game Discovery, Comments & Ratings)

Publishing on [itch.io](https://itch.io) turns your project into a real discoverable indie game page!

### Recommended Setup (Zero File-Limit Hassle)
Because itch.io ZIP uploads have a 1,000-file limit per ZIP (while our zoomable 3D Tehran map has ~4,200 AVIF tiles), the cleanest way to publish on itch.io is:
1. Deploy the game on **Cloudflare Pages** (`https://isometric-tehran.pages.dev/`) or keep **GitHub Pages** (`https://dawood234.github.io/isometric-tehran/`).
2. Create a tiny `index.html` wrapper that embeds your live build fullscreen:
   ```html
   <!doctype html>
   <html lang="en">
   <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isometric Tehran: Arcade</title>
   <style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:0;overflow:hidden;background:#0e0f12}</style></head>
   <body><iframe src="https://dawood234.github.io/isometric-tehran/" allow="fullscreen; clipboard-write" allowfullscreen></iframe></body>
   </html>
   ```
3. Zip that single `index.html` (`isometric-tehran-itch.zip`).
4. On [itch.io/game/new](https://itch.io/game/new):
   - **Kind of project:** `HTML`
   - Upload `isometric-tehran-itch.zip` and check **"This file will be played in the browser"**
   - **Embed options:** `1280 × 720` + check **Fullscreen button** + **Mobile friendly**
   - Upload screenshots (Boss Battle, Mellat Park Arcade, Tabiat Bridge, Milad Tower) and publish!

---

## Option 3: Install as a Mobile / iPad App (PWA)

Isometric Tehran already includes a full Web App Manifest (`site.webmanifest`) and Service Worker (`sw.js`):
- **iPhone / iPad (Safari):** Open the game URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open the game URL → tap **Install App** (or open **🎮 PLAY HUB → 🏅 Trophies → 📲 Install Mobile App**).
