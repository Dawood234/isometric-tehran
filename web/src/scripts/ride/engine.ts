/**
 * Sky Ride 3D — Two Iconic Anime/Cinematic 3D Cycling Worlds in One 60 FPS Engine!
 *  - World 1: 🏰 Citadel Hill (Ghibli sunlit rolling hillside, 14,500 waving grass blades, castle wall & White Cathedral)
 *  - World 2: 🌆 Giant Wall City (Golden-hour 950m skyscraper canyon, razor-thin wall ledges, sky-bridge & anime speed-lines)
 */
import * as THREE from "three";
import { buildBikeRig, CITADEL_BIKE_STYLE, RideAudio } from "./bike.ts";
import { createCitadelWorld, type RideWorld } from "./citadel.ts";
import { createWallCityWorld } from "./wallcity.ts";

const CSS = `
html, body {
  margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
  background: #0f172a; user-select: none; -webkit-user-select: none;
  font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
}
#ride-canvas, #ride-fx {
  position: fixed; inset: 0; width: 100%; height: 100%; display: block;
}
#ride-fx { pointer-events: none; z-index: 5; }
.rd-bar {
  position: fixed; z-index: 20; top: calc(12px + env(safe-area-inset-top, 0px));
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
}
.rd-left { left: 14px; }
.rd-right { right: 14px; }
.rd-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px;
  border-radius: 999px; border: 2px solid rgba(255,255,255,0.22);
  background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(10px);
  color: #f8fafc; font: 800 13px/1 ui-sans-serif, system-ui, sans-serif;
  text-decoration: none; cursor: pointer; box-shadow: 0 6px 18px rgba(0,0,0,0.32);
  transition: transform 0.1s, background 0.15s;
}
.rd-pill:hover { transform: translateY(-1px); background: rgba(30, 41, 59, 0.9); }
.rd-pill.active-blue { background: linear-gradient(135deg, #2563eb, #0284c7); border-color: #bae6fd; }
.rd-pill.active-warm { background: linear-gradient(135deg, #ea580c, #d97706); border-color: #fde68a; }
.rd-pill.on { background: linear-gradient(135deg, #16a34a, #059669); border-color: #bbf7d0; }

#rd-banner {
  position: fixed; z-index: 22; left: 50%; top: calc(64px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); padding: 9px 18px; border-radius: 999px;
  background: rgba(15, 23, 42, 0.85); border: 2px solid #facc15;
  color: #fef08a; font: 900 14px/1 ui-sans-serif, sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4); pointer-events: none; white-space: nowrap;
}
#rd-banner[hidden] { display: none; }

#rd-hud-bot {
  position: fixed; z-index: 20; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px;
  pointer-events: none;
}
.rd-dash {
  display: flex; align-items: center; gap: 14px; padding: 9px 18px;
  border-radius: 999px; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(10px);
  border: 2px solid rgba(255,255,255,0.22); color: #f8fafc;
  box-shadow: 0 10px 26px rgba(0,0,0,0.38);
}
.rd-spd { font: 900 22px/1 ui-sans-serif, sans-serif; letter-spacing: -0.02em; color: #fde047; min-width: 84px; }
.rd-spd span { font-size: 11px; color: #cbd5e1; margin-left: 2px; }
.rd-boost-wrap { width: 92px; height: 9px; border-radius: 999px; background: rgba(255,255,255,0.18); overflow: hidden; }
.rd-boost-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #38bdf8, #facc15, #f97316); transition: width 0.06s; }
.rd-prog { font: 800 12px/1 ui-sans-serif, sans-serif; color: #e2e8f0; white-space: nowrap; }
.rd-hint {
  padding: 4px 12px; border-radius: 999px; background: rgba(15, 23, 42, 0.6);
  color: #e2e8f0; font: 700 11px/1.2 ui-sans-serif, sans-serif; white-space: nowrap;
}

/* Clean Mobile Touch Pedals & Steer */
#rd-touch { position: fixed; inset: 0; z-index: 19; pointer-events: none; }
#rd-touch[hidden] { display: none; }
.rd-trow-l { position: fixed; left: 16px; bottom: calc(88px + env(safe-area-inset-bottom, 0px)); display: flex; gap: 10px; pointer-events: auto; }
.rd-trow-r { position: fixed; right: 16px; bottom: calc(88px + env(safe-area-inset-bottom, 0px)); display: flex; gap: 10px; pointer-events: auto; }
.rd-tbtn {
  width: 66px; height: 66px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.55);
  background: rgba(15, 23, 42, 0.65); color: #fff; font: 900 20px ui-sans-serif, sans-serif;
  box-shadow: 0 6px 18px rgba(0,0,0,0.4); cursor: pointer; touch-action: none;
}
.rd-tbtn.boost { background: rgba(234, 88, 12, 0.85); font-size: 13px; }
.rd-tbtn.hop { background: rgba(22, 163, 74, 0.85); font-size: 13px; }

@media (max-width: 640px) {
  .rd-hint { display: none; }
  .rd-pill { padding: 7px 10px; font-size: 12px; }
}
`;

export function mountSkyRide(basePath: string) {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  // WebGL 3D Canvas
  const canvas = document.createElement("canvas");
  canvas.id = "ride-canvas";
  document.body.appendChild(canvas);

  // 2D Anime Speed-Lines Overlay Canvas!
  const fxCanvas = document.createElement("canvas");
  fxCanvas.id = "ride-fx";
  document.body.appendChild(fxCanvas);
  const fxCtx = fxCanvas.getContext("2d")!;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const resizeFx = () => {
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  };
  resizeFx();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 2000);

  // Dynamic Lighting (reconfigured cleanly per world!)
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3f8f29, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 260;
  const sd = 85;
  sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
  scene.add(sun);
  scene.add(sun.target);

  // Shared 3D Bicycle + Flowing Cape Rig & Procedural Audio
  const bike = buildBikeRig(CITADEL_BIKE_STYLE);
  scene.add(bike.root);
  const audio = new RideAudio();

  // Build Both Playable Worlds!
  const worlds: Record<"citadel" | "wallcity", RideWorld> = {
    citadel: createCitadelWorld(),
    wallcity: createWallCityWorld(),
  };

  let activeWorld: RideWorld = worlds.citadel;
  let cinCam = true;

  const switchWorld = (id: "citadel" | "wallcity", pushUrl = true) => {
    scene.remove(activeWorld.group);
    activeWorld = worlds[id];
    scene.add(activeWorld.group);

    if (id === "citadel") {
      hemi.color.setHex(0xbae6fd);
      hemi.groundColor.setHex(0x2e7d22);
      hemi.intensity = 0.92;
      sun.color.setHex(0xfffef0);
      sun.intensity = 1.9;
      renderer.toneMappingExposure = 1.1;
    } else {
      hemi.color.setHex(0xfdba74);
      hemi.groundColor.setHex(0x3b1d5e);
      hemi.intensity = 1.05;
      sun.color.setHex(0xffa94d);
      sun.intensity = 2.05;
      renderer.toneMappingExposure = 1.18;
    }

    activeWorld.setupScene(scene, bike);
    updateSwitcherUi();
    if (pushUrl) {
      const u = new URL(location.href);
      u.searchParams.set("world", id);
      history.replaceState(null, "", u.href);
    }
  };

  // --- Minimal HUD DOM ---
  const barL = document.createElement("div");
  barL.className = "rd-bar rd-left";
  barL.innerHTML = `
    <button type="button" class="rd-pill active-blue" id="rd-w-citadel">🏰 Citadel Hill</button>
    <button type="button" class="rd-pill" id="rd-w-wallcity">🌆 Giant Wall City</button>
    <a class="rd-pill" href="${basePath}/">🧱 3D Blox</a>
    <a class="rd-pill" href="${basePath}/map">🗺️ 2D Map</a>
  `;
  document.body.appendChild(barL);

  const barR = document.createElement("div");
  barR.className = "rd-bar rd-right";
  barR.innerHTML = `
    <button type="button" class="rd-pill on" id="rd-cam" title="Toggle Cinematic One-Take Camera [C]">🎥 CinCam</button>
    <button type="button" class="rd-pill" id="rd-music" title="Toggle Uplifting Cycling Synth Beat">🎵 Beat</button>
    <button type="button" class="rd-pill" id="rd-reset" title="Restart Run [R]">↺</button>
  `;
  document.body.appendChild(barR);

  const bannerEl = document.createElement("div");
  bannerEl.id = "rd-banner";
  bannerEl.hidden = true;
  document.body.appendChild(bannerEl);

  const hudBot = document.createElement("div");
  hudBot.id = "rd-hud-bot";
  hudBot.innerHTML = `
    <div class="rd-dash">
      <div class="rd-spd" id="rd-spd">36<span>KM/H</span></div>
      <div class="rd-boost-wrap"><div class="rd-boost-fill" id="rd-bfill"></div></div>
      <div class="rd-prog" id="rd-prog">🏰 Citadel Hill</div>
    </div>
    <div class="rd-hint">A / D Steer & Lean · W Pedal · Shift Boost · Space Hop · C Camera</div>
  `;
  document.body.appendChild(hudBot);

  const updateSwitcherUi = () => {
    document.getElementById("rd-w-citadel")?.classList.toggle("active-blue", activeWorld.id === "citadel");
    document.getElementById("rd-w-wallcity")?.classList.toggle("active-warm", activeWorld.id === "wallcity");
  };

  document.getElementById("rd-w-citadel")?.addEventListener("click", () => switchWorld("citadel"));
  document.getElementById("rd-w-wallcity")?.addEventListener("click", () => switchWorld("wallcity"));
  document.getElementById("rd-cam")?.addEventListener("click", (e) => {
    cinCam = !cinCam;
    const b = e.currentTarget as HTMLButtonElement;
    b.classList.toggle("on", cinCam);
    b.textContent = cinCam ? "🎥 CinCam" : "🎥 Chase";
  });
  document.getElementById("rd-music")?.addEventListener("click", (e) => {
    const on = audio.toggleMusic();
    const b = e.currentTarget as HTMLButtonElement;
    b.classList.toggle("on", on);
    b.textContent = on ? "🔊 Beat" : "🎵 Beat";
  });
  document.getElementById("rd-reset")?.addEventListener("click", () => activeWorld.reset());

  // Touch Controls for Mobile
  const touchEl = document.createElement("div");
  touchEl.id = "rd-touch";
  touchEl.hidden = !("ontouchstart" in window || navigator.maxTouchPoints > 0);
  touchEl.innerHTML = `
    <div class="rd-trow-l">
      <button type="button" class="rd-tbtn" id="rd-tl">◀</button>
      <button type="button" class="rd-tbtn" id="rd-tr">▶</button>
    </div>
    <div class="rd-trow-r">
      <button type="button" class="rd-tbtn hop" id="rd-thop">HOP</button>
      <button type="button" class="rd-tbtn boost" id="rd-tboost">BOOST</button>
    </div>
  `;
  document.body.appendChild(touchEl);

  const touchState = { left: false, right: false, boost: false, hop: false };
  const bindHold = (id: string, key: keyof typeof touchState) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); touchState[key] = true; });
    const off = () => { touchState[key] = false; };
    el.addEventListener("pointerup", off);
    el.addEventListener("pointercancel", off);
  };
  bindHold("rd-tl", "left");
  bindHold("rd-tr", "right");
  bindHold("rd-tboost", "boost");
  bindHold("rd-thop", "hop");

  // Keyboard Controls
  const keys = new Set<string>();
  let hopQueued = false;
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === " ") { e.preventDefault(); hopQueued = true; }
    if (k === "c") {
      cinCam = !cinCam;
      const b = document.getElementById("rd-cam");
      if (b) { b.classList.toggle("on", cinCam); b.textContent = cinCam ? "🎥 CinCam" : "🎥 Chase"; }
    }
    if (k === "r") activeWorld.reset();
    if (k === "1") switchWorld("citadel");
    if (k === "2") switchWorld("wallcity");
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    resizeFx();
  });

  // Read initial world from ?world=wallcity or default to citadel!
  const initId = new URLSearchParams(location.search).get("world") === "wallcity" ? "wallcity" : "citadel";
  switchWorld(initId, false);

  const spdEl = document.getElementById("rd-spd")!;
  const bFillEl = document.getElementById("rd-bfill") as HTMLDivElement;
  const progEl = document.getElementById("rd-prog")!;

  // Draw Crisp Anime Radial Speed-Lines Overlay when blazing fast!
  const drawSpeedLines = (intensity: number, now: number) => {
    const w = fxCanvas.width, h = fxCanvas.height;
    fxCtx.clearRect(0, 0, w, h);
    if (intensity <= 0.04) return;
    const cx = w * 0.5, cy = h * 0.5;
    const maxR = Math.hypot(cx, cy);
    const count = Math.floor(18 + intensity * 38);
    const flicker = Math.floor(now / 45);
    fxCtx.strokeStyle = activeWorld.id === "wallcity"
      ? `rgba(255, 243, 214, ${Math.min(0.62, intensity * 0.52)})`
      : `rgba(255, 255, 255, ${Math.min(0.55, intensity * 0.45)})`;
    fxCtx.lineWidth = 2.2;
    fxCtx.beginPath();
    for (let i = 0; i < count; i++) {
      const seed = (i * 19.7 + flicker * 7.13) % (Math.PI * 2);
      const inner = maxR * (0.52 + ((i * 31 + flicker) % 19) * 0.014 - intensity * 0.14);
      fxCtx.moveTo(cx + Math.cos(seed) * inner, cy + Math.sin(seed) * inner);
      fxCtx.lineTo(cx + Math.cos(seed) * (maxR + 20), cy + Math.sin(seed) * (maxR + 20));
    }
    fxCtx.stroke();
  };

  let lastT = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const steer = (keys.has("d") || keys.has("arrowright") || touchState.right ? 1 : 0)
      - (keys.has("a") || keys.has("arrowleft") || touchState.left ? 1 : 0);
    const fwd = (keys.has("w") || keys.has("arrowup") ? 1 : 0)
      - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
    const boost = keys.has("shift") || touchState.boost;
    const hop = hopQueued || touchState.hop;
    hopQueued = false;

    const status = activeWorld.update(dt, { fwd, steer, boost, hop, cinCam }, bike, camera, audio);

    // Keep shadow-casting directional sun centered around the moving cyclist!
    const bp = bike.root.position;
    if (activeWorld.id === "citadel") {
      sun.position.set(bp.x + 38, bp.y + 88, bp.z + 36); // high right-front sun lights meadow bright lime while fortress wall casts crisp diagonal shadow!
    } else {
      sun.position.set(bp.x + 95, bp.y + 38, bp.z - 80); // low golden sunset light raking down the skyscraper canyon!
    }
    sun.target.position.copy(bp);

    audio.updateWind(status.speedKmh / 2.5, boost ? 1 : 0);
    drawSpeedLines(status.speedLines, now);

    spdEl.innerHTML = `${status.speedKmh}<span>KM/H</span>`;
    bFillEl.style.width = `${Math.round(status.boostRatio * 100)}%`;
    progEl.textContent = status.progressText;
    if (status.banner) {
      bannerEl.hidden = false;
      bannerEl.textContent = status.banner;
    } else {
      bannerEl.hidden = true;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  Object.assign(window as object, {
    __skyRide: {
      switchWorld,
      setKeys: (opts: { boost?: boolean; steer?: number }) => {
        if (opts.boost) keys.add("shift"); else keys.delete("shift");
        if (opts.steer && opts.steer > 0) keys.add("d"); else keys.delete("d");
        if (opts.steer && opts.steer < 0) keys.add("a"); else keys.delete("a");
      },
    },
  });
}
