/**
 * Tehran Ride 3D · Real-Neighborhood 3D World (Mellat Park & ANY Neighborhood on Earth!)
 * Clean, focused, intuitive 3D experience using ONLY the real neighborhood as your environment:
 *  - Mode 1: 🚴 Bike with real-time cloth-sim flowing cape, smooth leaning, bunny-hop & anime speed-lines
 *  - Mode 2: 🏃 Walk (Roblox-style customizable avatar)
 *  - Mode 3: 🚕 Yellow Tehran Peykan Taxi
 *  - 🏙️ Rooftops ↔ 🌳 Streets: Ride through real waving park grass & streets OR across real rooftop sky-bridges!
 *  - ☀️ Day ↔ 🌅 Golden-Hour Sunset ↔ 🌃 Night (lights up glowing windows across every real building!)
 *  - 📍 Pick ANY Neighborhood on Earth + 👥 2-Player Online Co-Op
 */
import * as THREE from "three";
import { buildBikeRig, CITADEL_BIKE_STYLE, RideAudio } from "./bike.ts";
import { BloxCoop3D } from "./coop3d.ts";
import { fetchNeighborhood3D, mountMiniMapPicker, PLACE_PRESETS, searchPlace } from "./location.ts";
import {
  buildNeighborhoodWorld, buildRobloxAvatar, buildRobloxCar,
  type AiCar, type AvatarRig, type Bird3D, type BoxCollider, type MellatCityData,
  type NeighborhoodRing, type SkyBridge,
} from "./models.ts";
import { loadSave, writeSave, type HatKind, type NeighborhoodSave, type RideMode, type TimeOfDay } from "./types.ts";

const SKIN_COLORS = ["#fbd3a8", "#fcd34d", "#f5cba7", "#d9a066", "#8d5524", "#e0f2fe"];
const SHIRT_COLORS = ["#38bdf8", "#f8fafc", "#ef4444", "#22c55e", "#a855f7", "#f59e0b", "#ec4899", "#0f172a"];
const PANTS_COLORS = ["#1e3a8a", "#0f172a", "#334155", "#15803d", "#7c2d12", "#4c1d95"];
const CAPE_COLORS = ["#f9411c", "#ef4444", "#facc15", "#38bdf8", "#a855f7", "#22c55e", "#f8fafc"];
const HATS: Array<{ id: HatKind; label: string }> = [
  { id: "cap", label: "🧢 Cap" },
  { id: "crown", label: "👑 Crown" },
  { id: "headphones", label: "🎧 Phones" },
  { id: "shades", label: "🕶️ Shades" },
  { id: "none", label: "✨ None" },
];

const CSS = `
html, body {
  margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
  background: #38bdf8; user-select: none; -webkit-user-select: none;
  font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
}
#blox-canvas, #blox-fx {
  position: fixed; inset: 0; width: 100%; height: 100%; display: block;
}
#blox-canvas { touch-action: none; }
#blox-fx { pointer-events: none; z-index: 6; }

.bx-top-left, .bx-top-right {
  position: fixed; z-index: 20; top: calc(12px + env(safe-area-inset-top, 0px));
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
}
.bx-top-left { left: 14px; max-width: 54vw; }
.bx-top-right { right: 14px; justify-content: flex-end; }
.bx-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px;
  border-radius: 999px; border: 2px solid rgba(255,255,255,0.24);
  background: rgba(15, 23, 42, 0.74); backdrop-filter: blur(10px);
  color: #f8fafc; font: 800 13px/1 ui-sans-serif, system-ui, sans-serif;
  text-decoration: none; cursor: pointer; box-shadow: 0 6px 18px rgba(0,0,0,0.3);
  transition: transform 0.1s, background 0.15s;
}
.bx-pill:hover { transform: translateY(-1px); background: rgba(30, 41, 59, 0.92); }
.bx-pill.blue { background: linear-gradient(135deg, #0284c7, #2563eb); border-color: rgba(186,230,253,0.75); }
.bx-pill.warm { background: linear-gradient(135deg, #ea580c, #d97706); border-color: rgba(254,240,138,0.8); }
.bx-pill.green { background: linear-gradient(135deg, #16a34a, #059669); border-color: rgba(187,247,208,0.75); }
.bx-pill.gold { background: linear-gradient(135deg, #eab308, #f59e0b); color: #1e1b4b; border-color: #fef08a; }

/* Bottom HUD: Clean 3-Slot Mode Bar + Speedometer */
#bx-bot-wrap {
  position: fixed; z-index: 20; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px;
}
.bx-bot-row { display: flex; align-items: center; gap: 10px; }
.bx-hotbar {
  display: flex; gap: 7px; padding: 6px; border-radius: 18px;
  background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(10px);
  border: 2px solid rgba(255,255,255,0.22); box-shadow: 0 10px 28px rgba(0,0,0,0.38);
}
.bx-slot {
  position: relative; width: 64px; height: 60px; border-radius: 13px;
  border: 2.5px solid rgba(255,255,255,0.16); background: rgba(30, 41, 59, 0.84);
  color: #f8fafc; cursor: pointer; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px; transition: transform 0.1s, border-color 0.12s;
}
.bx-slot:hover { transform: translateY(-2px); }
.bx-slot.on {
  border-color: #facc15; background: linear-gradient(180deg, rgba(250,204,21,0.3), rgba(30,41,59,0.95));
  box-shadow: 0 0 16px rgba(250, 204, 21, 0.42);
}
.bx-slot .num { position: absolute; top: 3px; left: 6px; font: 900 10px/1 ui-sans-serif, sans-serif; color: #94a3b8; }
.bx-slot.on .num { color: #facc15; }
.bx-slot .emo { font-size: 24px; line-height: 1; }
.bx-slot .lbl { font: 800 10px/1 ui-sans-serif, sans-serif; color: #e2e8f0; }

.bx-dash {
  display: flex; align-items: center; gap: 10px; padding: 8px 14px;
  border-radius: 16px; background: rgba(15, 23, 42, 0.74); backdrop-filter: blur(10px);
  border: 2px solid rgba(255,255,255,0.2); color: #f8fafc;
}
.bx-spd { font: 900 20px/1 ui-sans-serif, sans-serif; color: #fde047; min-width: 72px; }
.bx-spd span { font-size: 10px; color: #cbd5e1; margin-left: 2px; }
.bx-bwrap { width: 68px; height: 8px; border-radius: 999px; background: rgba(255,255,255,0.18); overflow: hidden; }
.bx-bfill { height: 100%; width: 100%; background: linear-gradient(90deg, #38bdf8, #facc15, #f97316); }
.bx-rings { font: 800 12px/1 ui-sans-serif, sans-serif; color: #fef08a; white-space: nowrap; }

.bx-hint {
  padding: 4px 12px; border-radius: 999px; background: rgba(15,23,42,0.6);
  color: #e2e8f0; font: 700 11px/1.2 ui-sans-serif, sans-serif; white-space: nowrap;
}

/* Live Neighborhood Mini-Map Radar */
#bx-radar {
  position: fixed; z-index: 20; left: 14px; bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  width: 142px; height: 142px; border-radius: 18px;
  border: 2.5px solid rgba(255,255,255,0.3); background: rgba(15,23,42,0.88);
  box-shadow: 0 8px 24px rgba(0,0,0,0.42); overflow: hidden; cursor: pointer;
}
#bx-radar canvas { width: 100%; height: 100%; display: block; }
#bx-radar .rlbl {
  position: absolute; left: 0; right: 0; bottom: 0; padding: 3px 6px; text-align: center;
  background: rgba(15,23,42,0.84); color: #f8fafc; font: 800 10px/1.2 ui-sans-serif, sans-serif;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

#bx-toasts {
  position: fixed; z-index: 30; top: calc(64px + env(safe-area-inset-top, 0px));
  left: 50%; transform: translateX(-50%); display: flex; flex-direction: column;
  align-items: center; gap: 6px; pointer-events: none;
}
.bx-toast {
  padding: 8px 16px; border-radius: 999px; background: rgba(15, 23, 42, 0.9);
  border: 2px solid #facc15; color: #fef08a; font: 900 13px/1.2 ui-sans-serif, sans-serif;
  box-shadow: 0 8px 22px rgba(0,0,0,0.38); white-space: nowrap;
}

/* Clean Popover Modal */
#bx-modal-bg {
  position: fixed; inset: 0; z-index: 40; background: rgba(2, 6, 23, 0.56);
  backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 14px;
}
#bx-modal-bg[hidden] { display: none; }
#bx-modal {
  width: min(440px, 95vw); max-height: 86vh; overflow-y: auto; border-radius: 22px;
  background: linear-gradient(180deg, rgba(15,23,42,0.97), rgba(15,23,42,0.94));
  border: 2px solid rgba(56,189,248,0.45); color: #f8fafc; padding: 18px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.65);
}
#bx-modal h3 { margin: 0 0 12px; font: 900 18px/1.15 ui-sans-serif, sans-serif; display: flex; justify-content: space-between; align-items: center; }
#bx-modal .xbtn {
  width: 30px; height: 30px; border-radius: 50%; border: 0; background: rgba(255,255,255,0.12);
  color: #fff; font: 900 14px/1 ui-sans-serif, sans-serif; cursor: pointer;
}
.bx-sec { font: 800 11px/1 ui-sans-serif, sans-serif; text-transform: uppercase; letter-spacing: 0.08em; color: #7dd3fc; margin: 12px 0 8px; }
.bx-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.bx-btn {
  padding: 10px 12px; border-radius: 12px; border: 0; cursor: pointer;
  font: 800 13px/1.1 ui-sans-serif, sans-serif; color: #fff;
  background: linear-gradient(135deg, #0284c7, #2563eb); transition: transform 0.1s;
}
.bx-btn:hover { transform: translateY(-1px); }
.bx-btn.green { background: linear-gradient(135deg, #16a34a, #059669); }
.bx-btn.gold { background: linear-gradient(135deg, #eab308, #f59e0b); color: #1e1b4b; }
.bx-btn.red { background: linear-gradient(135deg, #dc2626, #e11d48); }
.bx-btn.sec { background: rgba(255,255,255,0.12); color: #f8fafc; }
.bx-swatches { display: flex; flex-wrap: wrap; gap: 8px; }
.bx-swatch { width: 32px; height: 32px; border-radius: 50%; border: 3px solid rgba(255,255,255,0.22); cursor: pointer; }
.bx-swatch.on { border-color: #facc15; transform: scale(1.12); }
#bx-modal input {
  width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px;
  border: 1.5px solid rgba(255,255,255,0.22); background: rgba(2,6,23,0.6); color: #fff;
  font: 700 13px/1.2 ui-sans-serif, sans-serif;
}

/* Mobile Touch Controls */
#bx-touch { position: fixed; inset: 0; z-index: 19; pointer-events: none; }
#bx-touch[hidden] { display: none; }
#bx-stick-zone {
  position: fixed; left: 20px; bottom: calc(100px + env(safe-area-inset-bottom, 0px));
  width: 112px; height: 112px; border-radius: 50%; pointer-events: auto;
  background: rgba(15,23,42,0.42); border: 2.5px solid rgba(255,255,255,0.35);
}
#bx-stick-knob {
  position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px;
  border-radius: 50%; background: rgba(255,255,255,0.88);
}
#bx-touch-right {
  position: fixed; right: 18px; bottom: calc(100px + env(safe-area-inset-bottom, 0px));
  display: flex; flex-direction: column; gap: 10px; pointer-events: auto; align-items: flex-end;
}
.bx-tbtn {
  width: 68px; height: 68px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.65);
  background: rgba(34, 197, 94, 0.86); color: #fff; font: 900 13px ui-sans-serif, sans-serif;
  box-shadow: 0 8px 22px rgba(0,0,0,0.4); cursor: pointer;
}
.bx-tbtn.boost { background: rgba(234, 88, 12, 0.88); width: 58px; height: 58px; font-size: 11px; }

@media (max-width: 640px) {
  .bx-hint { display: none; }
  .bx-dash { display: none; }
  #bx-radar { width: 94px; height: 94px; top: calc(58px + env(safe-area-inset-top, 0px)); bottom: auto; left: 12px; }
}
`;

function hexNum(hex: string, fallback: number): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return Number.isFinite(n) ? n : fallback;
}

function makeSkyTexture(tod: TimeOfDay): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 16; c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (tod === "day") {
    g.addColorStop(0.0, "#1d4ed8");
    g.addColorStop(0.45, "#3b82f6");
    g.addColorStop(0.75, "#bae6fd");
    g.addColorStop(1.0, "#e0f2fe");
  } else if (tod === "sunset") {
    g.addColorStop(0.0, "#3b1d5e");
    g.addColorStop(0.32, "#7c3b6e");
    g.addColorStop(0.55, "#db6b5c");
    g.addColorStop(0.74, "#fb923c");
    g.addColorStop(0.92, "#fde047");
    g.addColorStop(1.0, "#f59e0b");
  } else {
    g.addColorStop(0.0, "#020617");
    g.addColorStop(0.55, "#0f172a");
    g.addColorStop(0.85, "#1e1b4b");
    g.addColorStop(1.0, "#312e81");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function mountMellatBloxWorld(basePath: string) {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const save: NeighborhoodSave = loadSave();
  const audio = new RideAudio();

  // --- Three.js Renderer + 2D Anime Speed-Lines Overlay ---
  const canvas = document.createElement("canvas");
  canvas.id = "blox-canvas";
  document.body.appendChild(canvas);

  const fxCanvas = document.createElement("canvas");
  fxCanvas.id = "blox-fx";
  document.body.appendChild(fxCanvas);
  const fxCtx = fxCanvas.getContext("2d")!;
  const resizeFx = () => { fxCanvas.width = window.innerWidth; fxCanvas.height = window.innerHeight; };
  resizeFx();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 1600);

  // Sky Gradient Dome (follows player cleanly!)
  const skyMat = new THREE.MeshBasicMaterial({ map: makeSkyTexture(save.timeOfDay), side: THREE.BackSide, fog: false, depthWrite: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), skyMat);
  scene.add(skyDome);

  // Lighting (Day / Sunset / Night!)
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x4ade80, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 340;
  const sd = 105;
  sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
  scene.add(sun);
  scene.add(sun.target);

  // Fluffy Stylized Clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 9), cloudMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(9, 3.8, 7), cloudMat); b2.position.set(4, 2.2, 0);
    const b3 = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 6), cloudMat); b3.position.set(-5, 1.8, 1);
    cg.add(b1, b2, b3);
    cg.position.set((Math.random() - 0.5) * 460, 88 + Math.random() * 26, (Math.random() - 0.5) * 460);
    scene.add(cg);
    clouds.push(cg);
  }

  // --- Dynamic Real-World Neighborhood State ---
  let cityGroup: THREE.Group | null = null;
  let cityData: MellatCityData | null = null;
  let colliders: BoxCollider[] = [];
  let skyBridges: SkyBridge[] = [];
  let rings: NeighborhoodRing[] = [];
  let boats: THREE.Group[] = [];
  let aiCars: AiCar[] = [];
  let birds: Bird3D[] = [];
  let windowMats: THREE.MeshStandardMaterial[] = [];
  let grassUniforms = { uTime: { value: 0 } };
  let streetSpawn = { x: 0, y: 0.2, z: 6, yaw: Math.PI };
  let rooftopSpawn = { x: 0, y: 18, z: 6, yaw: Math.PI };
  let onRooftops = false;

  let curLat = 35.77883, curLon = 51.41288, curPlace = "Mellat Park & Valiasr";
  const urlParams = new URLSearchParams(location.search);
  const pLat = Number(urlParams.get("lat")), pLon = Number(urlParams.get("lon"));
  if (Number.isFinite(pLat) && Number.isFinite(pLon) && Math.abs(pLat) <= 85 && Math.abs(pLon) <= 180 && (pLat !== 0 || pLon !== 0)) {
    curLat = pLat; curLon = pLon;
    curPlace = urlParams.get("place") || `${pLat.toFixed(3)}, ${pLon.toFixed(3)}`;
  }

  const applyTimeOfDay = (tod: TimeOfDay) => {
    save.timeOfDay = tod;
    writeSave(save);
    skyMat.map = makeSkyTexture(tod);
    skyMat.needsUpdate = true;

    if (tod === "day") {
      scene.background = new THREE.Color(0x3b82f6);
      scene.fog = new THREE.FogExp2(0x93c5fd, 0.0011);
      hemi.color.setHex(0xe0f2fe); hemi.groundColor.setHex(0x4ade80); hemi.intensity = 0.95;
      sun.color.setHex(0xfffef0); sun.intensity = 1.6;
      cloudMat.color.setHex(0xffffff);
      renderer.toneMappingExposure = 1.08;
      windowMats.forEach((m) => { m.emissiveIntensity = 0.08; });
    } else if (tod === "sunset") {
      scene.background = new THREE.Color(0xc26d5c);
      scene.fog = new THREE.FogExp2(0xd97d54, 0.00145);
      hemi.color.setHex(0xfdba74); hemi.groundColor.setHex(0x3b1d5e); hemi.intensity = 1.05;
      sun.color.setHex(0xffa94d); sun.intensity = 1.95;
      cloudMat.color.setHex(0xfdba74);
      renderer.toneMappingExposure = 1.18;
      windowMats.forEach((m) => { m.emissiveIntensity = 0.72; });
    } else {
      scene.background = new THREE.Color(0x0b1120);
      scene.fog = new THREE.FogExp2(0x0f172a, 0.0016);
      hemi.color.setHex(0x6366f1); hemi.groundColor.setHex(0x0f172a); hemi.intensity = 0.45;
      sun.color.setHex(0x93c5fd); sun.intensity = 0.52;
      cloudMat.color.setHex(0x334155);
      renderer.toneMappingExposure = 1.05;
      windowMats.forEach((m) => { m.emissiveIntensity = 0.98; });
    }
    const todBtn = document.getElementById("bx-tod");
    if (todBtn) todBtn.textContent = tod === "day" ? "☀️ Day" : tod === "sunset" ? "🌅 Sunset" : "🌃 Night";
  };

  // --- Player 3D Rigs (1: Bike + Flowing Cape, 2: Roblox Avatar, 3: Yellow Peykan Taxi) ---
  const playerGroup = new THREE.Group();
  scene.add(playerGroup);

  const bikeRig = buildBikeRig(CITADEL_BIKE_STYLE);
  bikeRig.root.rotation.y = Math.PI; // Bike faces -Z locally -> align with playerGroup +Z forward!
  playerGroup.add(bikeRig.root);

  const avatarRig: AvatarRig = buildRobloxAvatar(save.avatar);
  avatarRig.root.visible = false;
  playerGroup.add(avatarRig.root);

  const carMesh = buildRobloxCar(false);
  carMesh.visible = false;
  playerGroup.add(carMesh);

  const syncAvatarColors = () => {
    avatarRig.setColors(save.avatar);
    bikeRig.setStyle({
      ...CITADEL_BIKE_STYLE,
      jersey: hexNum(save.avatar.shirt, 0x38bdf8),
      shorts: hexNum(save.avatar.pants, 0x1e3a8a),
      cape: hexNum(save.avatar.cape, 0xf9411c),
    });
  };
  syncAvatarColors();

  // --- Player Physics & Camera State ---
  let mode: RideMode = 1; // 1=Bike (default), 2=Walk, 3=Taxi
  let px = 0, py = 0.2, pz = 6;
  let vx = 0, vy = 0, vz = 0;
  let yaw = Math.PI; // +Z forward vector = (sin(yaw), cos(yaw))
  let bikeSpeed = 0;
  let lean = 0;
  let boostEnergy = 1;
  let boostActive = 0;
  let grounded = true;
  let coyoteTimer = 0;
  let jumpBuffer = 0;
  let camYaw = 0; // camera sits at +(sin(camYaw), cos(camYaw)) behind player
  let camPitch = 0.26;
  let camDist = 7.8;
  let manualOrbitTimer = 0;
  let snapCamera = true;

  // --- Toast Helper ---
  const toastsEl = document.createElement("div");
  toastsEl.id = "bx-toasts";
  document.body.appendChild(toastsEl);
  const toast = (msg: string) => {
    const d = document.createElement("div");
    d.className = "bx-toast";
    d.textContent = msg;
    toastsEl.appendChild(d);
    setTimeout(() => { d.style.opacity = "0"; d.style.transition = "opacity 0.3s"; setTimeout(() => d.remove(), 320); }, 2500);
  };

  // --- 2-Player 3D Co-Op (Same Neighborhood!) ---
  const coop = new BloxCoop3D(
    scene,
    () => ({
      name: save.name, x: px, y: py, z: pz, yaw,
      speed: mode === 2 ? Math.hypot(vx, vz) : Math.abs(bikeSpeed),
      lean, mode, avatar: save.avatar,
    }),
    (msg) => toast(msg),
  );

  // --- Mode & Elevation Switchers ---
  const setMode = (next: RideMode) => {
    mode = next;
    bikeRig.root.visible = mode === 1;
    avatarRig.root.visible = mode === 2;
    carMesh.visible = mode === 3;
    camDist = mode === 1 ? 7.6 : mode === 2 ? 10.5 : 12.5;
    document.querySelectorAll<HTMLButtonElement>(".bx-slot").forEach((b) =>
      b.classList.toggle("on", Number(b.dataset.slot) === mode));
  };

  const goRooftops = (toRoof: boolean) => {
    onRooftops = toRoof;
    const sp = toRoof ? rooftopSpawn : streetSpawn;
    px = sp.x; py = sp.y; pz = sp.z;
    vx = 0; vy = 0; vz = 0; bikeSpeed = 0; yaw = sp.yaw;
    camYaw = yaw + Math.PI;
    snapCamera = true;
    const rb = document.getElementById("bx-roof-btn");
    if (rb) {
      rb.textContent = toRoof ? "🌳 Street Level" : "🏙️ Rooftops";
      rb.classList.toggle("warm", toRoof);
    }
    if (toRoof && mode === 3) setMode(1); // switch taxi -> bike on narrow sky-bridges!
    audio.whoosh();
    toast(toRoof ? `🏙️ Rooftop Sky-Bridges above ${curPlace}!` : `🌳 Street & Park Level in ${curPlace}!`);
  };

  // --- Dynamic Real Neighborhood Loader ---
  const loadNeighborhood = async (lat: number, lon: number, placeName: string, pushUrl = true) => {
    const locBtn = document.getElementById("bx-loc-btn");
    if (locBtn) locBtn.textContent = `⏳ Loading ${placeName.slice(0, 18)}...`;
    try {
      const data = await fetchNeighborhood3D(lat, lon, placeName, basePath);
      if (cityGroup) scene.remove(cityGroup);
      const built = buildNeighborhoodWorld(scene, data);
      cityGroup = built.group;
      cityData = data;
      colliders = built.colliders;
      skyBridges = built.skyBridges;
      rings = built.rings;
      boats = built.boats;
      aiCars = built.aiCars;
      birds = built.birds;
      windowMats = built.windowMats;
      grassUniforms = built.grassUniforms;
      streetSpawn = built.streetSpawn;
      rooftopSpawn = built.rooftopSpawn;
      curLat = lat; curLon = lon; curPlace = data.name || placeName;

      applyTimeOfDay(save.timeOfDay);

      const btnNow = document.getElementById("bx-loc-btn");
      if (btnNow) btnNow.textContent = `📍 ${curPlace} ▾`;
      const rlbl = document.getElementById("bx-radar-lbl");
      if (rlbl) rlbl.textContent = curPlace;
      if (pushUrl) {
        const u = new URL(location.href);
        u.searchParams.set("lat", lat.toFixed(5));
        u.searchParams.set("lon", lon.toFixed(5));
        u.searchParams.set("place", curPlace);
        history.replaceState(null, "", u.href);
      }

      onRooftops = false;
      const sp = streetSpawn;
      px = sp.x; py = sp.y; pz = sp.z;
      vx = 0; vy = 0; vz = 0; bikeSpeed = 0; yaw = sp.yaw;
      camYaw = yaw + Math.PI;
      snapCamera = true;
      const rb = document.getElementById("bx-roof-btn");
      if (rb) { rb.textContent = "🏙️ Rooftops"; rb.classList.remove("warm"); }
      toast(`🌍 Riding in ${curPlace} (${data.buildings.length} real buildings · ${skyBridges.length} sky-bridges)`);
    } catch (err) {
      console.error("NEIGHBORHOOD_LOAD_ERR:", err);
      const btnNow = document.getElementById("bx-loc-btn");
      if (btnNow) btnNow.textContent = `📍 ${curPlace} ▾`;
      toast("⚠️ Could not fetch neighborhood map right now — try again!");
    }
  };

  // --- Ultra-Clean Real-Neighborhood HUD ---
  const topLeft = document.createElement("div");
  topLeft.className = "bx-top-left";
  topLeft.innerHTML = `
    <button type="button" class="bx-pill blue" id="bx-loc-btn" title="Pick ANY Neighborhood on Earth!">📍 ${curPlace} ▾</button>
    <a class="bx-pill" href="${basePath}/map" title="Open Isometric Tehran 2D Map">🗺️ 2D Map</a>
    <button type="button" class="bx-pill" id="bx-tod" title="Switch Day / Golden-Hour Sunset / Night [T]">☀️ Day</button>
    <button type="button" class="bx-pill" id="bx-music" title="Toggle Wind & Cycling Beat">🎵</button>
  `;
  document.body.appendChild(topLeft);

  const topRight = document.createElement("div");
  topRight.className = "bx-top-right";
  topRight.innerHTML = `
    <button type="button" class="bx-pill" id="bx-roof-btn" title="Toggle Street Level vs Real Rooftop Sky-Bridges [R]">🏙️ Rooftops</button>
    <button type="button" class="bx-pill" id="bx-avatar-btn">👕 Avatar</button>
    <button type="button" class="bx-pill green" id="bx-coop-btn">👥 Friend</button>
  `;
  document.body.appendChild(topRight);

  // Live Neighborhood Mini-Map Radar
  const radarWrap = document.createElement("div");
  radarWrap.id = "bx-radar";
  radarWrap.title = "Click to pick ANY neighborhood on Earth!";
  radarWrap.innerHTML = `<canvas width="180" height="180" id="bx-radar-c"></canvas><div class="rlbl" id="bx-radar-lbl">${curPlace}</div>`;
  document.body.appendChild(radarWrap);
  const radarCanvas = document.getElementById("bx-radar-c") as HTMLCanvasElement;
  const radarCtx = radarCanvas.getContext("2d")!;

  // Bottom 3-Slot Bar + Speedometer
  const botWrap = document.createElement("div");
  botWrap.id = "bx-bot-wrap";
  botWrap.innerHTML = `
    <div class="bx-bot-row">
      <div class="bx-hotbar">
        <button type="button" class="bx-slot on" data-slot="1"><span class="num">1</span><span class="emo">🚴</span><span class="lbl">Bike</span></button>
        <button type="button" class="bx-slot" data-slot="2"><span class="num">2</span><span class="emo">🏃</span><span class="lbl">Walk</span></button>
        <button type="button" class="bx-slot" data-slot="3"><span class="num">3</span><span class="emo">🚕</span><span class="lbl">Taxi</span></button>
      </div>
      <div class="bx-dash">
        <div class="bx-spd" id="bx-spd">0<span>KM/H</span></div>
        <div class="bx-bwrap"><div class="bx-bfill" id="bx-bfill"></div></div>
        <div class="bx-rings" id="bx-rings">⭕ ${save.rings}</div>
      </div>
    </div>
    <div class="bx-hint">WASD Ride · Shift Boost · Space Hop · R Rooftops · T Sunset/Day · Drag Orbit</div>
  `;
  document.body.appendChild(botWrap);
  const spdEl = document.getElementById("bx-spd")!;
  const bFillEl = document.getElementById("bx-bfill") as HTMLDivElement;
  const ringsEl = document.getElementById("bx-rings")!;

  botWrap.querySelectorAll<HTMLButtonElement>(".bx-slot").forEach((b) =>
    b.addEventListener("click", () => setMode(Number(b.dataset.slot) as RideMode)));

  document.getElementById("bx-tod")?.addEventListener("click", () => {
    const order: TimeOfDay[] = ["day", "sunset", "night"];
    const next = order[(order.indexOf(save.timeOfDay) + 1) % order.length];
    applyTimeOfDay(next);
  });
  document.getElementById("bx-music")?.addEventListener("click", (e) => {
    const on = audio.toggleMusic();
    const b = e.currentTarget as HTMLButtonElement;
    b.textContent = on ? "🔊" : "🎵";
    b.classList.toggle("green", on);
  });
  document.getElementById("bx-roof-btn")?.addEventListener("click", () => goRooftops(!onRooftops));

  // --- Clean Modal (Location Picker / Avatar & Cape / 2P Friend Co-Op) ---
  const modalBg = document.createElement("div");
  modalBg.id = "bx-modal-bg";
  modalBg.hidden = true;
  const modalEl = document.createElement("div");
  modalEl.id = "bx-modal";
  modalBg.appendChild(modalEl);
  document.body.appendChild(modalBg);
  modalBg.addEventListener("click", (e) => { if (e.target === modalBg) closeModal(); });

  let openModalKind: "none" | "location" | "avatar" | "coop" = "none";
  const closeModal = () => { openModalKind = "none"; modalBg.hidden = true; };

  const openModal = (kind: "location" | "avatar" | "coop") => {
    openModalKind = kind;
    modalBg.hidden = false;
    if (kind === "location") {
      let pickedLat = curLat, pickedLon = curLon, pickedName = curPlace;
      modalEl.innerHTML = `
        <h3><span>📍 Pick ANY Neighborhood in 3D!</span><button type="button" class="xbtn" id="bx-mclose">✕</button></h3>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <input id="bx-loc-q" placeholder="Search street, city, or paste Google Maps link / lat,lon..." />
          <button type="button" class="bx-btn" id="bx-loc-go" style="white-space:nowrap">🔍 Find</button>
        </div>
        <div id="bx-loc-res" style="display:grid;gap:5px;margin-bottom:8px"></div>
        <div id="bx-loc-map" style="margin-bottom:10px"></div>
        <button type="button" class="bx-btn green" id="bx-loc-spawn" style="width:100%;margin-bottom:10px">🚴 Ride This Neighborhood in 3D!</button>
        <div class="bx-sec">⚡ Instant Neighborhood Presets</div>
        <div class="bx-grid2">
          ${PLACE_PRESETS.map((p, i) => `<button type="button" class="bx-btn ${i === 0 ? "gold" : "sec"}" data-preset="${i}" style="font-size:12px;padding:8px">${p.emoji} ${p.name}</button>`).join("")}
        </div>
      `;
      modalEl.querySelector("#bx-mclose")?.addEventListener("click", closeModal);
      const picker = mountMiniMapPicker(modalEl.querySelector("#bx-loc-map") as HTMLDivElement, pickedLat, pickedLon, (la, lo) => {
        pickedLat = la; pickedLon = lo; pickedName = `Custom Spot (${la.toFixed(3)}, ${lo.toFixed(3)})`;
      });
      const resBox = modalEl.querySelector("#bx-loc-res") as HTMLDivElement;
      const runSearch = async () => {
        const q = (modalEl.querySelector("#bx-loc-q") as HTMLInputElement).value.trim();
        if (!q) return;
        resBox.innerHTML = `<div style="font-size:12px;color:#94a3b8">Searching "${q}"...</div>`;
        const hits = await searchPlace(q);
        if (!hits.length) { resBox.innerHTML = `<div style="font-size:12px;color:#fca5a5">No places found — try another spelling or click the map!</div>`; return; }
        resBox.innerHTML = hits.map((h, i) =>
          `<button type="button" class="bx-btn sec" data-hit="${i}" style="text-align:left;padding:7px 10px;font-size:12px">📍 <b>${h.name}</b> <span style="color:#94a3b8">${h.sub}</span></button>`
        ).join("");
        resBox.querySelectorAll<HTMLButtonElement>("[data-hit]").forEach((b) =>
          b.addEventListener("click", () => {
            const h = hits[Number(b.dataset.hit)];
            picker.setCenter(h.lat, h.lon);
            closeModal();
            void loadNeighborhood(h.lat, h.lon, h.name, true);
          }));
      };
      modalEl.querySelector("#bx-loc-go")?.addEventListener("click", () => { void runSearch(); });
      modalEl.querySelector("#bx-loc-q")?.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") void runSearch(); });
      modalEl.querySelector("#bx-loc-spawn")?.addEventListener("click", () => {
        closeModal();
        void loadNeighborhood(pickedLat, pickedLon, pickedName, true);
      });
      modalEl.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach((b) =>
        b.addEventListener("click", () => {
          const p = PLACE_PRESETS[Number(b.dataset.preset)];
          closeModal();
          void loadNeighborhood(p.lat, p.lon, p.name, true);
        }));
    } else if (kind === "avatar") {
      modalEl.innerHTML = `
        <h3><span>👕 Rider & Cape Style</span><button type="button" class="xbtn" id="bx-mclose">✕</button></h3>
        <div class="bx-sec">Flowing Cape Color</div>
        <div class="bx-swatches">
          ${CAPE_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.cape === c ? "on" : ""}" style="background:${c}" data-cape="${c}"></button>`).join("")}
        </div>
        <div class="bx-sec">Jersey / Shirt Color</div>
        <div class="bx-swatches">
          ${SHIRT_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.shirt === c ? "on" : ""}" style="background:${c}" data-shirt="${c}"></button>`).join("")}
        </div>
        <div class="bx-sec">Pants Color</div>
        <div class="bx-swatches">
          ${PANTS_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.pants === c ? "on" : ""}" style="background:${c}" data-pants="${c}"></button>`).join("")}
        </div>
        <div class="bx-sec">Walk Hat</div>
        <div class="bx-swatches">
          ${HATS.map((h) => `<button type="button" class="bx-btn ${save.avatar.hat === h.id ? "gold" : "sec"}" data-hat="${h.id}" style="padding:7px 11px">${h.label}</button>`).join("")}
        </div>
        <div class="bx-sec">Skin Tone</div>
        <div class="bx-swatches">
          ${SKIN_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.skin === c ? "on" : ""}" style="background:${c}" data-skin="${c}"></button>`).join("")}
        </div>
      `;
      modalEl.querySelector("#bx-mclose")?.addEventListener("click", closeModal);
      modalEl.querySelectorAll<HTMLButtonElement>("[data-cape]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.cape = b.dataset.cape!; syncAvatarColors(); writeSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-shirt]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.shirt = b.dataset.shirt!; syncAvatarColors(); writeSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-pants]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.pants = b.dataset.pants!; syncAvatarColors(); writeSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-hat]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.hat = b.dataset.hat as HatKind; syncAvatarColors(); writeSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-skin]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.skin = b.dataset.skin!; syncAvatarColors(); writeSave(save); openModal("avatar"); }));
    } else {
      modalEl.innerHTML = `
        <h3><span>👥 2-Player Neighborhood Ride</span><button type="button" class="xbtn" id="bx-mclose">✕</button></h3>
        <div class="bx-sec">Your Name</div>
        <div style="display:flex;gap:8px;margin-bottom:10px">
          <input id="bx-pname" value="${save.name.replace(/"/g, "&quot;")}" maxlength="16" />
          <button type="button" class="bx-btn sec" id="bx-psave">Save</button>
        </div>
        <div style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.08);font-size:13px;margin-bottom:10px">
          <b>Status:</b> ${coop.statusText}
          ${coop.roomCode ? `<div style="margin-top:4px;color:#facc15">Room Code: <b>${coop.roomCode}</b></div>` : ""}
        </div>
        <div class="bx-grid2" style="margin-bottom:10px">
          <button type="button" class="bx-btn green" id="bx-cnew">🚀 Create Room</button>
          ${coop.roomCode ? `<button type="button" class="bx-btn gold" id="bx-ccopy">📋 Copy Invite Link</button>` : `<button type="button" class="bx-btn sec" id="bx-cchat">👋 Send Salam!</button>`}
        </div>
        <div style="display:flex;gap:8px">
          <input id="bx-cjoin" placeholder="Code e.g. TEHRAN-4821" value="${coop.roomCode}" />
          <button type="button" class="bx-btn" id="bx-cgo">🔗 Join</button>
        </div>
        ${coop.status !== "idle" ? `<button type="button" class="bx-btn red" id="bx-cleave" style="width:100%;margin-top:10px">Disconnect</button>` : ""}
      `;
      modalEl.querySelector("#bx-mclose")?.addEventListener("click", closeModal);
      modalEl.querySelector("#bx-psave")?.addEventListener("click", () => {
        save.name = ((modalEl.querySelector("#bx-pname") as HTMLInputElement).value.trim().slice(0, 16)) || "TehranRider";
        writeSave(save); toast(`✨ Name set to ${save.name}`);
      });
      modalEl.querySelector("#bx-cnew")?.addEventListener("click", () => { void coop.createRoom(); });
      modalEl.querySelector("#bx-ccopy")?.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(coop.inviteUrl); toast("📋 Invite link copied — send to your friend!"); }
        catch { toast(`Share code: ${coop.roomCode}`); }
      });
      modalEl.querySelector("#bx-cchat")?.addEventListener("click", () => { coop.sendChat("👋 Salam!"); toast("Sent 👋 Salam!"); });
      modalEl.querySelector("#bx-cgo")?.addEventListener("click", () => {
        void coop.joinRoom((modalEl.querySelector("#bx-cjoin") as HTMLInputElement).value);
      });
      modalEl.querySelector("#bx-cleave")?.addEventListener("click", () => coop.disconnect());
    }
  };

  coop.onChange(() => { if (openModalKind === "coop") openModal("coop"); });
  document.getElementById("bx-loc-btn")?.addEventListener("click", () => openModal("location"));
  radarWrap.addEventListener("click", () => openModal("location"));
  document.getElementById("bx-avatar-btn")?.addEventListener("click", () => openModal("avatar"));
  document.getElementById("bx-coop-btn")?.addEventListener("click", () => openModal("coop"));

  // Start loading the real neighborhood right away!
  void loadNeighborhood(curLat, curLon, curPlace, false);

  // --- Mobile Touch Controls ---
  const touchEl = document.createElement("div");
  touchEl.id = "bx-touch";
  touchEl.hidden = !("ontouchstart" in window || navigator.maxTouchPoints > 0);
  touchEl.innerHTML = `
    <div id="bx-stick-zone"><div id="bx-stick-knob"></div></div>
    <div id="bx-touch-right">
      <button type="button" class="bx-tbtn boost" id="bx-tboost">BOOST</button>
      <button type="button" class="bx-tbtn" id="bx-tjump">HOP</button>
    </div>
  `;
  document.body.appendChild(touchEl);

  let joyX = 0, joyY = 0, touchBoost = false;
  const stickZone = document.getElementById("bx-stick-zone")!;
  const stickKnob = document.getElementById("bx-stick-knob")!;
  let stickId: number | null = null;
  const updateStick = (cx: number, cy: number) => {
    const r = stickZone.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const maxR = 40, d = Math.hypot(dx, dy), cl = Math.min(d, maxR), ang = Math.atan2(dy, dx);
    joyX = d > 4 ? (Math.cos(ang) * cl) / maxR : 0;
    joyY = d > 4 ? (Math.sin(ang) * cl) / maxR : 0;
    stickKnob.style.transform = `translate(${joyX * maxR}px, ${joyY * maxR}px)`;
  };
  stickZone.addEventListener("pointerdown", (e) => { stickId = e.pointerId; stickZone.setPointerCapture(e.pointerId); updateStick(e.clientX, e.clientY); });
  stickZone.addEventListener("pointermove", (e) => { if (e.pointerId === stickId) updateStick(e.clientX, e.clientY); });
  const resetStick = () => { stickId = null; joyX = 0; joyY = 0; stickKnob.style.transform = "translate(0,0)"; };
  stickZone.addEventListener("pointerup", resetStick);
  stickZone.addEventListener("pointercancel", resetStick);

  document.getElementById("bx-tjump")?.addEventListener("pointerdown", (e) => { e.preventDefault(); jumpBuffer = 0.16; });
  const tBoost = document.getElementById("bx-tboost")!;
  tBoost.addEventListener("pointerdown", (e) => { e.preventDefault(); touchBoost = true; });
  tBoost.addEventListener("pointerup", () => { touchBoost = false; });
  tBoost.addEventListener("pointercancel", () => { touchBoost = false; });

  // --- Keyboard & Mouse Orbit Input ---
  const keys = new Set<string>();
  window.addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
    const k = e.key.toLowerCase();
    if (k === "1") { setMode(1); return; }
    if (k === "2") { setMode(2); return; }
    if (k === "3") { setMode(3); return; }
    if (k === "r") { goRooftops(!onRooftops); return; }
    if (k === "t") {
      const order: TimeOfDay[] = ["day", "sunset", "night"];
      applyTimeOfDay(order[(order.indexOf(save.timeOfDay) + 1) % order.length]);
      return;
    }
    if (k === "escape" && !modalBg.hidden) { closeModal(); return; }
    if (k === " ") { e.preventDefault(); jumpBuffer = 0.16; }
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

  let dragging = false, lastMX = 0, lastMY = 0;
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
    camYaw -= dx * 0.0065;
    camPitch = Math.max(0.1, Math.min(1.1, camPitch + dy * 0.0055));
    manualOrbitTimer = 2.4;
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("wheel", (e) => {
    camDist = Math.max(5.5, Math.min(28, camDist + e.deltaY * 0.01));
  }, { passive: true });
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    resizeFx();
  });

  // Anime Radial Speed-Lines Overlay when Sprinting Fast!
  const drawSpeedLines = (intensity: number, now: number) => {
    const w = fxCanvas.width, h = fxCanvas.height;
    fxCtx.clearRect(0, 0, w, h);
    if (intensity <= 0.05) return;
    const cx = w * 0.5, cy = h * 0.5, maxR = Math.hypot(cx, cy);
    const count = Math.floor(16 + intensity * 36);
    const flicker = Math.floor(now / 45);
    fxCtx.strokeStyle = save.timeOfDay === "sunset"
      ? `rgba(255, 243, 214, ${Math.min(0.6, intensity * 0.5)})`
      : `rgba(255, 255, 255, ${Math.min(0.52, intensity * 0.44)})`;
    fxCtx.lineWidth = 2.1;
    fxCtx.beginPath();
    for (let i = 0; i < count; i++) {
      const seed = (i * 19.7 + flicker * 7.13) % (Math.PI * 2);
      const inner = maxR * (0.54 + ((i * 31 + flicker) % 19) * 0.014 - intensity * 0.14);
      fxCtx.moveTo(cx + Math.cos(seed) * inner, cy + Math.sin(seed) * inner);
      fxCtx.lineTo(cx + Math.cos(seed) * (maxR + 20), cy + Math.sin(seed) * (maxR + 20));
    }
    fxCtx.stroke();
  };

  // --- Main 60 FPS Simulation & Render Loop ---
  let lastT = performance.now();
  let t = 0;
  let radarTick = 2;

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    t += dt;
    grassUniforms.uTime.value = t;
    if (jumpBuffer > 0) jumpBuffer -= dt;
    if (manualOrbitTimer > 0) manualOrbitTimer -= dt;

    // 1. Animate Real Neighborhood Ambient Life (Clouds, Mellat Lake Boats, Flocking Birds, Live AI Traffic!)
    for (const c of clouds) {
      c.position.x += dt * 1.3;
      if (c.position.x > 250) c.position.x = -250;
    }
    for (const b of boats) {
      const { cx, cz, phase } = b.userData as { cx: number; cz: number; phase: number };
      b.position.x = cx + Math.cos(t * 0.4 + phase) * 8;
      b.position.z = cz + Math.sin(t * 0.35 + phase) * 6;
      b.rotation.y = Math.atan2(-Math.sin(t * 0.4 + phase), Math.cos(t * 0.35 + phase));
    }
    for (const bd of birds) {
      const ang = t * 0.65 + bd.phase;
      bd.g.position.set(bd.bx + Math.cos(ang) * bd.r, bd.by + Math.sin(t * 1.1 + bd.phase) * 2.2, bd.bz + Math.sin(ang) * bd.r);
      bd.g.rotation.y = -ang;
      const flap = Math.sin(t * 9.5 + bd.phase) * 0.56;
      bd.lw.rotation.z = flap;
      bd.rw.rotation.z = -flap;
    }
    for (const car of aiCars) {
      const a = car.pts[car.seg], b = car.pts[car.seg + 1];
      if (!a || !b) continue;
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      car.t += (car.dir * car.speed * dt) / segLen;
      if (car.t >= 1) {
        if (car.seg < car.pts.length - 2) { car.seg++; car.t = 0; }
        else { car.t = 1; car.dir = -1; }
      } else if (car.t <= 0) {
        if (car.seg > 0) { car.seg--; car.t = 1; }
        else { car.t = 0; car.dir = 1; }
      }
      const p1 = car.pts[car.seg], p2 = car.pts[car.seg + 1];
      const sdx = p2[0] - p1[0], sdz = p2[1] - p1[1];
      const sl = Math.hypot(sdx, sdz) || 1;
      const dirX = (sdx / sl) * car.dir, dirZ = (sdz / sl) * car.dir;
      car.mesh.position.set(p1[0] + sdx * car.t - dirZ * 2.1, 0.05, p1[1] + sdz * car.t + dirX * 2.1);
      car.mesh.rotation.y = Math.atan2(dirX, dirZ);
    }

    // 2. Player Controls & Expressive Bike / Walk / Taxi Physics!
    const fwdIn = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - joyY;
    const steerIn = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + joyX;
    const wantBoost = keys.has("shift") || touchBoost;

    const boosting = wantBoost && boostEnergy > 0.04;
    if (boosting) {
      boostEnergy = Math.max(0, boostEnergy - dt * 0.28);
      boostActive += (1 - boostActive) * Math.min(1, dt * 8);
    } else {
      boostEnergy = Math.min(1, boostEnergy + dt * 0.16);
      boostActive += (0 - boostActive) * Math.min(1, dt * 6);
    }

    if (mode === 1) {
      // 🚴 Expressive 3D Bike (leaning into turns + flowing red cape + bunny-hop + boost!)
      lean += (steerIn - lean) * Math.min(1, dt * 9.5);
      const maxSpd = 24 + boostActive * 16;
      const accel = (fwdIn > 0.05 ? fwdIn * (28 + boostActive * 20) : fwdIn < -0.05 ? fwdIn * 30 : 0);
      bikeSpeed += accel * dt;
      bikeSpeed *= Math.exp(-dt * (Math.abs(fwdIn) > 0.08 ? 0.85 : 2.1));
      bikeSpeed = Math.max(-7, Math.min(maxSpd, bikeSpeed));

      const turnFactor = Math.abs(bikeSpeed) > 0.6 ? (bikeSpeed >= 0 ? 1 : -1) : 0.65;
      yaw -= lean * 2.15 * dt * turnFactor;
      vx = Math.sin(yaw) * bikeSpeed;
      vz = Math.cos(yaw) * bikeSpeed;

      if (jumpBuffer > 0 && coyoteTimer > 0) {
        vy = 13.5 + Math.abs(bikeSpeed) * 0.12;
        grounded = false; coyoteTimer = 0; jumpBuffer = 0;
        audio.hop();
      }
      // Smooth auto-follow camera behind bike unless user is orbiting manually!
      if (manualOrbitTimer <= 0 && Math.abs(bikeSpeed) > 1.2) {
        const goalCamYaw = yaw + Math.PI;
        let diff = goalCamYaw - camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        camYaw += diff * Math.min(1, dt * 4.2);
      }
    } else if (mode === 3) {
      // 🚕 Yellow Tehran Peykan Taxi!
      lean += (steerIn - lean) * Math.min(1, dt * 8);
      const maxSpd = 32 + boostActive * 14;
      bikeSpeed += fwdIn * (38 + boostActive * 18) * dt;
      bikeSpeed *= Math.exp(-dt * (Math.abs(fwdIn) > 0.1 ? 0.95 : 2.8));
      bikeSpeed = Math.max(-12, Math.min(maxSpd, bikeSpeed));
      if (Math.abs(bikeSpeed) > 0.4) yaw -= steerIn * 2.3 * dt * (bikeSpeed >= 0 ? 1 : -1);
      vx = Math.sin(yaw) * bikeSpeed;
      vz = Math.cos(yaw) * bikeSpeed;
      if (jumpBuffer > 0 && grounded) { vy = 10.2; grounded = false; jumpBuffer = 0; audio.hop(); }
      if (manualOrbitTimer <= 0 && Math.abs(bikeSpeed) > 1.5) {
        const goalCamYaw = yaw + Math.PI;
        let diff = goalCamYaw - camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        camYaw += diff * Math.min(1, dt * 4.5);
      }
    } else {
      // 🏃 Walk (Roblox Camera-Relative Movement!)
      lean *= Math.exp(-dt * 10);
      const sinC = Math.sin(camYaw), cosC = Math.cos(camYaw);
      const moveX = -sinC * fwdIn + cosC * steerIn;
      const moveZ = -cosC * fwdIn - sinC * steerIn;
      const mag = Math.hypot(moveX, moveZ);
      const runSpd = 12.5 + boostActive * 6.5;
      if (mag > 0.08) {
        const nx = moveX / Math.max(1, mag), nz = moveZ / Math.max(1, mag);
        vx = nx * runSpd; vz = nz * runSpd;
        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, dt * 15);
      } else {
        vx *= Math.exp(-dt * 14);
        vz *= Math.exp(-dt * 14);
      }
      bikeSpeed = Math.hypot(vx, vz);
      if (jumpBuffer > 0 && coyoteTimer > 0) {
        vy = 14.8; grounded = false; coyoteTimer = 0; jumpBuffer = 0;
        audio.hop();
      }
    }

    // Gravity & position update
    vy -= 34 * dt;
    const prevY = py;
    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;

    // Soft neighborhood radius boundary
    const distOrigin = Math.hypot(px, pz);
    if (distOrigin > 260) { px *= 260 / distOrigin; pz *= 260 / distOrigin; }

    // 3. Real Ground, Real Rooftop Sky-Bridges & Real Building Collisions!
    let floorY = 0;
    let onBridge = false;

    // Check Real Rooftop Sky-Bridges (smoothly interpolated deck height!)
    for (const br of skyBridges) {
      const bdx = br.x2 - br.x1, bdz = br.z2 - br.z1;
      const lenSq = bdx * bdx + bdz * bdz || 1;
      const u = ((px - br.x1) * bdx + (pz - br.z1) * bdz) / lenSq;
      if (u >= -0.05 && u <= 1.05) {
        const cu = Math.max(0, Math.min(1, u));
        const cx = br.x1 + bdx * cu, cz = br.z1 + bdz * cu;
        if (Math.hypot(px - cx, pz - cz) <= br.halfW + 0.5) {
          const deckY = br.y1 + (br.y2 - br.y1) * cu;
          if (prevY >= deckY - 1.5 && py <= deckY + 1.4 && vy <= 5) {
            if (deckY >= floorY) { floorY = deckY; onBridge = true; }
          }
        }
      }
    }

    // Check Real Neighborhood Buildings (drive/walk cleanly ON rooftops OR collide with walls at street level!)
    for (const b of colliders) {
      if (px > b.minX - 0.65 && px < b.maxX + 0.65 && pz > b.minZ - 0.65 && pz < b.maxZ + 0.65) {
        if (prevY >= b.topY - 1.3 && py <= b.topY + 1.1 && vy <= 5) {
          floorY = Math.max(floorY, b.topY);
        } else if (!onBridge && py < b.topY - 1.0) {
          const dl = Math.abs(px - (b.minX - 0.65)), dr = Math.abs(px - (b.maxX + 0.65));
          const dtz = Math.abs(pz - (b.minZ - 0.65)), dbz = Math.abs(pz - (b.maxZ + 0.65));
          const m = Math.min(dl, dr, dtz, dbz);
          if (m === dl) px = b.minX - 0.7;
          else if (m === dr) px = b.maxX + 0.7;
          else if (m === dtz) pz = b.minZ - 0.7;
          else pz = b.maxZ + 0.7;
          bikeSpeed *= 0.45;
        }
      }
    }

    if (py <= floorY) {
      py = floorY;
      vy = 0;
      grounded = true;
      coyoteTimer = 0.14;
    } else {
      grounded = false;
      coyoteTimer = Math.max(0, coyoteTimer - dt);
    }

    // Track Rooftop button label cleanly if player jumps down to street!
    const nowHigh = py > 8;
    if (nowHigh !== onRooftops) {
      onRooftops = nowHigh;
      const rb = document.getElementById("bx-roof-btn");
      if (rb) {
        rb.textContent = onRooftops ? "🌳 Street Level" : "🏙️ Rooftops";
        rb.classList.toggle("warm", onRooftops);
      }
    }

    // 4. Animate Active Player Rig (Bike + Flowing Cape OR Walking Avatar OR Taxi!)
    playerGroup.position.set(px, py, pz);
    playerGroup.rotation.y = yaw;
    if (mode === 1) {
      bikeRig.update(dt, Math.abs(bikeSpeed), lean, lean, boostActive, !grounded);
    } else if (mode === 2) {
      const horiz = Math.hypot(vx, vz);
      const swing = grounded && horiz > 0.6 ? Math.sin(t * 13) * 0.85 : !grounded ? 0.55 : 0;
      avatarRig.leftLeg.rotation.x = swing;
      avatarRig.rightLeg.rotation.x = -swing;
      avatarRig.leftArm.rotation.x = -swing;
      avatarRig.rightArm.rotation.x = swing;
    }

    // 5. Real Neighborhood Street & Rooftop Exploration Rings
    for (const r of rings) {
      r.mesh.rotation.y += dt * 1.9;
      if (r.cooldown > 0) {
        r.cooldown -= dt;
        r.mesh.visible = r.cooldown <= 0;
      } else if (Math.hypot(px - r.x, py + 1.3 - r.y, pz - r.z) < 3.4) {
        r.cooldown = 18;
        r.mesh.visible = false;
        save.rings++;
        writeSave(save);
        ringsEl.textContent = `⭕ ${save.rings}`;
        boostEnergy = Math.min(1, boostEnergy + 0.5);
        bikeSpeed = Math.min(42, bikeSpeed + 7);
        audio.ring();
        toast(r.kind === "rooftop" ? `🌆 Rooftop Sky-Bridge Ring! (⭕ ${save.rings})` : `✨ Neighborhood Ring! (⭕ ${save.rings})`);
      }
    }

    coop.step(dt);

    // 6. Smooth Expressive Chase Camera + Dynamic FOV + Anime Speed-Lines!
    const lookX = px, lookY = py + (mode === 1 ? 1.85 : 2.2), lookZ = pz;
    const goalCamX = lookX + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const goalCamY = Math.max(1.5, lookY + Math.sin(camPitch) * camDist);
    const goalCamZ = lookZ + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    if (snapCamera) {
      camera.position.set(goalCamX, goalCamY, goalCamZ);
      snapCamera = false;
    } else {
      camera.position.lerp(new THREE.Vector3(goalCamX, goalCamY, goalCamZ), Math.min(1, dt * 10));
    }
    camera.lookAt(lookX, lookY, lookZ);
    if (mode === 1) camera.rotation.z += -lean * 0.04; // subtle anime lean bank!

    const horizSpd = Math.hypot(vx, vz);
    const targetFov = 58 + Math.min(16, Math.max(0, horizSpd - 12) * 0.55 + boostActive * 8);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    // Keep Sky Dome & Shadow Sun centered around player!
    skyDome.position.set(px, py, pz);
    if (save.timeOfDay === "sunset") {
      sun.position.set(px + 95, py + 44, pz - 75);
    } else {
      sun.position.set(px + 65, py + 110, pz + 45);
    }
    sun.target.position.set(px, py, pz);

    const speedKmh = Math.round(horizSpd * 2.5);
    spdEl.innerHTML = `${speedKmh}<span>KM/H</span>`;
    bFillEl.style.width = `${Math.round(boostEnergy * 100)}%`;
    audio.updateWind(horizSpd, boostActive);
    drawSpeedLines(mode === 1 ? Math.max(0, (horizSpd - 22) / 16) : 0, now);

    // 7. Live Neighborhood Mini-Map Radar (~20 fps)
    radarTick = (radarTick + 1) % 3;
    if (radarTick === 0) {
      const rw = radarCanvas.width, rh = radarCanvas.height;
      const cx = rw * 0.5, cy = rh * 0.5 - 4, sc = 0.42;
      const mx = (wx: number) => cx + (wx - px) * sc;
      const my = (wz: number) => cy + (wz - pz) * sc;

      radarCtx.fillStyle = "#0b1326";
      radarCtx.fillRect(0, 0, rw, rh);

      if (cityData) {
        radarCtx.fillStyle = "#15803d";
        for (const pts of cityData.parks) {
          if (pts.length < 3) continue;
          radarCtx.beginPath();
          pts.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.closePath(); radarCtx.fill();
        }
        radarCtx.fillStyle = "#06b6d4";
        for (const pts of cityData.waters) {
          if (pts.length < 3) continue;
          radarCtx.beginPath();
          pts.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.closePath(); radarCtx.fill();
        }
        radarCtx.lineCap = "round"; radarCtx.lineJoin = "round";
        for (const r of cityData.roads) {
          if (r.p.length < 2) continue;
          radarCtx.strokeStyle = r.k === "path" ? "#78716c" : "#64748b";
          radarCtx.lineWidth = Math.max(1.4, r.w * sc);
          radarCtx.beginPath();
          r.p.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.stroke();
        }
        radarCtx.fillStyle = "#94a3b8";
        for (const b of cityData.buildings) {
          if (b.p.length < 3) continue;
          radarCtx.beginPath();
          b.p.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.closePath(); radarCtx.fill();
        }
      }
      // Highlight Real Rooftop Sky-Bridges in glowing amber on the radar!
      radarCtx.strokeStyle = "#facc15";
      radarCtx.lineWidth = 2.2;
      for (const br of skyBridges) {
        radarCtx.beginPath();
        radarCtx.moveTo(mx(br.x1), my(br.z1));
        radarCtx.lineTo(mx(br.x2), my(br.z2));
        radarCtx.stroke();
      }
      // Live AI traffic dots
      radarCtx.fillStyle = "#fde047";
      for (const car of aiCars) {
        radarCtx.fillRect(mx(car.mesh.position.x) - 1.5, my(car.mesh.position.z) - 1.5, 3, 3);
      }
      // Player direction arrow
      const pAng = Math.atan2(Math.cos(yaw), Math.sin(yaw));
      radarCtx.save();
      radarCtx.translate(cx, cy);
      radarCtx.rotate(pAng);
      radarCtx.fillStyle = "#ef4444";
      radarCtx.strokeStyle = "#ffffff";
      radarCtx.lineWidth = 1.8;
      radarCtx.beginPath();
      radarCtx.moveTo(8, 0); radarCtx.lineTo(-5, -5); radarCtx.lineTo(-2.5, 0); radarCtx.lineTo(-5, 5);
      radarCtx.closePath(); radarCtx.fill(); radarCtx.stroke();
      radarCtx.restore();

      radarCtx.fillStyle = "rgba(15,23,42,0.82)";
      radarCtx.fillRect(rw - 24, 6, 18, 16);
      radarCtx.fillStyle = "#f87171";
      radarCtx.font = "900 11px ui-sans-serif, sans-serif";
      radarCtx.textAlign = "center"; radarCtx.textBaseline = "middle";
      radarCtx.fillText("N", rw - 15, 14);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  Object.assign(window as object, {
    __mellatBlox: {
      save, setMode, goRooftops, applyTimeOfDay, openModal, loadNeighborhood,
      setDrive: (opts: { fwd?: boolean; boost?: boolean; steer?: number }) => {
        if (opts.fwd) keys.add("w"); else keys.delete("w");
        if (opts.boost) keys.add("shift"); else keys.delete("shift");
        if (opts.steer && opts.steer > 0) keys.add("d"); else keys.delete("d");
        if (opts.steer && opts.steer < 0) keys.add("a"); else keys.delete("a");
      },
      warp: (x: number, y: number, z: number, nextYaw: number) => {
        px = x; py = y; pz = z; yaw = nextYaw; camYaw = nextYaw + Math.PI; snapCamera = true;
      },
    },
  });
}
