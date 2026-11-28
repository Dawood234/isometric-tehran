/**
 * Real-Neighborhood 3D Environment Builder (Three.js)
 * Turns Mellat Park & Valiasr Street — OR ANY neighborhood on Earth — into a living 3D world:
 * - Real OSM buildings with Day + Golden-Hour Glowing Window facades
 * - Real Parks with 6,500+ GPU-instanced waving anime grass blades
 * - Automatic Real Rooftop Sky-Bridges connecting the neighborhood's actual tallest buildings!
 * - Real asphalt streets with curbs, dashed lanes, bilingual street signs & live AI traffic
 * - Mellat Lake boats, flocking white birds, Ghibli trees & Tehran's Alborz Mountains + Milad Tower
 */
import * as THREE from "three";
import type { AvatarColors } from "./types.ts";

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  cx: number;
  cz: number;
}

export interface SkyBridge {
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  halfW: number;
}

export interface NeighborhoodRing {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  cooldown: number;
  kind: "street" | "rooftop";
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

export interface Bird3D {
  g: THREE.Group;
  lw: THREE.Mesh;
  rw: THREE.Mesh;
  bx: number;
  by: number;
  bz: number;
  phase: number;
  r: number;
}

export interface BuiltNeighborhood {
  group: THREE.Group;
  colliders: BoxCollider[];
  skyBridges: SkyBridge[];
  rings: NeighborhoodRing[];
  boats: THREE.Group[];
  aiCars: AiCar[];
  birds: Bird3D[];
  windowMats: THREE.MeshStandardMaterial[];
  grassUniforms: { uTime: { value: number } };
  streetSpawn: { x: number; y: number; z: number; yaw: number };
  rooftopSpawn: { x: number; y: number; z: number; yaw: number };
}

/** Crisp 3D floating bilingual street / landmark sign sprite */
export function makeLabelSprite(text: string, bg = "rgba(15,23,42,0.88)", border = "#38bdf8", scale = 8.5): THREE.Sprite {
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
  hatGroup: THREE.Group;
  setColors(colors: AvatarColors): void;
}

/** Clean R6-inspired blocky Roblox avatar for walking & jumping across the real neighborhood */
export function buildRobloxAvatar(colors: AvatarColors): AvatarRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: colors.skin, roughness: 0.45 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: colors.shirt, roughness: 0.42 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: colors.pants, roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.08, 0.58), shirtMat);
  torso.position.y = 1.56;
  torso.castShadow = true;
  body.add(torso);

  const faceMat = new THREE.MeshStandardMaterial({ map: makeSmileFaceTexture(colors.skin), roughness: 0.4 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat]);
  head.position.y = 2.5;
  head.castShadow = true;
  body.add(head);

  const hatGroup = new THREE.Group();
  hatGroup.position.y = 2.5;
  body.add(hatGroup);

  const makeLimb = (w: number, h: number, d: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.y = -h * 0.5;
    m.castShadow = true;
    g.add(m);
    return g;
  };
  const leftArm = makeLimb(0.42, 0.98, 0.44, skinMat);
  leftArm.position.set(-0.76, 2.04, 0);
  const rightArm = makeLimb(0.42, 0.98, 0.44, skinMat);
  rightArm.position.set(0.76, 2.04, 0);
  body.add(leftArm, rightArm);

  const leftLeg = makeLimb(0.46, 1.0, 0.5, pantsMat);
  leftLeg.position.set(-0.27, 1.0, 0);
  const rightLeg = makeLimb(0.46, 1.0, 0.5, pantsMat);
  rightLeg.position.set(0.27, 1.0, 0);
  body.add(leftLeg, rightLeg);

  const rebuildHat = (hat: AvatarColors["hat"]) => {
    while (hatGroup.children.length) hatGroup.remove(hatGroup.children[0]);
    if (hat === "cap") {
      const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.25, 0.84), capMat);
      top.position.y = 0.43;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 0.42), capMat);
      brim.position.set(0, 0.31, 0.48);
      hatGroup.add(top, brim);
    } else if (hat === "crown") {
      const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.25, emissive: 0x854d0e, emissiveIntensity: 0.35 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.2, 0.82), gold);
      base.position.y = 0.44;
      hatGroup.add(base);
      for (const [px, pz] of [[-0.31, 0.31], [0, 0.31], [0.31, 0.31], [-0.31, -0.31], [0.31, -0.31]]) {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.15), gold);
        spike.position.set(px, 0.61, pz);
        hatGroup.add(spike);
      }
    } else if (hat === "headphones") {
      const mat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.5 });
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.13, 0.2), mat);
      band.position.y = 0.44;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.34), mat); l.position.set(-0.46, 0.05, 0);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.34), mat); r.position.set(0.46, 0.05, 0);
      hatGroup.add(band, l, r);
    } else if (hat === "shades") {
      const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.1 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.15), dark);
      bar.position.set(0, 0.08, 0.39);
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

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, hatGroup, setColors };
}

/** Classic Yellow Tehran Peykan Taxi (facing +Z) */
export function buildRobloxCar(supercar = false): THREE.Group {
  const g = new THREE.Group();
  const bodyCol = supercar ? 0xef4444 : 0xfacc15;
  const mat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.28, metalness: 0.18 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.35 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.8, 4.6), mat);
  chassis.position.y = 0.8;
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.82, 2.3), glass);
  cabin.position.set(0, 1.56, -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.36), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.75 }));
  sign.position.set(0, 2.1, -0.12);
  g.add(sign);

  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  for (const sx of [-0.75, 0.75]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.1), hlMat); hl.position.set(sx, 0.85, 2.31);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.1), tlMat); tl.position.set(sx, 0.85, -2.31);
    g.add(hl, tl);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.38, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.18, 1.4], [1.18, 1.4], [-1.18, -1.4], [1.18, -1.4]]) {
    const w = new THREE.Mesh(wheelGeo, dark);
    w.position.set(wx, 0.46, wz);
    w.castShadow = true;
    g.add(w);
  }
  return g;
}

/** Dual Architectural Facade Texture Pair (Daylight base + Warm Golden-Hour Glowing Emissive Windows!) */
const facadeCache = new Map<string, { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture }>();
function makeFacadeTextures(wallHex: string, seed: number): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const key = `${wallHex}:${seed}`;
  const hit = facadeCache.get(key);
  if (hit) return hit;

  const base = document.createElement("canvas");
  base.width = 256; base.height = 256;
  const ctx = base.getContext("2d")!;

  const em = document.createElement("canvas");
  em.width = 256; em.height = 256;
  const ectx = em.getContext("2d")!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 256);
  ectx.fillStyle = "#000000";
  ectx.fillRect(0, 0, 256, 256);

  // Subtle architectural floor slab cornices
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = "rgba(15,23,42,0.14)";
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, y + 3, 256, 2);
  }

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const wx = col * 32 + 5;
      const wy = row * 32 + 7;
      const hash = Math.sin(row * 29.1 + col * 17.7 + seed * 11.3) * 43758.5453;
      const lit = (hash - Math.floor(hash)) > 0.28;

      // Window frame
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      ctx.fillRect(wx - 1, wy - 1, 22, 20);
      // Daylight blue-sky reflection glass
      ctx.fillStyle = lit ? "#60a5fa" : "#334155";
      ctx.fillRect(wx, wy, 20, 18);
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(wx + 2, wy + 2, 16, 4);

      // Warm golden-amber emissive window glow for Sunset & Night!
      if (lit) {
        ectx.fillStyle = (row + col) % 3 === 0 ? "#fffbeb" : (row + col) % 2 === 0 ? "#fef08a" : "#fdba74";
        ectx.fillRect(wx, wy, 20, 18);
      }
    }
  }

  const map = new THREE.CanvasTexture(base);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.085, 0.085);
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(em);
  emissiveMap.wrapS = THREE.RepeatWrapping; emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(0.085, 0.085);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const out = { map, emissiveMap };
  facadeCache.set(key, out);
  return out;
}

function pointInPoly(x: number, z: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1, dz = z2 - z1;
  const lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

/** Build the complete real-world 3D neighborhood (Mellat Park OR ANY spot on Earth!) */
export function buildNeighborhoodWorld(scene: THREE.Scene, data: MellatCityData): BuiltNeighborhood {
  const group = new THREE.Group();
  scene.add(group);

  const colliders: BoxCollider[] = [];
  const skyBridges: SkyBridge[] = [];
  const rings: NeighborhoodRing[] = [];
  const boats: THREE.Group[] = [];
  const aiCars: AiCar[] = [];
  const birds: Bird3D[] = [];
  const windowMats: THREE.MeshStandardMaterial[] = [];

  const isTehran = Math.hypot(data.center[0] - 35.75, data.center[1] - 51.40) < 0.35;

  // 1. Clean City Ground Plane (warm sunlit sidewalk travertine so asphalt roads & green parks pop!)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.92 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Real Parks (Lush Ghibli Sunlit Green Lawns — e.g. Real Mellat Park!)
  const parkMat = new THREE.MeshStandardMaterial({ color: 0x58bf26, roughness: 0.88 });
  const parkBoxes: Array<{ poly: Array<[number, number]>; minX: number; maxX: number; minZ: number; maxZ: number; area: number }> = [];
  for (const pts of data.parks) {
    if (pts.length < 3) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const shape = new THREE.Shape();
    pts.forEach(([x, z], i) => {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z);
    });
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), parkMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.03;
    mesh.receiveShadow = true;
    group.add(mesh);
    const area = (maxX - minX) * (maxZ - minZ);
    if (area > 80) parkBoxes.push({ poly: pts, minX, maxX, minZ, maxZ, area });
  }

  // 3. Real Lakes, Ponds & Rivers (Turquoise shimmering water + gentle pedal boats!)
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.14, metalness: 0.28, transparent: true, opacity: 0.9 });
  for (const pts of data.waters) {
    if (pts.length < 3) continue;
    const shape = new THREE.Shape();
    pts.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), waterMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.08;
    group.add(mesh);

    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    if (Math.hypot(cx, cz) < 280) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 3.4), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 2.0), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      canopy.position.y = 1.3;
      boat.add(hull, canopy);
      boat.position.set(cx, 0.3, cz);
      boat.userData = { cx, cz, phase: boats.length * 1.7 };
      group.add(boat);
      boats.push(boat);
    }
  }

  // 4. Real Streets with Asphalt, Sidewalk Curbs & White Dashed Lane Markings!
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.78 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xebd29a, roughness: 0.86 });
  const driveableRoads: Array<Array<[number, number]>> = [];
  const mainSegments: Array<[number, number, number, number, number]> = []; // x1,z1,x2,z2,w

  for (const r of data.roads) {
    const isPath = r.k === "path";
    const mat = isPath ? pathMat : roadMat;
    if (!isPath && r.w >= 8 && r.p.length >= 2) driveableRoads.push(r.p);
    for (let i = 0; i < r.p.length - 1; i++) {
      const [x1, z1] = r.p[i], [x2, z2] = r.p[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1) continue;
      if (!isPath && r.w >= 7) mainSegments.push([x1, z1, x2, z2, r.w]);
      const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5;
      const ang = Math.atan2(x2 - x1, z2 - z1);

      if (!isPath && r.w >= 8) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(r.w + 2.4, 0.05, len + r.w * 0.4), curbMat);
        curb.position.set(mx, 0.025, mz); curb.rotation.y = ang; curb.receiveShadow = true;
        group.add(curb);
      }
      const seg = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.08, len + r.w * 0.35), mat);
      seg.position.set(mx, isPath ? 0.045 : 0.06, mz);
      seg.rotation.y = ang;
      seg.receiveShadow = true;
      group.add(seg);

      if (!isPath && r.w >= 9 && len > 8) {
        const dashes = Math.min(8, Math.floor(len / 9));
        for (let d = 0; d < dashes; d++) {
          const f = (d + 0.5) / dashes;
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 3.6), dashMat);
          dash.position.set(x1 + (x2 - x1) * f, 0.11, z1 + (z2 - z1) * f);
          dash.rotation.y = ang;
          group.add(dash);
        }
      }
    }
  }

  // 5. Real Neighborhood Buildings (Travertine / Sandstone / Modern Tehran & Global Towers with Glowing Windows!)
  const palette = ["#f3e3c9", "#e5d4be", "#dce6f2", "#ebd5ba", "#d9e2ec", "#f2dcc4", "#cedbe8", "#e8d6c3"];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  palette.forEach((hex, idx) => {
    const texs = makeFacadeTextures(hex, idx);
    windowMats.push(new THREE.MeshStandardMaterial({
      map: texs.map,
      emissiveMap: texs.emissiveMap,
      emissive: new THREE.Color(0xffb85c),
      emissiveIntensity: 0.08, // boosted dramatically in Sunset & Night!
      roughness: 0.58,
    }));
  });

  data.buildings.forEach((b, idx) => {
    if (b.p.length < 3) return;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const shape = new THREE.Shape();
    b.p.forEach(([x, z], i) => {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z);
    });
    shape.closePath();
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
    // Slight height boost on tall towers so rooftop cycling feels truly dramatic & skyline-scale!
    const h = b.h >= 18 ? Math.min(82, b.h * 1.25) : b.h;

    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, [roofMat, windowMats[idx % windowMats.length]]);
    mesh.castShadow = idx % 2 === 0;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (Math.hypot(cx, cz) < 310) {
      colliders.push({ minX, maxX, minZ, maxZ, topY: h, cx, cz });
    }
  });

  // 6. GPU-Instanced Waving Anime Grass Blades Strictly Inside REAL Park Polygons (e.g. Real Mellat Park!)
  const grassUniforms = { uTime: { value: 0 } };
  const bladeGeo = new THREE.PlaneGeometry(0.18, 0.68, 1, 2);
  bladeGeo.translate(0, 0.32, 0);
  const bPos = bladeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const by = bPos.getY(i);
    bPos.setX(i, bPos.getX(i) * Math.max(0.06, 1 - (by / 0.68) * 0.94));
    bPos.setZ(i, by * by * 0.2);
  }
  bladeGeo.computeVertexNormals();
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = "uniform float uTime;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vec4 wInst = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
       float sway = sin(uTime * 2.8 + wInst.x * 0.32 + wInst.z * 0.24) * 0.26 * position.y * position.y;
       transformed.x += sway;
       transformed.z += sway * 0.35;`,
    );
  };

  if (parkBoxes.length > 0) {
    const MAX_GRASS = 11000;
    const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, MAX_GRASS);
    const dummy = new THREE.Object3D();
    const gCol = new THREE.Color();
    let placed = 0;
    const totalArea = parkBoxes.reduce((s, p) => s + Math.min(p.area, 60000), 0) || 1;

    for (const pb of parkBoxes) {
      const quota = Math.max(120, Math.floor((Math.min(pb.area, 60000) / totalArea) * MAX_GRASS));
      const cMinX = Math.max(-240, pb.minX), cMaxX = Math.min(240, pb.maxX);
      const cMinZ = Math.max(-240, pb.minZ), cMaxZ = Math.min(240, pb.maxZ);
      if (cMaxX <= cMinX || cMaxZ <= cMinZ) continue;
      let tries = 0, added = 0;
      while (added < quota && tries < quota * 4 && placed < MAX_GRASS) {
        tries++;
        const s1 = ((Math.sin((placed + tries) * 12.9898) * 43758.5453) % 1 + 1) % 1;
        const s2 = ((Math.sin((placed + tries) * 78.233) * 43758.5453) % 1 + 1) % 1;
        const gx = cMinX + s1 * (cMaxX - cMinX);
        const gz = cMinZ + s2 * (cMaxZ - cMinZ);
        if (!pointInPoly(gx, gz, pb.poly)) continue;
        // Skip water ponds & paved roads inside parks
        if (data.waters.some((w) => w.length >= 3 && pointInPoly(gx, gz, w))) continue;
        if (colliders.some((c) => gx > c.minX - 1 && gx < c.maxX + 1 && gz > c.minZ - 1 && gz < c.maxZ + 1)) continue;

        dummy.position.set(gx, 0.03, gz);
        dummy.rotation.set(0, ((placed * 2.39996) % (Math.PI * 2)), 0);
        const sc = 0.72 + (placed % 6) * 0.14;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        grassInst.setMatrixAt(placed, dummy.matrix);

        const shade = (placed % 10) / 9;
        gCol.setHSL(0.24 + shade * 0.055, 0.76, 0.40 + shade * 0.22);
        grassInst.setColorAt(placed, gCol);
        placed++; added++;
      }
    }
    grassInst.count = placed;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    group.add(grassInst);
  }

  // 7. AUTOMATIC REAL ROOFTOP SKY-BRIDGES & WALL LEDGES (Connects the REAL Neighborhood Buildings!)
  const tallBuildings = colliders
    .filter((b) => b.topY >= 7 && (b.maxX - b.minX) >= 6 && (b.maxZ - b.minZ) >= 6 && Math.hypot(b.cx, b.cz) < 205)
    .sort((a, b) => Math.hypot(a.cx, a.cz) - Math.hypot(b.cx, b.cz))
    .slice(0, 48);

  const deckMat = new THREE.MeshStandardMaterial({ color: 0xc8a98e, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.4 });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.4 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85, metalness: 0.5, roughness: 0.2 });

  const tour: BoxCollider[] = [];
  if (tallBuildings.length >= 2) {
    // Pick starting tall rooftop closest to center (preferring buildings 16m+ tall with scenic street views!)
    const pool = [...tallBuildings];
    pool.sort((a, b) => (Math.hypot(a.cx, a.cz) - Math.min(28, a.topY)) - (Math.hypot(b.cx, b.cz) - Math.min(28, b.topY)));
    let cur = pool.shift()!;
    tour.push(cur);

    while (tour.length < 13 && pool.length > 0) {
      let bestIdx = -1, bestScore = Infinity;
      for (const maxDh of [12, 34]) {
        for (let i = 0; i < pool.length; i++) {
          const cand = pool[i];
          const d = Math.hypot(cand.cx - cur.cx, cand.cz - cur.cz);
          const dh = Math.abs(cand.topY - cur.topY);
          if (d < 16 || d > 95 || dh > maxDh) continue;
          const score = d + dh * 2.8;
          if (score < bestScore) { bestScore = score; bestIdx = i; }
        }
        if (bestIdx !== -1) break;
      }
      if (bestIdx === -1) break;
      cur = pool.splice(bestIdx, 1)[0];
      tour.push(cur);
    }

    // Connect each consecutive pair of real rooftops with a sleek concrete & glowing golden sky-bridge!
    const buildBridge = (a: BoxCollider, b: BoxCollider) => {
      const dx = b.cx - a.cx, dz = b.cz - a.cz;
      const horiz = Math.hypot(dx, dz) || 1;
      const dy = b.topY - a.topY;
      const len3d = Math.hypot(horiz, dy);
      const halfW = 1.8;

      const bg = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.45, len3d + 1.4), deckMat);
      deck.position.y = -0.22;
      deck.castShadow = true; deck.receiveShadow = true;
      bg.add(deck);

      // Glowing golden edge rails on both sides (iconic Lemomo sky-bridge look!)
      for (const sx of [-halfW + 0.1, halfW - 0.1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, len3d + 1.2), trimMat);
        rail.position.set(sx, 0.08, 0);
        bg.add(rail);
      }
      // Steel truss keel underneath + glowing lanterns every 14m!
      const keel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.4, len3d), trussMat);
      keel.position.set(0, -1.1, 0);
      bg.add(keel);

      const lamps = Math.max(1, Math.floor(len3d / 16));
      for (let k = 1; k <= lamps; k++) {
        const lz = -len3d * 0.5 + (k / (lamps + 1)) * len3d;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), trussMat);
        post.position.set(-halfW + 0.12, 1.1, lz);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), lampMat);
        bulb.position.set(-halfW + 0.12, 2.3, lz);
        bg.add(post, bulb);
      }

      const mx = (a.cx + b.cx) * 0.5, my = (a.topY + b.topY) * 0.5, mz = (a.cz + b.cz) * 0.5;
      bg.position.set(mx, my, mz);
      bg.lookAt(b.cx, b.topY, b.cz);
      group.add(bg);

      skyBridges.push({ x1: a.cx, y1: a.topY, z1: a.cz, x2: b.cx, y2: b.topY, z2: b.cz, halfW });

      // Add a glowing Golden Ring right over the middle of the sky-bridge!
      if (rings.length < 14) {
        const rm = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.24, 8, 22), ringMat);
        rm.position.set(mx, my + 2.1, mz);
        rm.lookAt(b.cx, b.topY + 2.1, b.cz);
        group.add(rm);
        rings.push({ mesh: rm, x: mx, y: my + 2.1, z: mz, cooldown: 0, kind: "rooftop" });
      }
    };

    for (let i = 0; i < tour.length - 1; i++) buildBridge(tour[i], tour[i + 1]);
    // Close the loop if last rooftop is reasonably close to first!
    if (tour.length >= 4) {
      const dClose = Math.hypot(tour[tour.length - 1].cx - tour[0].cx, tour[tour.length - 1].cz - tour[0].cz);
      if (dClose < 88 && Math.abs(tour[tour.length - 1].topY - tour[0].topY) < 22) {
        buildBridge(tour[tour.length - 1], tour[0]);
      }
    }
  }

  // 8. Street-Level Golden Exploration Rings Placed Along REAL Streets & Parks!
  const placedStreetRings: Array<[number, number]> = [];
  for (let i = 0; i < mainSegments.length && placedStreetRings.length < 8; i += Math.max(1, Math.floor(mainSegments.length / 10))) {
    const [x1, z1, x2, z2] = mainSegments[i];
    const rx = (x1 + x2) * 0.5, rz = (z1 + z2) * 0.5;
    if (Math.hypot(rx, rz) > 195 || Math.hypot(rx, rz) < 18) continue;
    if (placedStreetRings.some(([px, pz]) => Math.hypot(px - rx, pz - rz) < 34)) continue;
    placedStreetRings.push([rx, rz]);
    const rm = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.26, 8, 22), ringMat);
    rm.position.set(rx, 2.3, rz);
    group.add(rm);
    rings.push({ mesh: rm, x: rx, y: 2.3, z: rz, cooldown: 0, kind: "street" });
  }

  // 9. Real Floating Bilingual 3D Street & Neighborhood Landmark Signs!
  for (const lbl of data.labels ?? []) {
    const bg = lbl.k === "p" ? "rgba(6,78,59,0.88)" : lbl.k === "r" ? "rgba(30,58,138,0.88)" : "rgba(15,23,42,0.85)";
    const border = lbl.k === "p" ? "#4ade80" : lbl.k === "r" ? "#60a5fa" : "#facc15";
    const spr = makeLabelSprite(lbl.t, bg, border, lbl.k === "p" ? 11.5 : lbl.k === "r" ? 9.5 : 8.5);
    spr.position.set(lbl.x, lbl.k === "r" ? Math.max(lbl.y, 9.5) : lbl.y, lbl.z);
    group.add(spr);
  }

  // 10. Live AI Street Traffic (Yellow Peykan Taxis & Red Tehran BRT Buses / Local Traffic!)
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
    const len = isBrt ? 7.4 : 4.1, w = isBrt ? 2.3 : 1.9, h = isBrt ? 2.3 : 1.25;
    const mat = isBrt ? brtMat : isTaxi ? taxiMat : new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), mat);
    body.position.y = h * 0.5 + 0.28; body.castShadow = true;
    cg.add(body);
    if (!isBrt) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.65, len * 0.48), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }));
      top.position.y = h + 0.5;
      cg.add(top);
    } else {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.42, len + 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      stripe.position.y = 1.6;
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

  // 11. Stylized Ghibli Plane & Cypress Trees (Inside Parks & Beside Avenues — NEVER inside roads/buildings!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1e8e3e, roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  for (let i = 0; i < 120; i++) {
    const ang = i * 2.39996;
    const rad = 18 + Math.sqrt(i / 120) * 205;
    const tx = Math.cos(ang) * rad, tz = Math.sin(ang) * rad;
    if (colliders.some((c) => tx > c.minX - 2.5 && tx < c.maxX + 2.5 && tz > c.minZ - 2.5 && tz < c.maxZ + 2.5)) continue;
    if (mainSegments.some(([x1, z1, x2, z2, rw]) => distToSegment(tx, tz, x1, z1, x2, z2) < rw * 0.65 + 2.2)) continue;
    if (data.waters.some((w) => w.length >= 3 && pointInPoly(tx, tz, w))) continue;

    const trGrp = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 3.8, 6), trunkMat); tr.position.y = 1.9; tr.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 7), i % 2 ? leafMat1 : leafMat2); c1.position.y = 5.4; c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.0, 7), leafMat2); c2.position.y = 7.9; c2.castShadow = true;
    trGrp.add(tr, c1, c2);
    trGrp.position.set(tx, 0, tz);
    trGrp.scale.setScalar(0.8 + (i % 4) * 0.16);
    group.add(trGrp);
  }

  // 12. Flocking Animated White Birds Soaring High Above the Neighborhood!
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(1.0, 0.34);
  wingGeo.translate(0.5, 0, 0);
  for (let i = 0; i < 18; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat); lw.scale.x = -1;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    bg.add(lw, rw);
    const ang = i * 1.7;
    const bx = Math.cos(ang) * (25 + (i % 6) * 24);
    const bz = Math.sin(ang) * (25 + (i % 5) * 26);
    const by = 34 + (i % 5) * 9;
    bg.position.set(bx, by, bz);
    group.add(bg);
    birds.push({ g: bg, lw, rw, bx, by, bz, phase: i * 1.1, r: 10 + (i % 4) * 6 });
  }

  // 13. Tehran Horizon: Snow-Capped Alborz Mountains + Milad Tower!
  if (isTehran) {
    const mtnMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, flatShading: true });
    for (let i = -4; i <= 4; i++) {
      const h = 135 + Math.abs(Math.sin(i * 1.4)) * 105;
      const w = 145 + (Math.abs(i) % 3) * 38;
      const peak = new THREE.Group();
      const base = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), mtnMat);
      base.position.y = h * 0.5;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.435, h * 0.41, 5), snowMat);
      cap.position.y = h * 0.805;
      peak.add(base, cap);
      peak.position.set(i * 155, -2, -620 - Math.abs(i) * 28);
      group.add(peak);
    }

    const milad = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 165, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    shaft.position.y = 82;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(21, 15, 25, 12), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.45 }));
    head.position.y = 166;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(1, 3, 66, 6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    spire.position.y = 210;
    milad.add(shaft, head, spire);
    milad.position.set(-460, 0, 390);
    group.add(milad);
  }

  // Compute safe Street Spawn (right on the closest real street/park entrance, guaranteed clear of buildings!)
  let streetSpawn = { x: 0, y: 0.2, z: 6, yaw: Math.PI };
  if (mainSegments.length > 0) {
    let bestSeg = mainSegments[0], bestD = Infinity;
    for (const s of mainSegments) {
      const mx = (s[0] + s[2]) * 0.5, mz = (s[1] + s[3]) * 0.5;
      const d = Math.hypot(mx, mz);
      if (d < bestD) { bestD = d; bestSeg = s; }
    }
    const mx = (bestSeg[0] + bestSeg[2]) * 0.5, mz = (bestSeg[1] + bestSeg[3]) * 0.5;
    const roadYaw = Math.atan2(bestSeg[2] - bestSeg[0], bestSeg[3] - bestSeg[1]);
    streetSpawn = { x: mx, y: 0.2, z: mz, yaw: roadYaw };
  }
  // Ensure streetSpawn is not inside any building collider
  if (colliders.some((c) => streetSpawn.x > c.minX - 1.5 && streetSpawn.x < c.maxX + 1.5 && streetSpawn.z > c.minZ - 1.5 && streetSpawn.z < c.maxZ + 1.5)) {
    streetSpawn = { x: 0, y: 0.2, z: 0, yaw: Math.PI };
  }

  // Compute Rooftop Sky-Course Spawn (right on Tower 0 aimed straight down Sky-Bridge 0!)
  let rooftopSpawn = { ...streetSpawn };
  if (tour.length >= 2) {
    const a = tour[0], b = tour[1];
    rooftopSpawn = {
      x: a.cx,
      y: a.topY + 0.3,
      z: a.cz,
      yaw: Math.atan2(b.cx - a.cx, b.cz - a.cz),
    };
  }

  return { group, colliders, skyBridges, rings, boats, aiCars, birds, windowMats, grassUniforms, streetSpawn, rooftopSpawn };
}
