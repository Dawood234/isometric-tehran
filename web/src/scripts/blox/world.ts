/**
 * MELLAT BLOX · 3D Tehran World — True Real-Time 3D Roblox-Style Game in Mellat Park, Tehran!
 * Built with Three.js + real OpenStreetMap/Overture Mellat Park, Valiasr Street & Mellat Lake 3D geometry.
 *
 * Walk-up 3D zones (zero menu clutter!):
 *   - 🌈 Giant 3D Rainbow Sky Obby (16 platforms, moving blocks, bounce pads, spinning lava bars, checkpoints & Crown)
 *   - 🏭 Walk-On 3D Mellat Tycoon (step-on green pads -> Conveyor Belt, 3D Coin Droppers, Arcade Hall, Supercar & Sky-Tower!)
 *   - 🥚 Giant 3D Pet Egg Pedestal (walk up & press E / tap -> hatch 3D hopping blocky pets!)
 *   - ⚔️ 3D Boss Arena (giant 12m articulated 3D Blocky Mecha-Alborz with shockwaves, orbs & fireworks finale!)
 *   - 🚗 Valiasr Stunt Ramps & Floating 3D Gold Coin Rings (Yellow Peykan Taxi & unlockable Red Alborz GT Supercar!)
 *   - 👥 2-Player 3D Online Co-Op (invite a friend via room code!)
 */
import * as THREE from "three";
import {
  BLOX_PETS, BloxAudio, loadBloxSave, writeBloxSave,
  type BloxSave, type HatKind, type PetDef, type ToolSlot,
} from "./types.ts";
import {
  buildMechaBoss, buildMellatCity, buildRobloxAvatar, buildRobloxCar, buildRobloxPet,
  makeLabelSprite, makeStudTexture,
  type AiCar, type AvatarRig, type BoxCollider, type MechaRig, type MellatCityData,
} from "./models.ts";
import { BloxCoop3D } from "./coop3d.ts";
import {
  fetchNeighborhood3D, mountMiniMapPicker, PLACE_PRESETS, searchPlace,
} from "./location.ts";

interface Platform {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  baseX: number;
  baseZ: number;
  moveX?: number;
  moveZ?: number;
  moveSpeed?: number;
  phase?: number;
  bounce?: boolean;
  checkpoint?: number;
  crown?: boolean;
  lavaBar?: { mesh: THREE.Mesh; len: number; speed: number; phase: number };
}

interface Ramp {
  x: number;
  z: number;
  w: number;
  len: number;
  h: number;
  yaw: number; // direction ramp climbs toward (+Z in local)
}

interface FloatingRing {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  cooldown: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  grav: number;
}

interface Bolt3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  power: number;
}

interface EnemyOrb3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface Shockwave3D {
  mesh: THREE.Mesh;
  r: number;
  maxR: number;
  hit: boolean;
}

interface DropCoin {
  mesh: THREE.Mesh;
  progress: number;
  value: number;
}

const TYCOON_STEPS = [
  { cost: 50, label: "Cash Collector", desc: "Builds glowing Collector Pad & Neon Base" },
  { cost: 80, label: "Coin Dropper #1", desc: "Conveyor Belt + 3D Gold Coin Dropper!" },
  { cost: 120, label: "Gold Dropper #2", desc: "Twin Turbo Dropper (+35 🪙 per bar!)" },
  { cost: 180, label: "Mellat Arcade Hall", desc: "Colorful 3D Neon Arcade Walls & Roof" },
  { cost: 260, label: "Alborz GT Supercar", desc: "Unlocks Red 3D Supercar in Slot [2]!" },
  { cost: 400, label: "Mellat Sky-Tower", desc: "Giant Glowing Landmark Tower & Helipad!" },
];

const SHIRT_COLORS = ["#0ea5e9", "#ef4444", "#22c55e", "#a855f7", "#f59e0b", "#ec4899", "#111827", "#f8fafc"];
const PANTS_COLORS = ["#1e3a8a", "#0f172a", "#14532d", "#7c2d12", "#4c1d95", "#334155"];
const SKIN_COLORS = ["#fcd34d", "#fde68a", "#f5c29b", "#d99b66", "#8d5524", "#67e8f9"];
const HATS: Array<{ id: HatKind; label: string }> = [
  { id: "cap", label: "🧢 Cap" },
  { id: "crown", label: "👑 Crown" },
  { id: "headphones", label: "🎧 Beats" },
  { id: "shades", label: "🕶️ Shades" },
  { id: "none", label: "✨ None" },
];

const CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; overflow: hidden; background: #38bdf8; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; user-select: none; -webkit-user-select: none; touch-action: none; }
#blox-canvas { position: fixed; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; }
#blox-canvas:active { cursor: grabbing; }

/* Clean Roblox Top Bar */
.bx-top-left, .bx-top-right {
  position: fixed; z-index: 20; top: calc(12px + env(safe-area-inset-top, 0px));
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.bx-top-left { left: 12px; }
.bx-top-right { right: 12px; justify-content: flex-end; }
.bx-pill {
  border: 2px solid rgba(255,255,255,0.22); border-radius: 14px;
  padding: 8px 13px; background: rgba(15, 23, 42, 0.84); backdrop-filter: blur(10px);
  color: #fff; font: 800 13px/1 ui-sans-serif, system-ui, sans-serif;
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer; text-decoration: none;
  box-shadow: 0 6px 20px rgba(0,0,0,0.28); transition: transform 0.12s, background 0.12s;
}
.bx-pill:hover { transform: translateY(-1px) scale(1.03); background: rgba(30, 41, 59, 0.94); }
.bx-pill.gold { background: linear-gradient(135deg, #facc15, #f59e0b); color: #0f172a; border-color: #fef08a; cursor: default; }
.bx-pill.green { background: linear-gradient(135deg, #22c55e, #16a34a); border-color: #bbf7d0; }
.bx-pill.blue { background: linear-gradient(135deg, #0ea5e9, #6366f1); border-color: #bae6fd; }
.bx-pill.on { border-color: #38bdf8; box-shadow: 0 0 18px rgba(56,189,248,0.5); }

/* Contextual Top-Center Banner (Boss HP / Obby Progress) */
#bx-banner {
  position: fixed; z-index: 20; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); min-width: 240px; max-width: calc(100vw - 24px);
  padding: 9px 16px; border-radius: 16px; text-align: center;
  background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(10px);
  border: 2px solid rgba(250,204,21,0.75); color: #fff;
  font: 800 13.5px/1.3 ui-sans-serif, system-ui, sans-serif; box-shadow: 0 8px 28px rgba(0,0,0,0.38);
}
#bx-banner[hidden] { display: none; }
.bx-hp-bar { height: 10px; border-radius: 999px; background: rgba(255,255,255,0.16); overflow: hidden; margin-top: 6px; }
.bx-hp-fill { height: 100%; background: linear-gradient(90deg, #ef4444, #f97316, #facc15); transition: width 0.12s; }

/* Walk-up Action Prompt (Roblox ProximityPrompt style!) */
#bx-prompt {
  position: fixed; z-index: 22; left: 50%; bottom: calc(116px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%); border: 2.5px solid #facc15; border-radius: 18px;
  padding: 11px 20px; background: linear-gradient(135deg, rgba(15,23,42,0.95), rgba(30,27,75,0.95));
  color: #fff; font: 900 15px/1.2 ui-sans-serif, system-ui, sans-serif; cursor: pointer;
  box-shadow: 0 10px 32px rgba(0,0,0,0.5), 0 0 24px rgba(250,204,21,0.35);
  animation: promptBob 1.2s ease-in-out infinite;
}
#bx-prompt[hidden] { display: none; }
@keyframes promptBob { 0%,100% { transform: translate(-50%, 0); } 50% { transform: translate(-50%, -5px); } }

/* Authentic Roblox 4-Slot Bottom Hotbar */
#bx-hotbar-wrap {
  position: fixed; z-index: 20; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px;
}
.bx-hotbar { display: flex; gap: 8px; }
.bx-slot {
  width: 68px; height: 68px; border-radius: 16px; border: 2.5px solid rgba(255,255,255,0.22);
  background: rgba(15, 23, 42, 0.84); backdrop-filter: blur(10px); color: #fff;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  cursor: pointer; position: relative; transition: transform 0.12s, border-color 0.12s, background 0.12s;
  box-shadow: 0 6px 20px rgba(0,0,0,0.35);
}
.bx-slot:hover { transform: translateY(-3px); }
.bx-slot.on {
  border-color: #facc15; background: linear-gradient(180deg, rgba(14,165,233,0.42), rgba(15,23,42,0.94));
  transform: translateY(-4px) scale(1.06); box-shadow: 0 0 22px rgba(250,204,21,0.45);
}
.bx-slot .num { position: absolute; top: 5px; left: 7px; font-size: 10px; font-weight: 900; color: #94a3b8; }
.bx-slot.on .num { color: #facc15; }
.bx-slot .emo { font-size: 26px; line-height: 1; }
.bx-slot .lbl { font-size: 10.5px; font-weight: 800; color: #e2e8f0; }
.bx-hint {
  font: 700 11px/1 ui-sans-serif, system-ui, sans-serif; color: rgba(255,255,255,0.92);
  background: rgba(15,23,42,0.68); padding: 4px 12px; border-radius: 999px;
  text-shadow: 0 1px 2px rgba(0,0,0,0.6);
}

/* Floating Toast Stack */
#bx-toasts {
  position: fixed; z-index: 30; left: 50%; top: calc(74px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; flex-direction: column; gap: 6px; pointer-events: none;
}
.bx-toast {
  padding: 9px 16px; border-radius: 14px; background: rgba(15,23,42,0.94);
  border: 2px solid #facc15; color: #fff; font: 800 13.5px ui-sans-serif, system-ui, sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.45); text-align: center;
  animation: bxPop 0.22s ease-out;
}
@keyframes bxPop { from { opacity: 0; transform: translateY(-10px) scale(0.92); } to { opacity: 1; transform: translateY(0) scale(1); } }

/* Clean Popover Drawer (Avatar / Warp / Friend) */
#bx-modal-bg {
  position: fixed; inset: 0; z-index: 35; background: rgba(2,6,23,0.58); backdrop-filter: blur(5px);
  display: grid; place-items: center; padding: 14px;
}
#bx-modal-bg[hidden] { display: none; }
#bx-modal {
  width: min(440px, calc(100vw - 24px)); max-height: calc(100vh - 36px); overflow-y: auto;
  border-radius: 22px; background: linear-gradient(180deg, #0f172a, #1e293b);
  border: 2px solid rgba(56,189,248,0.65); color: #fff; padding: 18px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.65);
}
#bx-modal h3 { margin: 0 0 12px; font-size: 18px; display: flex; justify-content: space-between; align-items: center; }
#bx-modal .xbtn { border: 0; width: 32px; height: 32px; border-radius: 50%; background: rgba(255,255,255,0.14); color: #fff; font-weight: 900; cursor: pointer; }
.bx-sec { font-size: 11.5px; font-weight: 800; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.04em; margin: 12px 0 6px; }
.bx-swatches { display: flex; gap: 8px; flex-wrap: wrap; }
.bx-swatch { width: 32px; height: 32px; border-radius: 10px; border: 2.5px solid rgba(255,255,255,0.25); cursor: pointer; }
.bx-swatch.on { border-color: #facc15; transform: scale(1.12); box-shadow: 0 0 12px rgba(250,204,21,0.7); }
.bx-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.bx-btn {
  border: 0; border-radius: 12px; padding: 10px 12px; cursor: pointer; font: 800 13px ui-sans-serif, system-ui, sans-serif;
  background: linear-gradient(135deg, #0ea5e9, #6366f1); color: #fff; text-align: center;
}
.bx-btn.green { background: linear-gradient(135deg, #22c55e, #16a34a); }
.bx-btn.gold { background: linear-gradient(135deg, #facc15, #f59e0b); color: #0f172a; }
.bx-btn.pink { background: linear-gradient(135deg, #ec4899, #8b5cf6); }
.bx-btn.red { background: linear-gradient(135deg, #ef4444, #dc2626); }
.bx-btn.sec { background: rgba(255,255,255,0.14); }
#bx-modal input {
  width: 100%; padding: 10px 12px; border-radius: 11px; border: 1.5px solid rgba(255,255,255,0.22);
  background: rgba(15,23,42,0.8); color: #fff; font: 700 13.5px ui-sans-serif, sans-serif;
}

/* Mobile Touch Controls (Roblox Thumbstick + Giant JUMP!) */
#bx-touch {
  position: fixed; inset: 0; z-index: 19; pointer-events: none;
}
#bx-touch[hidden] { display: none; }
#bx-stick-zone {
  position: fixed; left: 22px; bottom: calc(96px + env(safe-area-inset-bottom, 0px));
  width: 116px; height: 116px; border-radius: 50%; pointer-events: auto;
  background: rgba(15,23,42,0.42); border: 2.5px solid rgba(255,255,255,0.35);
}
#bx-stick-knob {
  position: absolute; left: 50%; top: 50%; width: 48px; height: 48px; margin: -24px 0 0 -24px;
  border-radius: 50%; background: rgba(255,255,255,0.88); box-shadow: 0 4px 12px rgba(0,0,0,0.4);
}
#bx-touch-right {
  position: fixed; right: 20px; bottom: calc(96px + env(safe-area-inset-bottom, 0px));
  display: flex; flex-direction: column; gap: 10px; pointer-events: auto; align-items: flex-end;
}
.bx-jump-btn {
  width: 78px; height: 78px; border-radius: 50%; border: 3px solid rgba(255,255,255,0.65);
  background: rgba(34, 197, 94, 0.86); color: #fff; font: 900 15px ui-sans-serif, sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4); cursor: pointer;
}
.bx-act-btn {
  width: 60px; height: 60px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.55);
  background: rgba(14, 165, 233, 0.88); color: #fff; font: 900 20px ui-sans-serif, sans-serif;
  box-shadow: 0 6px 20px rgba(0,0,0,0.4); cursor: pointer;
}
#bx-radar {
  position: fixed; z-index: 20; left: 14px; bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  width: 138px; height: 138px; border-radius: 18px;
  border: 2.5px solid rgba(255,255,255,0.3); background: rgba(15,23,42,0.88);
  box-shadow: 0 8px 24px rgba(0,0,0,0.42); overflow: hidden; cursor: pointer;
}
#bx-radar canvas { width: 100%; height: 100%; display: block; }
#bx-radar .rlbl {
  position: absolute; left: 0; right: 0; bottom: 0; padding: 3px 6px; text-align: center;
  background: rgba(15,23,42,0.82); color: #f8fafc; font: 800 10px/1.2 ui-sans-serif, sans-serif;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
@media (max-width: 640px) {
  .bx-slot { width: 58px; height: 58px; }
  .bx-slot .emo { font-size: 22px; }
  .bx-hint { display: none; }
  #bx-radar { width: 96px; height: 96px; top: calc(58px + env(safe-area-inset-top, 0px)); bottom: auto; left: 12px; }
}
`;

export function mountMellatBloxWorld(basePath: string) {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const save: BloxSave = loadBloxSave();
  const audio = new BloxAudio();

  // --- Three.js Renderer, Scene & Crisp Daylight Atmosphere ---
  const canvas = document.createElement("canvas");
  canvas.id = "blox-canvas";
  document.body.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x60a5fa);
  scene.fog = new THREE.FogExp2(0x93c5fd, 0.0011);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 1400);

  // Lighting (Day / Night switchable!)
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x4ade80, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sun.position.set(75, 120, 55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 360;
  const sd = 110;
  sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
  scene.add(sun);

  let isNight = false;
  const applyDayNight = () => {
    if (isNight) {
      scene.background = new THREE.Color(0x0b1120);
      scene.fog = new THREE.FogExp2(0x0f172a, 0.0014);
      hemi.intensity = 0.45;
      sun.intensity = 0.48;
      sun.color.setHex(0x93c5fd);
    } else {
      scene.background = new THREE.Color(0x60a5fa);
      scene.fog = new THREE.FogExp2(0x93c5fd, 0.0011);
      hemi.intensity = 0.95;
      sun.intensity = 1.35;
      sun.color.setHex(0xfffbeb);
    }
  };

  // Fluffy Roblox-style floating sky clouds!
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 9), cloudMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 7), cloudMat); b2.position.set(4, 2.5, 0);
    const b3 = new THREE.Mesh(new THREE.BoxGeometry(8, 3.5, 6), cloudMat); b3.position.set(-5, 2, 1);
    cg.add(b1, b2, b3);
    cg.position.set((Math.random() - 0.5) * 460, 68 + Math.random() * 24, (Math.random() - 0.5) * 460);
    scene.add(cg);
    clouds.push(cg);
  }

  // --- Dynamic Real-World Neighborhood Loader (Mellat Park OR ANYWHERE ON EARTH!) ---
  let cityGroup: THREE.Group | null = null;
  let cityData: MellatCityData | null = null;
  let colliders: BoxCollider[] = [];
  let boats: THREE.Group[] = [];
  let aiCars: AiCar[] = [];
  let curLat = 35.77883, curLon = 51.41288, curPlace = "Mellat Park & Valiasr";

  const urlParams = new URLSearchParams(location.search);
  const pLat = Number(urlParams.get("lat")), pLon = Number(urlParams.get("lon"));
  if (Number.isFinite(pLat) && Number.isFinite(pLon) && Math.abs(pLat) <= 85 && Math.abs(pLon) <= 180 && (pLat !== 0 || pLon !== 0)) {
    curLat = pLat; curLon = pLon;
    curPlace = urlParams.get("place") || `${pLat.toFixed(3)}, ${pLon.toFixed(3)}`;
  }

  const KEEP_CLEAR: Array<[number, number, number]> = [
    [0, 12, 22],      // Spawn Pad + Camera Sightline
    [0, -12, 11],     // Obby Start
    [30, -4, 17],     // Walk-On Tycoon Plot
    [-19, -2, 11],    // Giant Pet Egg Stand
    [-42, -32, 23],   // Boss Arena
  ];

  const loadNeighborhood = async (lat: number, lon: number, placeName: string, pushUrl = true) => {
    const locBtn = document.getElementById("bx-loc-btn");
    if (locBtn) locBtn.textContent = `⏳ Loading ${placeName.slice(0, 18)}...`;
    try {
      const data = await fetchNeighborhood3D(lat, lon, placeName, basePath);
      if (cityGroup) scene.remove(cityGroup);
      const built = buildMellatCity(scene, data, KEEP_CLEAR);
      cityGroup = built.group;
      cityData = data;
      colliders = built.colliders;
      boats = built.boats;
      aiCars = built.aiCars;
      curLat = lat; curLon = lon; curPlace = data.name || placeName;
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
      // Re-spawn cleanly on Spawn Pad in the new neighborhood!
      px = 0; py = 0.5; pz = 8; vx = 0; vy = 0; vz = 0; carSpeed = 0; yaw = Math.PI;
      toast(`🌍 Now Playing in ${curPlace}! (${data.buildings.length} real 3D buildings)`);
    } catch (err) {
      console.error("NEIGHBORHOOD_LOAD_ERR:", err);
      const btnNow = document.getElementById("bx-loc-btn");
      if (btnNow) btnNow.textContent = `📍 ${curPlace} ▾`;
      toast("⚠️ Could not fetch OSM data right now — try again or pick another spot!");
    }
  };

  // Glowing Spawn Pad right at (0, 0, 8)
  const spawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.32, 6),
    new THREE.MeshStandardMaterial({ map: makeStudTexture("#38bdf8", 3, 3), emissive: 0x0284c7, emissiveIntensity: 0.35 }),
  );
  spawnPad.position.set(0, 0.16, 8);
  spawnPad.receiveShadow = true;
  scene.add(spawnPad);

  // --- 1. GIANT 3D RAINBOW SKY OBBY (16 Floating Platforms!) ---
  const platforms: Platform[] = [];
  const obbyColors = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7", "#ec4899"];
  const obbySpecs: Array<{
    x: number; y: number; z: number; w: number; d: number;
    moveX?: number; moveZ?: number; moveSpeed?: number; bounce?: boolean; checkpoint?: number; lava?: boolean; crown?: boolean;
  }> = [
    { x: 0, y: 1.5, z: -12, w: 6.5, d: 6.5, checkpoint: 1 },
    { x: 0, y: 3.4, z: -21, w: 5.2, d: 5.2 },
    { x: 4, y: 5.4, z: -30, w: 5.0, d: 5.0 },
    { x: 0, y: 7.4, z: -39, w: 5.5, d: 5.5, moveX: 6.5, moveSpeed: 1.5 },
    { x: -6, y: 9.4, z: -48, w: 6.8, d: 6.8, checkpoint: 2 },
    { x: -13, y: 11.4, z: -55, w: 5.4, d: 5.4, lava: true },
    { x: -18, y: 13.4, z: -64, w: 5.2, d: 5.2, bounce: true },
    { x: -14, y: 20.5, z: -74, w: 6.6, d: 6.6, checkpoint: 3 },
    { x: -4, y: 22.4, z: -78, w: 5.0, d: 5.0, moveZ: 5.5, moveSpeed: 1.7 },
    { x: 7, y: 24.4, z: -76, w: 5.6, d: 5.6, lava: true },
    { x: 16, y: 26.4, z: -69, w: 5.0, d: 5.0 },
    { x: 21, y: 28.4, z: -59, w: 5.5, d: 5.5, bounce: true },
    { x: 18, y: 35.8, z: -47, w: 6.8, d: 6.8, checkpoint: 4 },
    { x: 10, y: 37.8, z: -39, w: 5.2, d: 5.2, moveX: 6.0, moveSpeed: 1.9 },
    { x: 2, y: 39.8, z: -33, w: 5.8, d: 5.8, lava: true },
    { x: 0, y: 42.0, z: -23, w: 9.5, d: 9.5, crown: true },
  ];

  let crownMesh: THREE.Group | null = null;
  obbySpecs.forEach((s, i) => {
    const col = s.crown ? "#facc15" : s.bounce ? "#fde047" : s.checkpoint ? "#22c55e" : obbyColors[i % obbyColors.length];
    const h = 1.2;
    const mat = new THREE.MeshStandardMaterial({
      map: makeStudTexture(col, Math.max(2, Math.round(s.w / 2)), Math.max(2, Math.round(s.d / 2))),
      roughness: 0.35,
      emissive: s.bounce ? 0xca8a04 : s.crown ? 0xa16207 : 0x000000,
      emissiveIntensity: s.bounce || s.crown ? 0.35 : 0,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w, h, s.d), mat);
    mesh.position.set(s.x, s.y - h * 0.5, s.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const plat: Platform = {
      mesh, x: s.x, y: s.y, z: s.z, w: s.w, h, d: s.d,
      baseX: s.x, baseZ: s.z, moveX: s.moveX, moveZ: s.moveZ, moveSpeed: s.moveSpeed, phase: i * 1.1,
      bounce: s.bounce, checkpoint: s.checkpoint, crown: s.crown,
    };

    if (s.lava) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(s.w * 1.25, 0.55, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.5 }),
      );
      bar.position.set(s.x, s.y + 0.55, s.z);
      scene.add(bar);
      plat.lavaBar = { mesh: bar, len: s.w * 0.62, speed: 1.7 + (i % 3) * 0.35, phase: i };
    }
    if (s.crown) {
      crownMesh = new THREE.Group();
      const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.2, emissive: 0xca8a04, emissiveIntensity: 0.6 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.3, 1.0, 8), gold);
      crownMesh.add(base);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 4), gold);
        sp.position.set(Math.cos(a) * 1.2, 1.0, Math.sin(a) * 1.2);
        crownMesh.add(sp);
      }
      crownMesh.position.set(s.x, s.y + 2.4, s.z);
      scene.add(crownMesh);
      const winLbl = makeLabelSprite("👑 OBBY SUMMIT · +250 🪙", "rgba(113,63,18,0.92)", "#facc15", 8.5);
      winLbl.position.set(s.x, s.y + 5.8, s.z);
      scene.add(winLbl);
    }
    platforms.push(plat);
  });

  const obbyArch = makeLabelSprite("🌈 RAINBOW SKY OBBY · Jump Up!", "rgba(88,28,135,0.9)", "#ec4899", 9);
  obbyArch.position.set(0, 6.4, -12);
  scene.add(obbyArch);

  // --- 2. WALK-ON 3D MELLAT TYCOON PLOT (right beside Spawn Plaza!) ---
  const TY_X = 30, TY_Z = -4;
  const tycoonGroup = new THREE.Group();
  tycoonGroup.position.set(TY_X, 0, TY_Z);
  scene.add(tycoonGroup);

  const tyBase = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.3, 24),
    new THREE.MeshStandardMaterial({ map: makeStudTexture("#1e293b", 10, 10), roughness: 0.7 }),
  );
  tyBase.position.y = 0.15; tyBase.receiveShadow = true;
  tycoonGroup.add(tyBase);

  const tySign = makeLabelSprite("🏭 MY MELLAT TYCOON · Step on Green Pad!", "rgba(6,78,59,0.92)", "#4ade80", 9.5);
  tySign.position.set(TY_X, 7.2, TY_Z - 11);
  scene.add(tySign);

  // Glowing Green Step-On Buy Pad (moves to right front of Tycoon)
  const buyPadMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.45, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.9 }),
  );
  buyPadMesh.position.set(TY_X - 7, 0.38, TY_Z + 8);
  scene.add(buyPadMesh);
  let buyPadLabel = makeLabelSprite("", "rgba(20,83,45,0.95)", "#4ade80", 6.5);
  buyPadLabel.position.set(TY_X - 7, 3.0, TY_Z + 8);
  scene.add(buyPadLabel);

  // Glowing Cash Collector Pad
  const collectorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.5, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.7 }),
  );
  collectorMesh.position.set(TY_X + 7, 0.4, TY_Z + 7);
  collectorMesh.visible = false;
  scene.add(collectorMesh);
  let collectorLabel = makeLabelSprite("💰 COLLECT: 0 🪙", "rgba(113,63,18,0.95)", "#facc15", 6.0);
  collectorLabel.position.set(TY_X + 7, 3.0, TY_Z + 7);
  collectorLabel.visible = false;
  scene.add(collectorLabel);

  const tycoonParts: THREE.Group[] = [];
  const dropCoins: DropCoin[] = [];
  let tycoonBank = 0;
  let dropperTimer = 0;
  let buyPadCooldown = 0;

  const rebuildTycoonVisuals = () => {
    for (const g of tycoonParts) tycoonGroup.remove(g);
    tycoonParts.length = 0;
    const step = save.tycoonStep;

    collectorMesh.visible = step >= 1;
    collectorLabel.visible = step >= 1;

    // Step 1: Neon Fence & Collector
    if (step >= 1) {
      const g = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 });
      for (const [px, pz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 0.9), postMat);
        p.position.set(px, 1.6, pz); p.castShadow = true;
        g.add(p);
      }
      tycoonGroup.add(g); tycoonParts.push(g);
    }
    // Step 2: Conveyor Belt + Coin Dropper #1
    if (step >= 2) {
      const g = new THREE.Group();
      const belt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
      belt.position.set(7, 0.55, -1); belt.castShadow = true;
      const dropper = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 3.2), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 }));
      dropper.position.set(7, 2.2, -8); dropper.castShadow = true;
      const spout = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 2.0), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      spout.position.set(7, 3.2, -6.2);
      g.add(belt, dropper, spout);
      tycoonGroup.add(g); tycoonParts.push(g);
    }
    // Step 3: Gold Dropper #2
    if (step >= 3) {
      const g = new THREE.Group();
      const dropper2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.6, 3.2), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.25 }));
      dropper2.position.set(3.2, 2.3, -4); dropper2.castShadow = true;
      const pipe = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0xfde047 }));
      pipe.position.set(5.2, 3.5, -4);
      g.add(dropper2, pipe);
      tycoonGroup.add(g); tycoonParts.push(g);
    }
    // Step 4: Mellat Neon Arcade Hall Walls & Roof
    if (step >= 4) {
      const g = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.35 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(23, 6.5, 0.8), wallMat); back.position.set(0, 3.4, -11.5); back.castShadow = true;
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.5, 16), wallMat); left.position.set(-11.5, 3.4, -3.5); left.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.8, 16), new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.45 }));
      roof.position.set(0, 7.0, -3.5); roof.castShadow = true;
      g.add(back, left, roof);
      tycoonGroup.add(g); tycoonParts.push(g);
    }
    // Step 5: Supercar Showcase Pedestal
    if (step >= 5) {
      const g = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.7, 16), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 }));
      ped.position.set(-4.5, 0.5, -2.5);
      const mini = buildRobloxCar(true);
      mini.position.set(-4.5, 0.9, -2.5);
      mini.rotation.y = 0.6;
      g.add(ped, mini);
      tycoonGroup.add(g); tycoonParts.push(g);
    }
    // Step 6: Towering Mellat Neon Sky-Tower!
    if (step >= 6) {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.5, 22, 6.5), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0e7490, emissiveIntensity: 0.5 }));
      shaft.position.set(-5, 18, -6); shaft.castShadow = true;
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(2.5), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 1.2 }));
      beacon.position.set(-5, 31.5, -6);
      g.add(shaft, beacon);
      tycoonGroup.add(g); tycoonParts.push(g);
    }

    // Update step-on green button visibility & label
    const next = TYCOON_STEPS[step];
    buyPadMesh.visible = Boolean(next);
    buyPadLabel.visible = Boolean(next);
    if (next) {
      scene.remove(buyPadLabel);
      buyPadLabel = makeLabelSprite(`🟩 ${next.label} · 🪙 ${next.cost}`, "rgba(20,83,45,0.95)", "#4ade80", 6.8);
      buyPadLabel.position.set(TY_X - 7, 3.2, TY_Z + 8);
      scene.add(buyPadLabel);
    }
  };
  rebuildTycoonVisuals();

  // --- 3. GIANT 3D PET EGG PEDESTAL (left side of Spawn Plaza!) ---
  const EGG_X = -19, EGG_Z = -2;
  const eggGroup = new THREE.Group();
  eggGroup.position.set(EGG_X, 0, EGG_Z);
  const eggBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.0, 20), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
  eggBase.position.y = 0.5;
  const eggRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.25, 10, 28), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.2 }));
  eggRing.rotation.x = Math.PI / 2; eggRing.position.y = 1.05;
  const eggMesh = new THREE.Mesh(new THREE.SphereGeometry(2.0, 18, 16), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25, emissive: 0xf59e0b, emissiveIntensity: 0.2 }));
  eggMesh.scale.set(1, 1.32, 1);
  eggMesh.position.y = 3.8; eggMesh.castShadow = true;
  // Cute colored spots on the giant 3D Egg
  for (const [sx, sy, sz, c] of [[1.2, 0.4, 1.3, 0x38bdf8], [-1.3, -0.2, 1.2, 0xec4899], [0.2, 0.9, -1.4, 0xfacc15], [-0.8, 0.5, -1.2, 0x22c55e]] as const) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), new THREE.MeshStandardMaterial({ color: c }));
    spot.position.set(sx, sy, sz);
    eggMesh.add(spot);
  }
  eggGroup.add(eggBase, eggRing, eggMesh);
  scene.add(eggGroup);
  const eggSign = makeLabelSprite("🥚 PET EGG STAND · 🪙 100", "rgba(14,116,144,0.92)", "#22d3ee", 8.2);
  eggSign.position.set(EGG_X, 7.6, EGG_Z);
  scene.add(eggSign);
  let eggShakeTimer = 0;

  // --- 4. 3D BOSS ARENA: GIANT BLOCKY MECHA-ALBORZ (at -42, 0, -32) ---
  const BOSS_CX = -42, BOSS_CZ = -32;
  const arenaRing = new THREE.Mesh(
    new THREE.RingGeometry(21, 23, 40),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
  );
  arenaRing.rotation.x = -Math.PI / 2; arenaRing.position.set(BOSS_CX, 0.14, BOSS_CZ);
  scene.add(arenaRing);
  const bossSign = makeLabelSprite("⚔️ BOSS ARENA · Use [3] 🔫 Blaster!", "rgba(127,29,29,0.92)", "#f87171", 9.2);
  bossSign.position.set(BOSS_CX, 16.5, BOSS_CZ);
  scene.add(bossSign);

  const bossRig: MechaRig = buildMechaBoss();
  bossRig.root.position.set(BOSS_CX, 0, BOSS_CZ);
  scene.add(bossRig.root);

  let bossHp = 1000;
  const bossMaxHp = 1000;
  let bossRespawnTimer = 0;
  let bossFlash = 0;
  let bossWaveTimer = 3.2;
  let bossOrbTimer = 2.2;
  const bossOrbs: EnemyOrb3D[] = [];
  const bossWaves: Shockwave3D[] = [];

  // --- 5. VALIASR 3D STUNT RAMPS & FLOATING GOLD COIN RINGS ---
  const ramps: Ramp[] = [
    { x: 64, z: -6, w: 9, len: 16, h: 5.5, yaw: 0 },
    { x: 64, z: -48, w: 9, len: 16, h: 6.2, yaw: Math.PI },
    { x: 18, z: 38, w: 9, len: 14, h: 4.8, yaw: -Math.PI / 2 },
  ];
  const rampMat = new THREE.MeshStandardMaterial({ map: makeStudTexture("#f97316", 3, 5), roughness: 0.4 });
  for (const r of ramps) {
    // Wedge geometry in local space (climbs from z = -len/2 at y=0 to z = +len/2 at y=h)
    const shape = new THREE.Shape();
    shape.moveTo(-r.len / 2, 0);
    shape.lineTo(r.len / 2, 0);
    shape.lineTo(r.len / 2, r.h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: r.w, bevelEnabled: false });
    geo.translate(0, 0, -r.w / 2);
    geo.rotateY(-Math.PI / 2);
    const m = new THREE.Mesh(geo, rampMat);
    m.position.set(r.x, 0, r.z);
    m.rotation.y = r.yaw;
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
  }
  const rampSign = makeLabelSprite("🚗 STUNT RAMPS · Press [2] for Car!", "rgba(154,52,18,0.92)", "#fb923c", 9.0);
  rampSign.position.set(64, 9.5, -6);
  scene.add(rampSign);

  const rings: FloatingRing[] = [];
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85, metalness: 0.5, roughness: 0.2 });
  const ringCoords: Array<[number, number, number]> = [
    [64, 8.5, 9], [64, 9.2, -62], [4, 7.6, 38],
    [16, 2.2, 8], [-16, 2.2, 8], [26, 2.2, -16], [-18, 2.2, -14], [52, 2.2, 18], [52, 2.2, -28],
  ];
  for (const [rx, ry, rz] of ringCoords) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.34, 10, 22), ringMat);
    mesh.position.set(rx, ry, rz);
    scene.add(mesh);
    rings.push({ mesh, x: rx, y: ry, z: rz, cooldown: 0 });
  }

  // --- Player 3D Rig, Car, Pet & Physics State ---
  const playerGroup = new THREE.Group();
  playerGroup.position.set(0, 0.5, 8);
  scene.add(playerGroup);

  const avatarRig: AvatarRig = buildRobloxAvatar(save.avatar);
  playerGroup.add(avatarRig.root);

  let carMesh: THREE.Group = buildRobloxCar(save.supercar);
  carMesh.visible = false;
  playerGroup.add(carMesh);

  let petMesh: THREE.Group | null = null;
  const petPos = new THREE.Vector3(-2, 1, 10);
  const rebuildPlayerPet = () => {
    if (petMesh) scene.remove(petMesh);
    petMesh = null;
    const spec = save.equippedPet ? BLOX_PETS.find((p) => p.id === save.equippedPet) : null;
    if (spec) {
      petMesh = buildRobloxPet(spec);
      petPos.copy(playerGroup.position).add(new THREE.Vector3(-2, 1, 2));
      petMesh.position.copy(petPos);
      scene.add(petMesh);
    }
  };
  rebuildPlayerPet();

  const rebuildPlayerCar = () => {
    playerGroup.remove(carMesh);
    carMesh = buildRobloxCar(save.supercar);
    carMesh.visible = activeTool === 2;
    playerGroup.add(carMesh);
  };

  let activeTool: ToolSlot = 1;
  let px = 0, py = 0.4, pz = 8;
  let vx = 0, vy = 0, vz = 0;
  let yaw = Math.PI; // face North (-Z) right toward the Rainbow Sky Obby & Alborz Mountains!
  let carSpeed = 0;
  let grounded = false;
  let coyoteTimer = 0;
  let jumpBuffer = 0;
  let lastCheckpoint = new THREE.Vector3(0, 0.5, 8);
  let obbyStage = 0;
  let fireCooldown = 0;
  let hitCooldown = 0;
  let camYaw = 0; // behind player looking toward -Z
  let camPitch = 0.34;
  let camDist = 15.5;

  // --- Particles & Projectiles ---
  const particles: Particle[] = [];
  const bolts: Bolt3D[] = [];
  const partGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
  const spawnBurst = (x: number, y: number, z: number, colorHex: number, count = 16, speed = 10, grav = -22) => {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(partGeo, mat);
      m.position.set(x, y, z);
      scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.85) * speed;
      particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: (0.4 + Math.random() * 0.9) * speed,
        vz: Math.sin(a) * sp,
        life: 0.65 + Math.random() * 0.5,
        maxLife: 1.15,
        grav,
      });
    }
  };

  const launchSkyFireworks = (cx: number, cy: number, cz: number) => {
    const cols = [0xfacc15, 0x22d3ee, 0xec4899, 0x4ade80, 0xa855f7, 0xf97316];
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        spawnBurst(cx + (Math.random() - 0.5) * 24, cy + 12 + Math.random() * 14, cz + (Math.random() - 0.5) * 24, cols[i % cols.length], 26, 16, -12);
        audio.boom();
      }, i * 240);
    }
  };

  // --- UI Helpers ---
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

  const getActivePet = (): PetDef | null => (save.equippedPet ? BLOX_PETS.find((p) => p.id === save.equippedPet) ?? null : null);
  const addCoins = (raw: number, msg?: string) => {
    const mult = getActivePet()?.coinMult ?? 1;
    const gain = Math.round(raw * mult);
    save.coins += gain;
    writeBloxSave(save);
    updateTopHud();
    if (msg) toast(`${msg} (+${gain} 🪙)`);
  };

  // --- 2-Player 3D Online Co-Op ---
  const coop = new BloxCoop3D(
    scene,
    () => ({
      name: save.name, x: px, y: py, z: pz, yaw,
      speed: activeTool === 2 ? Math.abs(carSpeed) : Math.hypot(vx, vz),
      tool: activeTool, supercar: save.supercar, avatar: save.avatar, pet: save.equippedPet,
    }),
    (dmg) => damageBoss(dmg, true),
    (msg) => toast(msg),
  );

  // --- Boss Damage Logic ---
  const damageBoss = (dmg: number, fromFriend = false) => {
    if (bossRespawnTimer > 0) return;
    bossHp = Math.max(0, bossHp - dmg);
    bossFlash = 0.12;
    spawnBurst(bossRig.root.position.x, 6.5, bossRig.root.position.z, fromFriend ? 0x4ade80 : 0x22d3ee, 10, 10, -16);
    if (!fromFriend) {
      audio.hit();
      coop.sendBossHit(dmg);
    }
    if (bossHp <= 0) {
      bossRespawnTimer = 14;
      bossRig.root.visible = false;
      save.bossWins++;
      addCoins(250, "🏆 MECHA-ALBORZ DEFEATED!");
      launchSkyFireworks(bossRig.root.position.x, 8, bossRig.root.position.z);
    }
  };

  // --- Fire 3D Plasma Bolt (Tool Slot 3) ---
  const fireBlaster = () => {
    if (fireCooldown > 0) return;
    fireCooldown = 0.18;
    audio.laser();
    // Aim toward Boss if within 58m, otherwise straight forward along camera/avatar direction!
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const bx = bossRig.root.position.x, bz = bossRig.root.position.z;
    if (bossRespawnTimer <= 0 && Math.hypot(bx - px, bz - pz) < 62) {
      dir.set(bx - px, 6.5 - (py + 2.0), bz - pz).normalize();
      yaw = Math.atan2(dir.x, dir.z);
    }
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    mesh.position.set(px + dir.x * 1.4, py + 2.1, pz + dir.z * 1.4);
    scene.add(mesh);
    const power = Math.round(45 * (getActivePet()?.dmgMult ?? 1));
    bolts.push({ mesh, vx: dir.x * 78, vy: dir.y * 78, vz: dir.z * 78, life: 1.3, power });
  };

  // --- Hatch Giant 3D Pet Egg ---
  const hatchPetEgg = () => {
    if (save.coins < 100) { toast("🪙 Need 100 Coins to hatch an Egg!"); return; }
    save.coins -= 100;
    const total = BLOX_PETS.reduce((s, p) => s + p.weight, 0);
    let r = Math.random() * total;
    let rolled = BLOX_PETS[0];
    for (const p of BLOX_PETS) { r -= p.weight; if (r <= 0) { rolled = p; break; } }
    if (!save.pets.includes(rolled.id)) save.pets.push(rolled.id);
    save.equippedPet = rolled.id;
    writeBloxSave(save);
    rebuildPlayerPet();
    updateTopHud();
    eggShakeTimer = 0.7;
    audio.hatch();
    spawnBurst(EGG_X, 4.2, EGG_Z, rolled.color, 30, 14, -18);
    toast(`${rolled.emoji} ${rolled.rarity}: ${rolled.name}! (${rolled.coinMult}× 🪙)`);
  };

  // --- Warp Helper ---
  const warpTo = (x: number, y: number, z: number, faceYaw = Math.PI, msg?: string) => {
    px = x; py = y; pz = z; vx = 0; vy = 0; vz = 0; carSpeed = 0; yaw = faceYaw;
    audio.checkpoint();
    spawnBurst(x, y + 1.5, z, 0x38bdf8, 16, 8, -14);
    if (msg) toast(msg);
  };

  // --- Tool Switching (Roblox Backpack 1-4) ---
  const setTool = (slot: ToolSlot) => {
    activeTool = slot;
    carMesh.visible = slot === 2;
    avatarRig.root.visible = slot !== 2;
    avatarRig.blaster.visible = slot === 3;
    avatarRig.jetpack.visible = slot === 4;
    if (slot === 2 && py < 0.2) py = 0.2;
    updateHotbar();
  };

  // --- Ultra-Clean Roblox HUD DOM ---
  const topLeft = document.createElement("div");
  topLeft.className = "bx-top-left";
  topLeft.innerHTML = `
    <button type="button" class="bx-pill blue" id="bx-loc-btn" title="Pick ANY Neighborhood on Earth!">📍 ${curPlace} ▾</button>
    <a class="bx-pill" href="${basePath}/ride" title="Play Sky Ride 3D (Citadel Hill & Giant Wall City)">🚴 Sky Ride</a>
    <a class="bx-pill" href="${basePath}/map" title="Open Isometric Tehran 2D Map">🗺️ 2D Map</a>
    <button type="button" class="bx-pill" id="bx-daynight" title="Toggle Day / Night">☀️</button>
    <button type="button" class="bx-pill" id="bx-music" title="Toggle Arcade Music">🎵</button>
  `;
  document.body.appendChild(topLeft);

  // Live Neighborhood Mini-Map Radar (shows real streets, parks, lake, buildings & player arrow!)
  const radarWrap = document.createElement("div");
  radarWrap.id = "bx-radar";
  radarWrap.title = "Click to pick another neighborhood!";
  radarWrap.innerHTML = `<canvas width="180" height="180" id="bx-radar-c"></canvas><div class="rlbl" id="bx-radar-lbl">${curPlace}</div>`;
  document.body.appendChild(radarWrap);
  const radarCanvas = document.getElementById("bx-radar-c") as HTMLCanvasElement;
  const radarCtx = radarCanvas.getContext("2d")!;
  radarWrap.addEventListener("click", () => openModal("location"));

  const topRight = document.createElement("div");
  topRight.className = "bx-top-right";
  topRight.innerHTML = `
    <span class="bx-pill gold" id="bx-coins">🪙 ${save.coins}</span>
    <button type="button" class="bx-pill" id="bx-avatar-btn">👕 Avatar</button>
    <button type="button" class="bx-pill blue" id="bx-warp-btn">⚡ Warp</button>
    <button type="button" class="bx-pill green" id="bx-coop-btn">👥 Friend</button>
  `;
  document.body.appendChild(topRight);

  const bannerEl = document.createElement("div");
  bannerEl.id = "bx-banner";
  bannerEl.hidden = true;
  document.body.appendChild(bannerEl);

  const promptBtn = document.createElement("button");
  promptBtn.id = "bx-prompt";
  promptBtn.type = "button";
  promptBtn.hidden = true;
  document.body.appendChild(promptBtn);

  const hotbarWrap = document.createElement("div");
  hotbarWrap.id = "bx-hotbar-wrap";
  hotbarWrap.innerHTML = `
    <div class="bx-hotbar">
      <button type="button" class="bx-slot on" data-slot="1"><span class="num">1</span><span class="emo">🏃</span><span class="lbl">Walk</span></button>
      <button type="button" class="bx-slot" data-slot="2"><span class="num">2</span><span class="emo" id="bx-car-emo">${save.supercar ? "🏎️" : "🚕"}</span><span class="lbl" id="bx-car-lbl">${save.supercar ? "Supercar" : "Peykan"}</span></button>
      <button type="button" class="bx-slot" data-slot="3"><span class="num">3</span><span class="emo">🔫</span><span class="lbl">Blaster</span></button>
      <button type="button" class="bx-slot" data-slot="4"><span class="num">4</span><span class="emo">🛸</span><span class="lbl">Jetpack</span></button>
    </div>
    <div class="bx-hint">WASD Move · Space Jump/Fly · Drag Mouse Orbit · 1-4 Tools</div>
  `;
  document.body.appendChild(hotbarWrap);

  const updateTopHud = () => {
    const c = document.getElementById("bx-coins");
    if (c) c.textContent = `🪙 ${save.coins}`;
    const ce = document.getElementById("bx-car-emo");
    const cl = document.getElementById("bx-car-lbl");
    if (ce) ce.textContent = save.supercar ? "🏎️" : "🚕";
    if (cl) cl.textContent = save.supercar ? "Supercar" : "Peykan";
  };

  const updateHotbar = () => {
    hotbarWrap.querySelectorAll<HTMLButtonElement>(".bx-slot").forEach((b) => {
      b.classList.toggle("on", Number(b.dataset.slot) === activeTool);
    });
  };

  hotbarWrap.querySelectorAll<HTMLButtonElement>(".bx-slot").forEach((b) =>
    b.addEventListener("click", () => setTool(Number(b.dataset.slot) as ToolSlot)));

  document.getElementById("bx-daynight")?.addEventListener("click", (e) => {
    isNight = !isNight;
    applyDayNight();
    (e.currentTarget as HTMLButtonElement).textContent = isNight ? "🌙" : "☀️";
  });
  document.getElementById("bx-music")?.addEventListener("click", (e) => {
    const on = audio.toggleMusic();
    const b = e.currentTarget as HTMLButtonElement;
    b.textContent = on ? "🔊" : "🎵";
    b.classList.toggle("on", on);
  });

  // --- Clean Popover Modal (Location / Avatar & Pets / Quick Warp / 2P Friend) ---
  const modalBg = document.createElement("div");
  modalBg.id = "bx-modal-bg";
  modalBg.hidden = true;
  const modalEl = document.createElement("div");
  modalEl.id = "bx-modal";
  modalBg.appendChild(modalEl);
  document.body.appendChild(modalBg);
  modalBg.addEventListener("click", (e) => { if (e.target === modalBg) modalBg.hidden = true; });

  let openModalKind: "none" | "location" | "avatar" | "warp" | "coop" = "none";
  const closeModal = () => { openModalKind = "none"; modalBg.hidden = true; };

  const openModal = (kind: "location" | "avatar" | "warp" | "coop") => {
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
        <button type="button" class="bx-btn green" id="bx-loc-spawn" style="width:100%;margin-bottom:10px">🚀 Play This Neighborhood in 3D!</button>
        <div class="bx-sec">⚡ Instant Neighborhood Presets</div>
        <div class="bx-grid2">
          ${PLACE_PRESETS.map((p, i) => `<button type="button" class="bx-btn ${i === 0 ? "gold" : "sec"}" data-preset="${i}" style="font-size:12px;padding:8px">${p.emoji} ${p.name}</button>`).join("")}
        </div>
      `;
      modalEl.querySelector("#bx-mclose")?.addEventListener("click", closeModal);
      const mapHost = modalEl.querySelector("#bx-loc-map") as HTMLDivElement;
      const picker = mountMiniMapPicker(mapHost, pickedLat, pickedLon, (la, lo) => {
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
            pickedLat = h.lat; pickedLon = h.lon; pickedName = h.name;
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
        <h3><span>👕 Avatar & Pets</span><button type="button" class="xbtn" id="bx-mclose">✕</button></h3>
        <div class="bx-sec">Hat / Accessory</div>
        <div class="bx-swatches">
          ${HATS.map((h) => `<button type="button" class="bx-btn ${save.avatar.hat === h.id ? "gold" : "sec"}" data-hat="${h.id}" style="padding:7px 11px">${h.label}</button>`).join("")}
        </div>
        <div class="bx-sec">Shirt Color</div>
        <div class="bx-swatches">
          ${SHIRT_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.shirt === c ? "on" : ""}" style="background:${c}" data-shirt="${c}"></button>`).join("")}
        </div>
        <div class="bx-sec">Pants Color</div>
        <div class="bx-swatches">
          ${PANTS_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.pants === c ? "on" : ""}" style="background:${c}" data-pants="${c}"></button>`).join("")}
        </div>
        <div class="bx-sec">Skin Color</div>
        <div class="bx-swatches">
          ${SKIN_COLORS.map((c) => `<button type="button" class="bx-swatch ${save.avatar.skin === c ? "on" : ""}" style="background:${c}" data-skin="${c}"></button>`).join("")}
        </div>
        <div class="bx-sec">🐾 Your Hatched 3D Pets (${save.pets.length}/${BLOX_PETS.length})</div>
        <div class="bx-grid2">
          ${BLOX_PETS.map((p) => {
            const own = save.pets.includes(p.id);
            const eq = save.equippedPet === p.id;
            return `<button type="button" class="bx-btn ${eq ? "gold" : own ? "green" : "sec"}" data-pet="${p.id}" ${!own ? "disabled" : ""}>${own ? `${p.emoji} ${p.name}` : `🔒 ${p.rarity} Egg`}</button>`;
          }).join("")}
        </div>
      `;
      modalEl.querySelector("#bx-mclose")?.addEventListener("click", closeModal);
      modalEl.querySelectorAll<HTMLButtonElement>("[data-hat]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.hat = b.dataset.hat as HatKind; avatarRig.setColors(save.avatar); writeBloxSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-shirt]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.shirt = b.dataset.shirt!; avatarRig.setColors(save.avatar); writeBloxSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-pants]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.pants = b.dataset.pants!; avatarRig.setColors(save.avatar); writeBloxSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-skin]").forEach((b) =>
        b.addEventListener("click", () => { save.avatar.skin = b.dataset.skin!; avatarRig.setColors(save.avatar); writeBloxSave(save); openModal("avatar"); }));
      modalEl.querySelectorAll<HTMLButtonElement>("[data-pet]").forEach((b) =>
        b.addEventListener("click", () => { save.equippedPet = b.dataset.pet as PetDef["id"]; writeBloxSave(save); rebuildPlayerPet(); openModal("avatar"); }));
    } else if (kind === "warp") {
      modalEl.innerHTML = `
        <h3><span>⚡ Quick Warp · ${curPlace}</span><button type="button" class="xbtn" id="bx-mclose">✕</button></h3>
        <div class="bx-grid2">
          <button type="button" class="bx-btn" data-w="spawn">✨ Spawn Plaza</button>
          <button type="button" class="bx-btn pink" data-w="obby">🌈 Rainbow Sky Obby</button>
          <button type="button" class="bx-btn green" data-w="tycoon">🏭 My Tycoon Base</button>
          <button type="button" class="bx-btn gold" data-w="egg">🥚 Pet Egg Stand</button>
          <button type="button" class="bx-btn red" data-w="boss">⚔️ Mecha-Boss Arena</button>
          <button type="button" class="bx-btn" data-w="ramps">🚗 Street Stunt Ramps</button>
        </div>
      `;
      modalEl.querySelector("#bx-mclose")?.addEventListener("click", closeModal);
      modalEl.querySelector('[data-w="spawn"]')?.addEventListener("click", () => { closeModal(); warpTo(0, 0.5, 8, Math.PI, "✨ Spawn Plaza!"); });
      modalEl.querySelector('[data-w="obby"]')?.addEventListener("click", () => { closeModal(); setTool(1); warpTo(0, 2.2, -12, Math.PI, "🌈 Rainbow Sky Obby!"); });
      modalEl.querySelector('[data-w="tycoon"]')?.addEventListener("click", () => { closeModal(); warpTo(TY_X - 11, 0.5, TY_Z + 12, 0.6, "🏭 My Tycoon Base!"); });
      modalEl.querySelector('[data-w="egg"]')?.addEventListener("click", () => { closeModal(); warpTo(EGG_X + 6, 0.5, EGG_Z + 5, -0.9, "🥚 Pet Egg Stand!"); });
      modalEl.querySelector('[data-w="boss"]')?.addEventListener("click", () => { closeModal(); setTool(3); warpTo(BOSS_CX + 18, 0.5, BOSS_CZ + 14, -2.3, "⚔️ Boss Arena — Fire [Click/F]!"); });
      modalEl.querySelector('[data-w="ramps"]')?.addEventListener("click", () => { closeModal(); setTool(2); warpTo(64, 0.5, -24, 0, "🚗 Street Stunt Ramps!"); });
    } else {
      modalEl.innerHTML = `
        <h3><span>👥 2-Player 3D Co-Op</span><button type="button" class="xbtn" id="bx-mclose">✕</button></h3>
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
        save.name = ((modalEl.querySelector("#bx-pname") as HTMLInputElement).value.trim().slice(0, 16)) || "TehranBlox";
        writeBloxSave(save); toast(`✨ Name set to ${save.name}`);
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
  document.getElementById("bx-avatar-btn")?.addEventListener("click", () => openModal("avatar"));
  document.getElementById("bx-warp-btn")?.addEventListener("click", () => openModal("warp"));
  document.getElementById("bx-coop-btn")?.addEventListener("click", () => openModal("coop"));
  void loadNeighborhood(curLat, curLon, curPlace, false);

  // --- Mobile Touch Controls (Floating Thumbstick + Big Jump & Fire) ---
  const touchEl = document.createElement("div");
  touchEl.id = "bx-touch";
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  touchEl.hidden = !isTouch;
  touchEl.innerHTML = `
    <div id="bx-stick-zone"><div id="bx-stick-knob"></div></div>
    <div id="bx-touch-right">
      <button type="button" class="bx-act-btn" id="bx-tfire">🔫</button>
      <button type="button" class="bx-jump-btn" id="bx-tjump">JUMP</button>
    </div>
  `;
  document.body.appendChild(touchEl);

  let joyX = 0, joyY = 0;
  let touchJumpHold = false;
  const stickZone = document.getElementById("bx-stick-zone")!;
  const stickKnob = document.getElementById("bx-stick-knob")!;
  let stickId: number | null = null;
  const updateStick = (cx: number, cy: number) => {
    const r = stickZone.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const maxR = 42;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxR);
    const ang = Math.atan2(dy, dx);
    const nx = d > 4 ? (Math.cos(ang) * clamped) / maxR : 0;
    const ny = d > 4 ? (Math.sin(ang) * clamped) / maxR : 0;
    joyX = nx; joyY = ny;
    stickKnob.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
  };
  stickZone.addEventListener("pointerdown", (e) => { stickId = e.pointerId; stickZone.setPointerCapture(e.pointerId); updateStick(e.clientX, e.clientY); });
  stickZone.addEventListener("pointermove", (e) => { if (e.pointerId === stickId) updateStick(e.clientX, e.clientY); });
  const resetStick = () => { stickId = null; joyX = 0; joyY = 0; stickKnob.style.transform = "translate(0,0)"; };
  stickZone.addEventListener("pointerup", resetStick);
  stickZone.addEventListener("pointercancel", resetStick);

  const tJump = document.getElementById("bx-tjump")!;
  tJump.addEventListener("pointerdown", (e) => { e.preventDefault(); touchJumpHold = true; jumpBuffer = 0.16; });
  tJump.addEventListener("pointerup", () => { touchJumpHold = false; });
  tJump.addEventListener("pointercancel", () => { touchJumpHold = false; });
  document.getElementById("bx-tfire")?.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (activeTool !== 3) setTool(3);
    fireBlaster();
  });

  // --- Keyboard & Mouse Orbit Input ---
  const keys = new Set<string>();
  window.addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
    const k = e.key.toLowerCase();
    if (k === "1") { setTool(1); return; }
    if (k === "2") { setTool(2); return; }
    if (k === "3") { setTool(3); return; }
    if (k === "4") { setTool(4); return; }
    if (k === "escape" && !modalBg.hidden) { closeModal(); return; }
    if (k === " ") { e.preventDefault(); jumpBuffer = 0.16; }
    if (k === "f") { if (activeTool !== 3) setTool(3); fireBlaster(); }
    if (k === "e") {
      if (Math.hypot(px - EGG_X, pz - EGG_Z) < 10) hatchPetEgg();
    }
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

  let dragging = false, dragMoved = false, lastMX = 0, lastMY = 0;
  canvas.addEventListener("pointerdown", (e) => { dragging = true; dragMoved = false; lastMX = e.clientX; lastMY = e.clientY; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    camYaw -= dx * 0.0065;
    camPitch = Math.max(0.12, Math.min(1.15, camPitch + dy * 0.0055));
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener("pointerup", () => {
    if (dragging && !dragMoved && activeTool === 3) fireBlaster();
    dragging = false;
  });
  canvas.addEventListener("wheel", (e) => {
    camDist = Math.max(7, Math.min(34, camDist + e.deltaY * 0.012));
  }, { passive: true });
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Contextual Prompt Click
  let nearEgg = false;
  promptBtn.addEventListener("click", () => { if (nearEgg) hatchPetEgg(); });

  // --- Main 60 FPS Simulation & Render Loop ---
  let lastT = performance.now();
  let t = 0;

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    t += dt;

    if (fireCooldown > 0) fireCooldown -= dt;
    if (hitCooldown > 0) hitCooldown -= dt;
    if (buyPadCooldown > 0) buyPadCooldown -= dt;
    if (jumpBuffer > 0) jumpBuffer -= dt;

    // 1. Animate Sky Clouds, Mellat Lake Boats, Giant Egg & Obby Moving Platforms
    for (const c of clouds) {
      c.position.x += dt * 1.4;
      if (c.position.x > 240) c.position.x = -240;
    }
    for (const b of boats) {
      const { cx, cz, phase } = b.userData as { cx: number; cz: number; phase: number };
      b.position.x = cx + Math.cos(t * 0.4 + phase) * 8;
      b.position.z = cz + Math.sin(t * 0.35 + phase) * 6;
      b.rotation.y = Math.atan2(-Math.sin(t * 0.4 + phase), Math.cos(t * 0.35 + phase));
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
    if (eggShakeTimer > 0) {
      eggShakeTimer -= dt;
      eggMesh.rotation.z = Math.sin(t * 48) * 0.25;
      eggMesh.position.y = 3.8 + Math.abs(Math.sin(t * 24)) * 0.7;
    } else {
      eggMesh.rotation.z = 0;
      eggMesh.rotation.y += dt * 1.1;
      eggMesh.position.y = 3.8 + Math.sin(t * 2.5) * 0.25;
    }
    if (crownMesh) {
      crownMesh.rotation.y += dt * 1.8;
      crownMesh.position.y = 44.4 + Math.sin(t * 3) * 0.4;
    }

    // Track platform deltas so moving platforms carry the player!
    const platDelta = new Map<Platform, [number, number]>();
    for (const p of platforms) {
      const prevX = p.x, prevZ = p.z;
      if (p.moveX) p.x = p.baseX + Math.sin(t * (p.moveSpeed ?? 1.5) + (p.phase ?? 0)) * p.moveX;
      if (p.moveZ) p.z = p.baseZ + Math.sin(t * (p.moveSpeed ?? 1.5) + (p.phase ?? 0)) * p.moveZ;
      p.mesh.position.x = p.x;
      p.mesh.position.z = p.z;
      platDelta.set(p, [p.x - prevX, p.z - prevZ]);
      if (p.lavaBar) {
        p.lavaBar.mesh.position.set(p.x, p.y + 0.55, p.z);
        p.lavaBar.mesh.rotation.y = t * p.lavaBar.speed + p.lavaBar.phase;
      }
    }

    // 2. Player Controls & Movement Physics
    if (keys.has("q")) camYaw += dt * 2.2;
    if (keys.has("e") && !nearEgg) camYaw -= dt * 2.2;

    const fwdIn = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - joyY;
    const strafeIn = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + joyX;
    const sprint = keys.has("shift");
    const holdingJump = keys.has(" ") || touchJumpHold;

    if (activeTool === 2) {
      // Fun Arcade 3D Car Driving (Yellow Peykan Taxi / Red Alborz Supercar!)
      const maxSpd = (save.supercar ? 44 : 30) * (sprint ? 1.35 : 1);
      const accel = fwdIn * (save.supercar ? 52 : 36);
      carSpeed += accel * dt;
      carSpeed *= Math.exp(-dt * (Math.abs(fwdIn) > 0.1 ? 1.0 : 3.2));
      carSpeed = Math.max(-14, Math.min(maxSpd, carSpeed));
      if (Math.abs(carSpeed) > 0.4) {
        yaw -= strafeIn * (save.supercar ? 2.6 : 2.3) * dt * (carSpeed >= 0 ? 1 : -1);
      }
      vx = Math.sin(yaw) * carSpeed;
      vz = Math.cos(yaw) * carSpeed;
      // Car can still hop slightly with Space!
      if (jumpBuffer > 0 && grounded) { vy = 10.5; grounded = false; jumpBuffer = 0; audio.jump(); }
      if (sprint && Math.abs(carSpeed) > 10 && Math.random() < dt * 24) {
        spawnBurst(px - Math.sin(yaw) * 2.6, py + 0.6, pz - Math.cos(yaw) * 2.6, save.supercar ? 0x38bdf8 : 0xf97316, 1, 3, -4);
      }
    } else {
      // Snappy Roblox Camera-Relative Character Movement!
      const sinC = Math.sin(camYaw), cosC = Math.cos(camYaw);
      // Camera looks toward (-sinC, -cosC)
      const moveX = -sinC * fwdIn + cosC * strafeIn;
      const moveZ = -cosC * fwdIn - sinC * strafeIn;
      const mag = Math.hypot(moveX, moveZ);
      const runSpd = (sprint ? 19.5 : 14.2);
      if (mag > 0.08) {
        const nx = moveX / Math.max(1, mag), nz = moveZ / Math.max(1, mag);
        vx = nx * runSpd;
        vz = nz * runSpd;
        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, dt * 16);
      } else {
        vx *= Math.exp(-dt * 14);
        vz *= Math.exp(-dt * 14);
      }

      // Jetpack Flight (Slot 4: hold Space!)
      const jetting = activeTool === 4 && holdingJump;
      avatarRig.jetFlames.forEach((f) => { f.visible = jetting; f.scale.y = 0.8 + Math.random() * 0.6; });
      if (jetting) {
        vy = Math.min(16, vy + 58 * dt);
        grounded = false;
        if (Math.random() < dt * 25) spawnBurst(px, py + 0.5, pz, 0x38bdf8, 1, 3, -6);
      } else if (jumpBuffer > 0 && coyoteTimer > 0) {
        vy = 15.8;
        grounded = false;
        coyoteTimer = 0;
        jumpBuffer = 0;
        audio.jump();
        spawnBurst(px, py + 0.1, pz, 0xffffff, 5, 4, -10);
      }
    }

    // Apply gravity & integrate position
    vy -= 36 * dt;
    const prevY = py;
    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;

    // Keep inside the 1km Mellat Park playable arena
    const distOrigin = Math.hypot(px, pz);
    if (distOrigin > 240) {
      px *= 240 / distOrigin;
      pz *= 240 / distOrigin;
    }

    // 3. Floor, Stunt Ramp, Building & Obby Platform Collisions!
    let floorY = 0;
    let standingPlat: Platform | null = null;

    // Stunt ramps smooth height interpolation
    for (const r of ramps) {
      const dx = px - r.x, dz = pz - r.z;
      const cos = Math.cos(-r.yaw), sin = Math.sin(-r.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= r.w * 0.52 && lz >= -r.len * 0.5 && lz <= r.len * 0.5) {
        const prog = (lz + r.len * 0.5) / r.len;
        const rh = prog * r.h;
        if (py >= rh - 1.4) {
          floorY = Math.max(floorY, rh);
          // Launch nicely off the ramp lip!
          if (prog > 0.88 && Math.hypot(vx, vz) > 12 && vy < 10) {
            vy = Math.min(19, Math.hypot(vx, vz) * 0.48);
            audio.bounce();
          }
        }
      }
    }

    // Obby Floating Platforms
    for (const p of platforms) {
      if (Math.abs(px - p.x) <= p.w * 0.5 + 0.55 && Math.abs(pz - p.z) <= p.d * 0.5 + 0.55) {
        if (prevY >= p.y - 0.55 && py <= p.y + 0.35 && vy <= 0) {
          if (p.y >= floorY) { floorY = p.y; standingPlat = p; }
        }
      }
      // Spinning Red Lava Kill-Bars ("OOF!" respawn!)
      if (p.lavaBar && hitCooldown <= 0) {
        const by = p.y + 0.55;
        if (Math.abs(py - by) < 1.15 && Math.hypot(px - p.x, pz - p.z) < p.lavaBar.len + 0.5) {
          const ang = p.lavaBar.mesh.rotation.y;
          const ux = Math.cos(ang), uz = -Math.sin(ang);
          const rx = px - p.x, rz = pz - p.z;
          const proj = rx * ux + rz * uz;
          const perp = Math.abs(rx * uz - rz * ux);
          if (Math.abs(proj) < p.lavaBar.len && perp < 0.85) {
            hitCooldown = 1.0;
            audio.oof();
            spawnBurst(px, py + 1.5, pz, 0xef4444, 20, 12, -24);
            px = lastCheckpoint.x; py = lastCheckpoint.y + 1.5; pz = lastCheckpoint.z;
            vx = 0; vy = 0; vz = 0;
            toast("💥 OOF! Respawned at Checkpoint!");
          }
        }
      }
    }

    // Real Mellat Park / Valiasr Building Collisions (can also land on rooftops with Jetpack!)
    for (const b of colliders) {
      if (px > b.minX - 0.7 && px < b.maxX + 0.7 && pz > b.minZ - 0.7 && pz < b.maxZ + 0.7) {
        if (prevY >= b.topY - 0.8 && py <= b.topY + 0.5 && vy <= 0) {
          floorY = Math.max(floorY, b.topY);
        } else if (py < b.topY - 0.6) {
          const dl = Math.abs(px - (b.minX - 0.7)), dr = Math.abs(px - (b.maxX + 0.7));
          const dtz = Math.abs(pz - (b.minZ - 0.7)), dbz = Math.abs(pz - (b.maxZ + 0.7));
          const m = Math.min(dl, dr, dtz, dbz);
          if (m === dl) px = b.minX - 0.75;
          else if (m === dr) px = b.maxX + 0.75;
          else if (m === dtz) pz = b.minZ - 0.75;
          else pz = b.maxZ + 0.75;
          carSpeed *= 0.4;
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

    // Carry player on moving Obby platforms, trigger Bounce Pads, Checkpoints & Winner Crown!
    if (standingPlat) {
      const d = platDelta.get(standingPlat);
      if (d) { px += d[0]; pz += d[1]; }
      if (standingPlat.bounce) {
        vy = 24.5;
        grounded = false;
        audio.bounce();
        spawnBurst(px, py + 0.4, pz, 0xfacc15, 14, 9, -16);
      }
      if (standingPlat.checkpoint && standingPlat.checkpoint > obbyStage) {
        obbyStage = standingPlat.checkpoint;
        lastCheckpoint.set(standingPlat.x, standingPlat.y + 0.5, standingPlat.z);
        audio.checkpoint();
        spawnBurst(standingPlat.x, standingPlat.y + 1.5, standingPlat.z, 0x4ade80, 18, 10, -16);
        addCoins(25, `🚩 Checkpoint ${obbyStage}/4 Reached!`);
      }
      if (standingPlat.crown && hitCooldown <= 0) {
        hitCooldown = 3.0;
        save.obbyWins++;
        obbyStage = 0;
        lastCheckpoint.set(0, 0.5, 8);
        addCoins(250, "👑 SKY OBBY CHAMPION!");
        launchSkyFireworks(standingPlat.x, standingPlat.y + 4, standingPlat.z);
      }
    }

    // 4. Animate Avatar Limbs & Follow 3D Pet
    playerGroup.position.set(px, py, pz);
    playerGroup.rotation.y = yaw;
    if (activeTool !== 2) {
      const horiz = Math.hypot(vx, vz);
      const swing = grounded && horiz > 0.8 ? Math.sin(t * 13) * 0.85 : !grounded ? 0.55 : 0;
      avatarRig.leftLeg.rotation.x = swing;
      avatarRig.rightLeg.rotation.x = -swing;
      avatarRig.leftArm.rotation.x = activeTool === 4 && holdingJump ? -2.6 : -swing;
      avatarRig.rightArm.rotation.x = activeTool === 3 ? -Math.PI * 0.48 : activeTool === 4 && holdingJump ? -2.6 : swing;
    }

    if (petMesh) {
      const tx = px - Math.sin(yaw) * 2.3 - Math.cos(yaw) * 1.4;
      const tz = pz - Math.cos(yaw) * 2.3 + Math.sin(yaw) * 1.4;
      const ty = py + 0.85 + Math.abs(Math.sin(t * 6.5)) * 0.75;
      petPos.x += (tx - petPos.x) * Math.min(1, dt * 8);
      petPos.y += (ty - petPos.y) * Math.min(1, dt * 8);
      petPos.z += (tz - petPos.z) * Math.min(1, dt * 8);
      petMesh.position.copy(petPos);
      petMesh.rotation.y = yaw;
    }

    // 5. Walk-On 3D Mellat Tycoon Logic (Conveyor Coins + Collector + Green Buy Pad!)
    if (save.tycoonStep >= 2) {
      dropperTimer -= dt;
      if (dropperTimer <= 0 && dropCoins.length < 10) {
        dropperTimer = save.tycoonStep >= 3 ? 1.35 : 2.1;
        const val = save.tycoonStep >= 6 ? 60 : save.tycoonStep >= 3 ? 35 : 15;
        const cm = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.9, 0.9),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.7, metalness: 0.5 }),
        );
        cm.position.set(TY_X + 7, 1.35, TY_Z - 7);
        scene.add(cm);
        dropCoins.push({ mesh: cm, progress: 0, value: val });
      }
    }
    for (let i = dropCoins.length - 1; i >= 0; i--) {
      const dc = dropCoins[i];
      dc.progress += dt * 0.28;
      dc.mesh.position.z = TY_Z - 7 + dc.progress * 14;
      dc.mesh.rotation.y += dt * 3;
      if (dc.progress >= 1) {
        scene.remove(dc.mesh);
        dropCoins.splice(i, 1);
        tycoonBank = Math.min(1500, tycoonBank + dc.value);
        scene.remove(collectorLabel);
        collectorLabel = makeLabelSprite(`💰 COLLECT: ${tycoonBank} 🪙`, "rgba(113,63,18,0.95)", "#facc15", 6.2);
        collectorLabel.position.set(TY_X + 7, 3.0, TY_Z + 7);
        collectorLabel.visible = save.tycoonStep >= 1;
        scene.add(collectorLabel);
      }
    }
    // Step on Cash Collector Pad!
    if (save.tycoonStep >= 1 && tycoonBank > 0 && Math.hypot(px - (TY_X + 7), pz - (TY_Z + 7)) < 3.4 && py < 2.2) {
      const amt = tycoonBank;
      tycoonBank = 0;
      audio.coin();
      spawnBurst(TY_X + 7, 1.5, TY_Z + 7, 0xfacc15, 16, 8, -16);
      addCoins(amt, "💰 Collected Tycoon Cash!");
      scene.remove(collectorLabel);
      collectorLabel = makeLabelSprite("💰 COLLECT: 0 🪙", "rgba(113,63,18,0.95)", "#facc15", 6.0);
      collectorLabel.position.set(TY_X + 7, 3.0, TY_Z + 7);
      scene.add(collectorLabel);
    }
    // Step on Green Tycoon Upgrade Pad!
    const nextTy = TYCOON_STEPS[save.tycoonStep];
    if (nextTy && buyPadCooldown <= 0 && Math.hypot(px - (TY_X - 7), pz - (TY_Z + 8)) < 3.0 && py < 2.2) {
      buyPadCooldown = 1.2;
      if (save.coins >= nextTy.cost) {
        save.coins -= nextTy.cost;
        save.tycoonStep++;
        if (save.tycoonStep >= 5 && !save.supercar) {
          save.supercar = true;
          rebuildPlayerCar();
        }
        writeBloxSave(save);
        rebuildTycoonVisuals();
        updateTopHud();
        audio.build();
        spawnBurst(TY_X, 4, TY_Z, 0x4ade80, 28, 14, -18);
        toast(`🏭 Built ${nextTy.label}! ${nextTy.desc}`);
      } else {
        toast(`🟩 Need ${nextTy.cost} 🪙 for ${nextTy.label}!`);
      }
    }

    // 6. Floating Gold Coin Rings
    for (const r of rings) {
      r.mesh.rotation.y += dt * 2.2;
      if (r.cooldown > 0) {
        r.cooldown -= dt;
        r.mesh.visible = r.cooldown <= 0;
      } else if (Math.hypot(px - r.x, py + 1.4 - r.y, pz - r.z) < 3.3) {
        r.cooldown = 16;
        r.mesh.visible = false;
        audio.coin();
        spawnBurst(r.x, r.y, r.z, 0xfacc15, 14, 9, -16);
        addCoins(25);
      }
    }

    // 7. Giant 3D Blocky Mecha-Alborz Boss AI & Combat
    const distBoss = Math.hypot(px - BOSS_CX, pz - BOSS_CZ);
    const inBossZone = distBoss < 44;
    if (bossRespawnTimer > 0) {
      bossRespawnTimer -= dt;
      if (bossRespawnTimer <= 0) {
        bossHp = bossMaxHp;
        bossRig.root.visible = true;
        spawnBurst(BOSS_CX, 6, BOSS_CZ, 0xef4444, 24, 14, -16);
      }
    } else {
      // Stomp patrol inside the red arena & face player
      const bx = BOSS_CX + Math.cos(t * 0.55) * 8;
      const bz = BOSS_CZ + Math.sin(t * 0.45) * 8;
      bossRig.root.position.set(bx, 0, bz);
      bossRig.root.rotation.y = Math.atan2(px - bx, pz - bz);
      bossRig.leftLeg.position.y = 2.2 + Math.max(0, Math.sin(t * 5)) * 0.8;
      bossRig.rightLeg.position.y = 2.2 + Math.max(0, -Math.sin(t * 5)) * 0.8;
      bossRig.leftArm.rotation.x = Math.sin(t * 4) * 0.35;
      bossRig.rightArm.rotation.x = -Math.sin(t * 4) * 0.35;
      if (bossFlash > 0) {
        bossFlash -= dt;
        bossRig.bodyMat.emissive.setHex(bossFlash > 0 ? 0xffffff : 0x000000);
        bossRig.bodyMat.emissiveIntensity = bossFlash > 0 ? 0.9 : 0;
      }
      if (inBossZone) {
        bossWaveTimer -= dt;
        if (bossWaveTimer <= 0) {
          bossWaveTimer = 3.6;
          const wm = new THREE.Mesh(
            new THREE.RingGeometry(1.4, 2.5, 32),
            new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
          );
          wm.rotation.x = -Math.PI / 2; wm.position.set(bx, 0.35, bz);
          scene.add(wm);
          bossWaves.push({ mesh: wm, r: 2, maxR: 28, hit: false });
          audio.boom();
        }
        bossOrbTimer -= dt;
        if (bossOrbTimer <= 0) {
          bossOrbTimer = 2.4;
          const d = new THREE.Vector3(px - bx, (py + 1.5) - 7.0, pz - bz).normalize();
          const om = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
          om.position.set(bx, 7.0, bz);
          scene.add(om);
          bossOrbs.push({ mesh: om, vx: d.x * 24, vy: d.y * 24, vz: d.z * 24, life: 3.5 });
        }
      }
    }

    // Update Player Blaster Bolts
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
      b.life -= dt;
      if (bossRespawnTimer <= 0 && Math.hypot(b.mesh.position.x - bossRig.root.position.x, b.mesh.position.z - bossRig.root.position.z) < 4.5 && b.mesh.position.y < 12.5) {
        b.life = 0;
        damageBoss(b.power, false);
      }
      if (b.life <= 0) { scene.remove(b.mesh); bolts.splice(i, 1); }
    }

    // Update Boss Shockwaves (JUMP OVER THEM!) & Orbs
    for (let i = bossWaves.length - 1; i >= 0; i--) {
      const w = bossWaves[i];
      w.r += 14 * dt;
      w.mesh.scale.setScalar(w.r / 2);
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - w.r / w.maxR);
      if (!w.hit && hitCooldown <= 0 && py < 1.35) {
        const d = Math.hypot(px - w.mesh.position.x, pz - w.mesh.position.z);
        if (Math.abs(d - w.r) < 1.4) {
          w.hit = true; hitCooldown = 1.2;
          vy = 13; vx = (px - w.mesh.position.x) * 0.9; vz = (pz - w.mesh.position.z) * 0.9;
          audio.oof();
          toast("💥 Shockwave! Jump over orange rings!");
        }
      }
      if (w.r >= w.maxR) { scene.remove(w.mesh); bossWaves.splice(i, 1); }
    }
    for (let i = bossOrbs.length - 1; i >= 0; i--) {
      const o = bossOrbs[i];
      o.mesh.position.x += o.vx * dt; o.mesh.position.y += o.vy * dt; o.mesh.position.z += o.vz * dt;
      o.life -= dt;
      if (hitCooldown <= 0 && Math.hypot(o.mesh.position.x - px, o.mesh.position.y - (py + 1.5), o.mesh.position.z - pz) < 1.9) {
        o.life = 0; hitCooldown = 1.2;
        vy = 11;
        audio.oof();
        spawnBurst(px, py + 1.5, pz, 0xc084fc, 12, 9, -18);
      }
      if (o.life <= 0) { scene.remove(o.mesh); bossOrbs.splice(i, 1); }
    }

    // 8. Update 3D Particles & 2P Co-Op
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vy += p.grav * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
    }
    coop.step(dt);

    // 9. Contextual Top Banner & Walk-Up Proximity Prompt
    nearEgg = Math.hypot(px - EGG_X, pz - EGG_Z) < 9.5 && py < 5;
    if (nearEgg) {
      promptBtn.hidden = false;
      promptBtn.textContent = "🥚 Press [E] or Tap: HATCH PET EGG · 🪙 100";
    } else {
      promptBtn.hidden = true;
    }

    if (inBossZone && bossRespawnTimer <= 0) {
      const pct = Math.round((bossHp / bossMaxHp) * 100);
      bannerEl.hidden = false;
      bannerEl.innerHTML = `🤖 MECHA-ALBORZ MK.IV · ${pct}% HP (Use [3] 🔫 Click/F)<div class="bx-hp-bar"><div class="bx-hp-fill" style="width:${pct}%"></div></div>`;
    } else if (py > 2.5 && Math.hypot(px, pz + 45) < 48) {
      bannerEl.hidden = false;
      bannerEl.innerHTML = `🌈 RAINBOW SKY OBBY · Height ${Math.round(py)}m · Checkpoints ${obbyStage}/4`;
    } else {
      bannerEl.hidden = true;
    }

    // 10. Smooth Third-Person Roblox Chase Camera!
    const lookX = px, lookY = py + 2.4, lookZ = pz;
    const goalCamX = lookX + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const goalCamY = Math.max(1.8, lookY + Math.sin(camPitch) * camDist);
    const goalCamZ = lookZ + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    camera.position.lerp(new THREE.Vector3(goalCamX, goalCamY, goalCamZ), Math.min(1, dt * 12));
    camera.lookAt(lookX, lookY, lookZ);

    // 11. Live Neighborhood Mini-Map Radar (~20 fps crisp update)
    radarTick = (radarTick + 1) % 3;
    if (radarTick === 0) {
      const rw = radarCanvas.width, rh = radarCanvas.height;
      const cx = rw * 0.5, cy = rh * 0.5 - 4;
      const sc = 0.42;
      const mx = (wx: number) => cx + (wx - px) * sc;
      const my = (wz: number) => cy + (wz - pz) * sc;

      radarCtx.fillStyle = "#0b1326";
      radarCtx.fillRect(0, 0, rw, rh);

      if (cityData) {
        // Parks
        radarCtx.fillStyle = "#15803d";
        for (const pts of cityData.parks) {
          if (pts.length < 3) continue;
          radarCtx.beginPath();
          pts.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.closePath();
          radarCtx.fill();
        }
        // Water / Lakes
        radarCtx.fillStyle = "#06b6d4";
        for (const pts of cityData.waters) {
          if (pts.length < 3) continue;
          radarCtx.beginPath();
          pts.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.closePath();
          radarCtx.fill();
        }
        // Real Streets
        radarCtx.lineCap = "round";
        radarCtx.lineJoin = "round";
        for (const r of cityData.roads) {
          if (r.p.length < 2) continue;
          radarCtx.strokeStyle = r.k === "path" ? "#78716c" : "#64748b";
          radarCtx.lineWidth = Math.max(1.4, r.w * sc);
          radarCtx.beginPath();
          r.p.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.stroke();
        }
        // Real Buildings
        radarCtx.fillStyle = "#94a3b8";
        for (const b of cityData.buildings) {
          if (b.p.length < 3) continue;
          radarCtx.beginPath();
          b.p.forEach(([x, z], i) => (i === 0 ? radarCtx.moveTo(mx(x), my(z)) : radarCtx.lineTo(mx(x), my(z))));
          radarCtx.closePath();
          radarCtx.fill();
        }
      }
      // Live AI traffic dots
      radarCtx.fillStyle = "#facc15";
      for (const car of aiCars) {
        radarCtx.fillRect(mx(car.mesh.position.x) - 1.5, my(car.mesh.position.z) - 1.5, 3, 3);
      }
      // Game zone beacons (Obby, Tycoon, Egg, Boss)
      const zones: Array<[number, number, string]> = [
        [0, -12, "#ec4899"],
        [TY_X, TY_Z, "#4ade80"],
        [EGG_X, EGG_Z, "#22d3ee"],
        [BOSS_CX, BOSS_CZ, "#ef4444"],
      ];
      for (const [zx, zz, col] of zones) {
        radarCtx.fillStyle = col;
        radarCtx.strokeStyle = "#ffffff";
        radarCtx.lineWidth = 1.5;
        radarCtx.beginPath();
        radarCtx.arc(mx(zx), my(zz), 4, 0, Math.PI * 2);
        radarCtx.fill();
        radarCtx.stroke();
      }
      // Player direction arrow
      const pAng = Math.atan2(Math.cos(yaw), Math.sin(yaw));
      radarCtx.save();
      radarCtx.translate(cx, cy);
      radarCtx.rotate(pAng);
      radarCtx.fillStyle = "#fde047";
      radarCtx.strokeStyle = "#0f172a";
      radarCtx.lineWidth = 1.8;
      radarCtx.beginPath();
      radarCtx.moveTo(8, 0);
      radarCtx.lineTo(-5, -5);
      radarCtx.lineTo(-2.5, 0);
      radarCtx.lineTo(-5, 5);
      radarCtx.closePath();
      radarCtx.fill();
      radarCtx.stroke();
      radarCtx.restore();

      // North badge
      radarCtx.fillStyle = "rgba(15,23,42,0.82)";
      radarCtx.fillRect(rw - 24, 6, 18, 16);
      radarCtx.fillStyle = "#f87171";
      radarCtx.font = "900 11px ui-sans-serif, sans-serif";
      radarCtx.textAlign = "center";
      radarCtx.textBaseline = "middle";
      radarCtx.fillText("N", rw - 15, 14);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };
  let radarTick = 2;
  requestAnimationFrame(frame);

  // Expose debug handle for automated verification
  Object.assign(window as object, { __mellatBlox: { save, setTool, warpTo, hatchPetEgg, openModal, loadNeighborhood } });
}
