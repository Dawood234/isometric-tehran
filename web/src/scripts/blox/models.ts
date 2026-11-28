/**
 * Procedural 3D Roblox-Style Models & Real Mellat Park / Valiasr City Builder (Three.js)
 */
import * as THREE from "three";
import type { AvatarColors, PetDef } from "./types.ts";

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

export interface MellatCityData {
  name?: string;
  center: [number, number];
  radius: number;
  buildings: Array<{ p: Array<[number, number]>; h: number }>;
  parks: Array<Array<[number, number]>>;
  waters: Array<Array<[number, number]>>;
  roads: Array<{ p: Array<[number, number]>; w: number; k: string }>;
  labels?: Array<{ x: number; y: number; z: number; t: string; k: string }>;
}

export interface AiCar {
  mesh: THREE.Group;
  pts: Array<[number, number]>;
  seg: number;
  t: number;
  dir: 1 | -1;
  speed: number;
}

/** Iconic Roblox plastic stud surface texture (tiled neatly onto Obby blocks, grass & Tycoon floors) */
const studCache = new Map<string, THREE.CanvasTexture>();
export function makeStudTexture(hex: string, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const key = `${hex}:${repeatX}:${repeatY}`;
  const hit = studCache.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 64, 64);

  // Subtle stud circle highlight & shadow
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.beginPath(); ctx.arc(34, 34, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath(); ctx.arc(31, 31, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hex;
  ctx.beginPath(); ctx.arc(32, 32, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, 62, 62);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  studCache.set(key, tex);
  return tex;
}

/** Crisp 3D floating billboard sign / nametag sprite (auto-fits text so it never clips!) */
export function makeLabelSprite(text: string, bg = "rgba(15,23,42,0.9)", border = "#38bdf8", scale = 7.5): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 768; c.height = 160;
  const ctx = c.getContext("2d")!;
  let fontSize = 44;
  ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
  while (ctx.measureText(text).width > 670 && fontSize > 22) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
  }
  const w = Math.min(736, Math.max(220, ctx.measureText(text).width + 68));
  const x = (768 - w) / 2, y = 26, h = 104;

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 30);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 384, 78);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(scale, scale * (160 / 768), 1);
  return spr;
}

function makeSmileFaceTexture(skinHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 128, 128);
  // Happy classic Roblox eyes & smile
  ctx.fillStyle = "#111827";
  ctx.beginPath(); ctx.ellipse(42, 50, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(86, 50, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(44, 46, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(88, 46, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#111827"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(64, 72, 20, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface AvatarRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  blaster: THREE.Group;
  jetpack: THREE.Group;
  jetFlames: THREE.Mesh[];
  hatGroup: THREE.Group;
  setColors(colors: AvatarColors): void;
}

/** Authentic R6-inspired blocky 3D Roblox avatar with animated arms/legs, hats, blaster & jetpack */
export function buildRobloxAvatar(colors: AvatarColors): AvatarRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: colors.skin, roughness: 0.45 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: colors.shirt, roughness: 0.4 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: colors.pants, roughness: 0.5 });

  // Torso (centered at y = 1.65)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.62), shirtMat);
  torso.position.y = 1.65;
  torso.castShadow = true;
  body.add(torso);

  // Head (at y = 2.62, facing +Z front)
  const faceMat = new THREE.MeshStandardMaterial({ map: makeSmileFaceTexture(colors.skin), roughness: 0.4 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat]);
  head.position.y = 2.66;
  head.castShadow = true;
  body.add(head);

  const hatGroup = new THREE.Group();
  hatGroup.position.y = 2.66;
  body.add(hatGroup);

  // Articulated Arms (pivot at shoulder y = 2.15)
  const makeLimb = (w: number, h: number, d: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.y = -h * 0.5;
    m.castShadow = true;
    g.add(m);
    return g;
  };
  const leftArm = makeLimb(0.46, 1.05, 0.48, skinMat);
  leftArm.position.set(-0.84, 2.18, 0);
  const rightArm = makeLimb(0.46, 1.05, 0.48, skinMat);
  rightArm.position.set(0.84, 2.18, 0);
  body.add(leftArm, rightArm);

  // Articulated Legs (pivot at hip y = 1.08)
  const leftLeg = makeLimb(0.5, 1.08, 0.54, pantsMat);
  leftLeg.position.set(-0.3, 1.08, 0);
  const rightLeg = makeLimb(0.5, 1.08, 0.54, pantsMat);
  rightLeg.position.set(0.3, 1.08, 0);
  body.add(leftLeg, rightLeg);

  // Cyan Plasma Blaster held in right hand
  const blaster = new THREE.Group();
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.9), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.3 }));
  const gunGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.96), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.4 }));
  gunGlow.position.y = 0.08;
  blaster.add(gunBody, gunGlow);
  blaster.position.set(0, -0.95, 0.45);
  blaster.visible = false;
  rightArm.add(blaster);

  // Twin-thruster Jetpack on back (-Z)
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 1.72, -0.46);
  const packMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.3 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const jetFlames: THREE.Mesh[] = [];
  for (const sx of [-0.28, 0.28]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.95, 10), packMat);
    tank.position.x = sx;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    nozzle.position.set(sx, -0.54, 0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(sx, -1.0, 0);
    flame.visible = false;
    jetFlames.push(flame);
    jetpack.add(tank, nozzle, flame);
  }
  jetpack.visible = false;
  body.add(jetpack);

  const rebuildHat = (hat: AvatarColors["hat"]) => {
    while (hatGroup.children.length) hatGroup.remove(hatGroup.children[0]);
    if (hat === "cap") {
      const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.9), capMat);
      top.position.y = 0.46;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.45), capMat);
      brim.position.set(0, 0.34, 0.52);
      hatGroup.add(top, brim);
    } else if (hat === "crown") {
      const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.25, emissive: 0x854d0e, emissiveIntensity: 0.35 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.88), gold);
      base.position.y = 0.48;
      hatGroup.add(base);
      for (const [px, pz] of [[-0.34, 0.34], [0, 0.34], [0.34, 0.34], [-0.34, -0.34], [0.34, -0.34]]) {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), gold);
        spike.position.set(px, 0.66, pz);
        hatGroup.add(spike);
      }
    } else if (hat === "headphones") {
      const mat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.5 });
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.22), mat);
      band.position.y = 0.48;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.36), mat); l.position.set(-0.5, 0.05, 0);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.36), mat); r.position.set(0.5, 0.05, 0);
      hatGroup.add(band, l, r);
    } else if (hat === "shades") {
      const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.1 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.16), dark);
      bar.position.set(0, 0.08, 0.42);
      hatGroup.add(bar);
    }
  };
  rebuildHat(colors.hat);

  const setColors = (c: AvatarColors) => {
    skinMat.color.set(c.skin);
    shirtMat.color.set(c.shirt);
    pantsMat.color.set(c.pants);
    faceMat.map = makeSmileFaceTexture(c.skin);
    faceMat.needsUpdate = true;
    rebuildHat(c.hat);
  };

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, blaster, jetpack, jetFlames, hatGroup, setColors };
}

/** Chunky 3D Roblox Yellow Tehran Peykan Taxi OR Red Alborz GT Supercar */
export function buildRobloxCar(supercar: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyCol = supercar ? 0xef4444 : 0xfacc15;
  const mat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.28, metalness: supercar ? 0.4 : 0.15 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.3 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, supercar ? 0.72 : 0.85, 5.1), mat);
  chassis.position.y = 0.85;
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, supercar ? 0.65 : 0.9, 2.5), glass);
  cabin.position.set(0, supercar ? 1.48 : 1.68, -0.2);
  cabin.castShadow = true;
  g.add(cabin);

  if (supercar) {
    // Racing stripe + rear spoiler
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.75, 5.15), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    stripe.position.y = 0.86;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 0.55), dark);
    wing.position.set(0, 1.65, -2.35);
    g.add(stripe, wing);
  } else {
    // Glowing white Tehran TAXI roof sign
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 0.4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.6 }));
    sign.position.set(0, 2.28, -0.15);
    g.add(sign);
  }

  // Headlights & Taillights
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  for (const sx of [-0.85, 0.85]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.12), hlMat); hl.position.set(sx, 0.9, 2.56);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.12), tlMat); tl.position.set(sx, 0.9, -2.56);
    g.add(hl, tl);
  }
  // 4 chunky wheels
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.42, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.35, 1.55], [1.35, 1.55], [-1.35, -1.55], [1.35, -1.55]]) {
    const w = new THREE.Mesh(wheelGeo, dark);
    w.position.set(wx, 0.52, wz);
    w.castShadow = true;
    g.add(w);
  }
  return g;
}

/** Cute chunky 3D Roblox-style Pet cube that hops behind the player */
export function buildRobloxPet(pet: PetDef): THREE.Group {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: pet.color, roughness: 0.35, emissive: pet.id === "simurgh" ? 0xf59e0b : 0x000000, emissiveIntensity: 0.3 });
  const accMat = new THREE.MeshStandardMaterial({ color: pet.accent, roughness: 0.35 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), mainMat);
  cube.castShadow = true;
  g.add(cube);

  // Cute blocky eyes
  for (const sx of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), eyeMat);
    eye.position.set(sx, 0.1, 0.48);
    g.add(eye);
  }

  // Species traits: ears, wings, or robot antenna
  if (pet.id === "cat" || pet.id === "dragon") {
    for (const sx of [-0.32, 0.32]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.22), accMat);
      ear.position.set(sx, 0.6, 0.1);
      g.add(ear);
    }
  }
  if (pet.id === "owl" || pet.id === "dragon" || pet.id === "simurgh") {
    for (const sx of [-0.7, 0.7]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.48), accMat);
      wing.position.set(sx, 0.08, -0.05);
      g.add(wing);
    }
  }
  if (pet.id === "robo") {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6), accMat);
    ant.position.y = 0.68;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    tip.position.y = 0.92;
    g.add(ant, tip);
  }
  return g;
}

export interface MechaRig {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  core: THREE.Mesh;
  visor: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
}

/** Towering 12-meter-tall articulated 3D Blocky Mecha-Alborz Boss! */
export function buildMechaBoss(): MechaRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 2.2), darkMat);
  leftLeg.position.set(-1.6, 2.2, 0); leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 2.2), darkMat);
  rightLeg.position.set(1.6, 2.2, 0); rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.8, 3.2), bodyMat);
  torso.position.y = 6.8; torso.castShadow = true;

  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.6 }));
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 7.0, 1.5);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.4, 2.0), redMat);
  leftArm.position.set(-3.9, 6.8, 0.4); leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.4, 2.0), redMat);
  rightArm.position.set(3.9, 6.8, 0.4); rightArm.castShadow = true;

  const head = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), bodyMat);
  head.position.y = 10.4; head.castShadow = true;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.3), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 }));
  visor.position.set(0, 10.5, 1.28);

  for (const sx of [-1.0, 1.0]) {
    const horn = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.6, 0.35), redMat);
    horn.position.set(sx, 12.1, 0);
    root.add(horn);
  }
  root.add(leftLeg, rightLeg, torso, core, leftArm, rightArm, head, visor);
  return { root, leftLeg, rightLeg, leftArm, rightArm, core, visor, bodyMat };
}

function makeWindowTexture(wallHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 64, 64);
  // Crisp stylized sky-blue Roblox glass windows
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(8, 10, 20, 20);
  ctx.fillRect(36, 10, 20, 20);
  ctx.fillRect(8, 38, 20, 18);
  ctx.fillRect(36, 38, 20, 18);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(10, 12, 6, 16);
  ctx.fillRect(38, 12, 6, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.16, 0.16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build ANY Real-World Neighborhood (Mellat Park or anywhere on Earth!) into a swappable 3D Group */
export function buildMellatCity(
  scene: THREE.Scene,
  data: MellatCityData,
  keepClearZones: Array<[number, number, number]> = [],
): { group: THREE.Group; colliders: BoxCollider[]; boats: THREE.Group[]; aiCars: AiCar[] } {
  const group = new THREE.Group();
  scene.add(group);
  const colliders: BoxCollider[] = [];
  const boats: THREE.Group[] = [];
  const aiCars: AiCar[] = [];

  const isTehran = Math.abs(data.center[0] - 35.72) < 0.35 && Math.abs(data.center[1] - 51.39) < 0.4;

  // 1. Base neighborhood city ground (clean urban stone/sidewalk base so parks & roads stand out sharply!)
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({ map: makeStudTexture("#cbd5e1", 520, 520), roughness: 0.88 }),
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.08;
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // 2. Real Parks & Green Spaces from OSM polygons (crisp 2.2m Roblox grass studs!)
  const parkMat = new THREE.MeshStandardMaterial({ map: makeStudTexture("#4ade80", 0.45, 0.45), roughness: 0.85 });
  for (const pts of data.parks) {
    if (pts.length < 3) continue;
    const shape = new THREE.Shape();
    pts.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), parkMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.0;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // 3. Real Lakes, Rivers & Fountain Ponds (shimmering Roblox turquoise water + floating pedal boats!)
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.88 });
  for (const pts of data.waters) {
    if (pts.length < 3) continue;
    const shape = new THREE.Shape();
    pts.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), waterMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.09;
    group.add(mesh);

    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    if (Math.hypot(cx, cz) < 280) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 3.6), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 2.2), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      canopy.position.y = 1.4;
      boat.add(hull, canopy);
      boat.position.set(cx, 0.35, cz);
      boat.userData = { cx, cz, phase: boats.length * 1.7 };
      group.add(boat);
      boats.push(boat);
    }
  }

  // 4. Real Streets with Asphalt, Sidewalk Curbs & White Dashed Lane Markings!
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
  const driveableRoads: Array<Array<[number, number]>> = [];

  for (const r of data.roads) {
    const isPath = r.k === "path";
    const mat = isPath ? pathMat : roadMat;
    if (!isPath && r.w >= 8 && r.p.length >= 2) driveableRoads.push(r.p);
    for (let i = 0; i < r.p.length - 1; i++) {
      const [x1, z1] = r.p[i], [x2, z2] = r.p[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1) continue;
      const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5;
      const ang = Math.atan2(x2 - x1, z2 - z1);

      if (!isPath && r.w >= 8) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(r.w + 2.4, 0.05, len + r.w * 0.4), curbMat);
        curb.position.set(mx, 0.025, mz); curb.rotation.y = ang; curb.receiveShadow = true;
        group.add(curb);
      }
      const seg = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.08, len + r.w * 0.35), mat);
      seg.position.set(mx, isPath ? 0.04 : 0.06, mz);
      seg.rotation.y = ang;
      seg.receiveShadow = true;
      group.add(seg);

      // White dashed center markings on major streets (Valiasr, Jordan, avenues!)
      if (!isPath && r.w >= 9 && len > 8) {
        const dashes = Math.min(8, Math.floor(len / 9));
        for (let d = 0; d < dashes; d++) {
          const f = (d + 0.5) / dashes;
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 3.6), dashMat);
          dash.position.set(x1 + (x2 - x1) * f, 0.11, z1 + (z2 - z1) * f);
          dash.rotation.y = ang;
          group.add(dash);
        }
      }
    }
  }

  // 5. Real Neighborhood Buildings with Roblox Glass Window Facades!
  const palette = ["#fef3c7", "#e0f2fe", "#fde68a", "#e2e8f0", "#fecdd3", "#d1fae5", "#fed7aa", "#ddd6fe"];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
  const bMats = palette.map((hex) => new THREE.MeshStandardMaterial({ map: makeWindowTexture(hex), roughness: 0.55 }));

  data.buildings.forEach((b, idx) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const shape = new THREE.Shape();
    b.p.forEach(([x, z], i) => {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z);
    });
    shape.closePath();
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
    if (keepClearZones.some(([kx, kz, kr]) => Math.hypot(cx - kx, cz - kz) < kr)) return;

    const geo = new THREE.ExtrudeGeometry(shape, { depth: b.h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, [roofMat, bMats[idx % bMats.length]]);
    mesh.castShadow = idx % 2 === 0;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (Math.hypot(cx, cz) < 280) {
      colliders.push({ minX, maxX, minZ, maxZ, topY: b.h });
    }
  });

  // 6. Real Floating 3D Street & Neighborhood Landmark Signs!
  for (const lbl of data.labels ?? []) {
    const bg = lbl.k === "p" ? "rgba(6,78,59,0.9)" : lbl.k === "r" ? "rgba(30,58,138,0.9)" : "rgba(15,23,42,0.88)";
    const border = lbl.k === "p" ? "#4ade80" : lbl.k === "r" ? "#60a5fa" : "#facc15";
    const spr = makeLabelSprite(lbl.t, bg, border, lbl.k === "p" ? 11.5 : lbl.k === "r" ? 10 : 8.8);
    spr.position.set(lbl.x, lbl.k === "r" ? Math.max(lbl.y, 10.5) : lbl.y, lbl.z);
    group.add(spr);
  }

  // 7. Live AI Street Traffic (Yellow Peykan Taxis & Red Tehran BRT Buses / local traffic!)
  const brtMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const taxiMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const carColors = [0xf8fafc, 0x38bdf8, 0x22c55e, 0xf97316, 0x94a3b8];
  const maxCars = Math.min(18, driveableRoads.length * 2);
  for (let i = 0; i < maxCars; i++) {
    const pts = driveableRoads[i % driveableRoads.length];
    if (!pts || pts.length < 2) continue;
    const isBrt = isTehran && i % 5 === 0;
    const isTaxi = isTehran && !isBrt && i % 2 === 0;
    const cg = new THREE.Group();
    const len = isBrt ? 7.6 : 4.2, w = isBrt ? 2.4 : 2.0, h = isBrt ? 2.4 : 1.3;
    const mat = isBrt ? brtMat : isTaxi ? taxiMat : new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), mat);
    body.position.y = h * 0.5 + 0.3; body.castShadow = true;
    cg.add(body);
    if (!isBrt) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.7, len * 0.48), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }));
      top.position.y = h + 0.55;
      cg.add(top);
    } else {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.45, len + 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      stripe.position.y = 1.65;
      cg.add(stripe);
    }
    group.add(cg);
    aiCars.push({
      mesh: cg, pts,
      seg: Math.floor(Math.random() * (pts.length - 1)),
      t: Math.random(),
      dir: i % 2 === 0 ? 1 : -1,
      speed: isBrt ? 8.5 : 12 + (i % 4) * 2.2,
    });
  }

  // 8. Blocky Roblox Plane Trees around parks & avenues
  const trunkGeo = new THREE.BoxGeometry(0.85, 3.8, 0.85);
  const crownGeo = new THREE.BoxGeometry(3.8, 3.8, 3.8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
  for (let i = 0; i < 85; i++) {
    const ang = i * 2.39996;
    const rad = 22 + Math.sqrt(i / 85) * 190;
    const tx = Math.cos(ang) * rad, tz = Math.sin(ang) * rad;
    if (keepClearZones.some(([kx, kz, kr]) => Math.hypot(tx - kx, tz - kz) < kr)) continue;
    if (colliders.some((c) => tx > c.minX - 2 && tx < c.maxX + 2 && tz > c.minZ - 2 && tz < c.maxZ + 2)) continue;
    const trGrp = new THREE.Group();
    const tr = new THREE.Mesh(trunkGeo, trunkMat); tr.position.y = 1.9; tr.castShadow = true;
    const cr = new THREE.Mesh(crownGeo, i % 2 ? leafMat1 : leafMat2); cr.position.y = 4.8; cr.castShadow = true;
    trGrp.add(tr, cr);
    trGrp.position.set(tx, 0, tz);
    group.add(trGrp);
  }

  // 9. Horizon: Snow-Capped Alborz Mountains + Milad Tower when in Tehran!
  if (isTehran) {
    const mtnMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, flatShading: true });
    for (let i = -4; i <= 4; i++) {
      const h = 115 + Math.abs(Math.sin(i * 1.4)) * 95;
      const w = 130 + (Math.abs(i) % 3) * 35;
      const peak = new THREE.Group();
      const base = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), mtnMat);
      base.position.y = h * 0.5;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.435, h * 0.41, 5), snowMat);
      cap.position.y = h * 0.805;
      peak.add(base, cap);
      peak.position.set(i * 145, -2, -590 - Math.abs(i) * 28);
      group.add(peak);
    }

    const milad = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 155, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    shaft.position.y = 77;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(20, 14, 24, 12), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.35 }));
    head.position.y = 158;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(1, 3, 62, 6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    spire.position.y = 200;
    milad.add(shaft, head, spire);
    milad.position.set(-460, 0, 390);
    group.add(milad);
  }

  return { group, colliders, boats, aiCars };
}
