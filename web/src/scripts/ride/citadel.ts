/**
 * World 1: 🏰 Citadel Hill (Ghibli Grasslands & White Gothic Cathedral Megastructure)
 * Inspired by @thebuggeddev's "Video in. Game out." cycling world:
 * - Rolling sunlit sloping hillside + 16,000+ GPU-instanced waving anime grass blades
 * - Medieval stone fortress wall with crenellated watchtowers + sheer towering dark cliff casting dramatic shadows
 * - Colossal White Gothic Cathedral-Palace looming on the horizon (ride straight through its giant arch!)
 * - Flocking flapping white birds + pine ridges + golden wind-boost rings
 */
import * as THREE from "three";
import { CITADEL_BIKE_STYLE, type BikeRig, type RideAudio } from "./bike.ts";

export interface RideWorld {
  id: "citadel" | "wallcity";
  title: string;
  subtitle: string;
  group: THREE.Group;
  setupScene(scene: THREE.Scene, bike: BikeRig): void;
  reset(): void;
  update(
    dt: number,
    input: { fwd: number; steer: number; boost: boolean; hop: boolean; cinCam: boolean },
    bike: BikeRig,
    camera: THREE.PerspectiveCamera,
    audio: RideAudio,
  ): { speedKmh: number; boostRatio: number; progressText: string; speedLines: number; banner?: string };
}

function makeSkyDome(topHex: string, midHex: string, botHex: string): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 16; c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.45, midHex);
  g.addColorStop(0.72, botHex);
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(1400, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
}

function makeStoneWallTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#6c7f99";
  ctx.fillRect(0, 0, 256, 256);
  const rows = 10, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 28;
    for (let x = -32; x < 288; x += 56) {
      const shade = 104 + ((r * 17 + x * 7) % 34);
      ctx.fillStyle = `rgb(${shade - 6}, ${shade + 4}, ${shade + 22})`;
      ctx.fillRect(x + off + 2, r * rh + 2, 52, rh - 3);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x + off + 2, r * rh + 2, 52, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCliffTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#162033";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % 256;
    const y = (i * 89) % 256;
    const w = 10 + (i % 18);
    const h = 24 + (i % 48);
    ctx.fillStyle = i % 3 === 0 ? "#0c1322" : i % 3 === 1 ? "#243554" : "#334b73";
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCathedralTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#eef4ff";
  ctx.fillRect(0, 0, 256, 512);
  // Vertical Gothic stone ribs & tall arched lancet windows
  for (let x = 8; x < 256; x += 32) {
    ctx.fillStyle = "#cbd8f0";
    ctx.fillRect(x, 0, 5, 512);
    for (let y = 20; y < 490; y += 68) {
      ctx.fillStyle = "#93b4e8";
      ctx.beginPath();
      ctx.roundRect(x + 9, y, 16, 46, [10, 10, 0, 0]);
      ctx.fill();
      ctx.fillStyle = "#dbeafe";
      ctx.fillRect(x + 15, y + 6, 4, 38);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Analytical rolling Ghibli hillside height: slopes smoothly down toward -Z and climbs up toward the right castle wall (+X) */
function hillHeight(x: number, z: number): number {
  const downhill = z * 0.082; // descends gracefully toward -Z
  // Gentle valley bowl to left, steep green embankment climbing toward castle wall on right!
  const wallBank = x > 4 ? Math.pow((x - 4) * 0.16, 1.55) * 4.2 : 0;
  const leftSlope = x < -8 ? Math.max(-18, (x + 8) * 0.18) : 0;
  const undulation = Math.sin(z * 0.028 + x * 0.03) * 1.45 + Math.cos(z * 0.065) * 0.55;
  return downhill + wallBank + leftSlope + undulation;
}

/** Right fortress wall X curve (stays dramatically beside the rider's right side) */
function wallX(z: number): number {
  return 18.5 + Math.sin(z * 0.0085) * 5.5;
}

function buildWhiteCathedral(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    map: makeCathedralTexture(),
    color: 0xf8fbff,
    emissive: 0xbfdbfe,
    emissiveIntensity: 0.22,
    roughness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe2eeff,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.18,
    roughness: 0.5,
  });
  const archVoidMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });

  // Massive lower white citadel city terraces cascading down the base!
  for (let i = 0; i < 48; i++) {
    const spreadX = ((i * 37) % 240) - 120;
    const spreadZ = ((i * 23) % 90) - 20;
    const w = 12 + (i % 5) * 5;
    const h = 24 + (1 - Math.min(1, Math.abs(spreadX) / 130)) * 55 + (i % 4) * 12;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), i % 2 === 0 ? whiteMat : trimMat);
    b.position.set(spreadX, h * 0.5 - 6, spreadZ);
    g.add(b);
  }

  // Twin Colossal Gothic Cathedral Towers framing the giant central arch!
  for (const sx of [-42, 42]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(34, 215, 34), whiteMat);
    tower.position.set(sx, 105, 0);
    g.add(tower);

    // Corner pinnacles & Gothic spires on top of each tower
    for (const px of [-14, 14]) {
      for (const pz of [-14, 14]) {
        const pin = new THREE.Mesh(new THREE.ConeGeometry(4.5, 38, 6), trimMat);
        pin.position.set(sx + px, 230, pz);
        g.add(pin);
      }
    }
    // Tall slender outer needle spire
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 9, 175, 10), whiteMat);
    needle.position.set(sx * 1.72, 88, 12);
    const needleTip = new THREE.Mesh(new THREE.ConeGeometry(7.2, 58, 10), trimMat);
    needleTip.position.set(sx * 1.72, 204, 12);
    g.add(needle, needleTip);
  }

  // Colossal Central Sky-Bridge & Gothic Archway (soaring 140m above ground!)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(118, 42, 26), whiteMat);
  bridge.position.set(0, 165, 0);
  g.add(bridge);

  // Monumental Glowing Arch Ring inside the twin towers!
  const archOuter = new THREE.Mesh(new THREE.TorusGeometry(28, 6.5, 10, 28, Math.PI), trimMat);
  archOuter.position.set(0, 96, 13);
  g.add(archOuter);
  const archGlow = new THREE.Mesh(new THREE.CircleGeometry(24, 24, 0, Math.PI), archVoidMat);
  archGlow.position.set(0, 96, 10);
  g.add(archGlow);

  // Mid foreground round white watch-spire (iconic silhouette on the left of the cathedral!)
  const roundTower = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 140, 16), whiteMat);
  roundTower.position.set(-56, 70, 42);
  const roundCrown = new THREE.Mesh(new THREE.CylinderGeometry(18, 15, 12, 16), trimMat);
  roundCrown.position.set(-56, 142, 42);
  const roundDome = new THREE.Mesh(new THREE.ConeGeometry(16, 46, 16), trimMat);
  roundDome.position.set(-56, 170, 42);
  g.add(roundTower, roundCrown, roundDome);

  // Far-left cluster of razor-sharp white cathedral spires
  for (const [fx, fh] of [[-96, 155], [-115, 125], [88, 165], [108, 130]] as const) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6, fh, 8), whiteMat);
    s.position.set(fx, fh * 0.5, 22);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(4.5, 36, 8), trimMat);
    tip.position.set(fx, fh + 18, 22);
    g.add(s, tip);
  }

  return g;
}

export function createCitadelWorld(): RideWorld {
  const group = new THREE.Group();

  // 1. Ghibli Vivid Cobalt Daylight Sky Dome
  const sky = makeSkyDome("#1d4ed8", "#3b82f6", "#bae6fd");
  group.add(sky);

  // 2. Rolling Sunlit Green Hillside Mesh (X: -180..+90, Z: +80..-920)
  const segX = 72, segZ = 190;
  const W = 280, L = 1040;
  const terrainGeo = new THREE.PlaneGeometry(W, L, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(-35, 0, -420);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cSun = new THREE.Color("#8be02c");
  const cMid = new THREE.Color("#5ec423");
  const cPath = new THREE.Color("#a6db4d");
  const cDeep = new THREE.Color("#369422");
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = hillHeight(x, z);
    posAttr.setY(i, y);

    const pathCenter = Math.sin(z * 0.011) * 5.5;
    const distPath = Math.abs(x - pathCenter);
    if (distPath < 4.5) {
      tmpCol.copy(cPath).lerp(cSun, distPath / 4.5);
    } else {
      const wave = 0.5 + 0.5 * Math.sin(x * 0.09 + z * 0.06);
      tmpCol.copy(cMid).lerp(wave > 0.55 ? cSun : cDeep, Math.abs(wave - 0.5) * 1.5);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.0 }),
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 3. 16,500 GPU-Instanced Waving Anime Grass Blades!
  const bladeGeo = new THREE.PlaneGeometry(0.18, 0.72, 1, 2);
  bladeGeo.translate(0, 0.34, 0);
  // Taper tip to a sharp grass blade point
  const bPos = bladeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const by = bPos.getY(i);
    const taper = Math.max(0.05, 1 - (by / 0.72) * 0.95);
    bPos.setX(i, bPos.getX(i) * taper);
    bPos.setZ(i, by * by * 0.22); // graceful curved tip
  }
  bladeGeo.computeVertexNormals();

  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = "uniform float uTime;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vec4 wInst = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
       float sway = sin(uTime * 2.8 + wInst.x * 0.35 + wInst.z * 0.25) * 0.28 * position.y * position.y;
       transformed.x += sway;
       transformed.z += sway * 0.4;`,
    );
  };

  const GRASS_COUNT = 16500;
  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS_COUNT);
  grassInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const gCol = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < GRASS_COUNT * 2 && placed < GRASS_COUNT; i++) {
    const z = 45 - ((i * 7919) % 8200) * 0.1;
    const wx = wallX(z);
    // Concentrate lush grass right along the ride corridor (-26 to wallX-2)
    const u = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const x = -30 + u * (wx + 27);
    // Slightly thinner right down the tire track so the worn trail reads subtly!
    const pathC = Math.sin(z * 0.011) * 5.5;
    if (Math.abs(x - pathC) < 1.8 && i % 4 !== 0) continue;

    const y = hillHeight(x, z);
    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, (i * 2.39996) % (Math.PI * 2), 0);
    const sc = 0.7 + (i % 6) * 0.12;
    dummy.scale.set(sc, sc * (0.85 + (i % 4) * 0.12), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placed, dummy.matrix);

    const shade = (i % 11) / 10;
    gCol.setHSL(0.24 + shade * 0.055, 0.78, 0.42 + shade * 0.22);
    grassInst.setColorAt(placed, gCol);
    placed++;
  }
  grassInst.count = placed;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  group.add(grassInst);

  // 4. Colossal Medieval Stone Fortress Wall, Crenellated Watchtowers & Sheer Dark Cliff (Right Side!)
  const stoneTex = makeStoneWallTexture();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xdbeafe, roughness: 0.76 });
  const battlementMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const slitMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const cliffMat = new THREE.MeshStandardMaterial({ map: makeCliffTexture(), roughness: 0.92, flatShading: true });

  const wallSegStep = 26;
  for (let z = 60; z > -780; z -= wallSegStep) {
    const zNext = z - wallSegStep;
    const x1 = wallX(z), x2 = wallX(zNext);
    const y1 = hillHeight(x1, z), y2 = hillHeight(x2, zNext);
    const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5, mz = (z + zNext) * 0.5;
    const segLen = Math.hypot(x2 - x1, zNext - z);
    const ang = Math.atan2(x2 - x1, zNext - z);

    // Tall sunlit stone curtain wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 24, segLen + 1.5), stoneMat);
    wall.position.set(mx, my + 6, mz);
    wall.rotation.y = ang;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Merlons (crenellations along the top of the wall)
    for (let m = -2; m <= 2; m++) {
      const merl = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 2.6), battlementMat);
      const frac = 0.5 + m * 0.19;
      merl.position.set(x1 + (x2 - x1) * frac, y1 + (y2 - y1) * frac + 18.8, z + (zNext - z) * frac);
      merl.rotation.y = ang;
      merl.castShadow = true;
      group.add(merl);
    }

    // Iconic Round Watchtower Turret every segment — gleaming clearly in front of the cliff!
    const tGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 32, 16), stoneMat);
    shaft.position.y = 11;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 5.9, 4.2, 16), battlementMat);
    crown.position.y = 26.5;
    crown.castShadow = true;
    tGroup.add(shaft, crown);
    for (let k = 0; k < 10; k++) {
      const ka = (k / 10) * Math.PI * 2;
      const mb = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.3, 1.4), battlementMat);
      mb.position.set(Math.cos(ka) * 6.3, 29.5, Math.sin(ka) * 6.3);
      mb.rotation.y = -ka;
      tGroup.add(mb);
    }
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8, 0.5), slitMat);
    slit.position.set(-5.8, 17, 0);
    tGroup.add(slit);
    tGroup.position.set(x1 - 1.5, y1 - 3, z);
    group.add(tGroup);

    // Towering Sheer Dark Rock Cliff rising dramatically CLEANLY BEHIND the castle wall!
    const cliffH = 215 + Math.abs(Math.sin(z * 0.04)) * 55;
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(24, 29, cliffH, 7), cliffMat);
    cliff.scale.set(1.0, 1, 1.3);
    cliff.position.set(x1 + 44, y1 + cliffH * 0.44 - 8, z);
    cliff.rotation.y = z * 0.03;
    group.add(cliff);
  }

  // 5. Stylized Ghibli Pine Trees along the Left Ridge!
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
  const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  for (let i = 0; i < 65; i++) {
    const z = 30 - i * 12.5;
    const x = -38 - (i % 5) * 14 - Math.sin(i * 2.1) * 8;
    const y = hillHeight(x, z);
    const tree = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 4.5, 6), trunkMat);
    tr.position.y = 2.2;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9.5, 7), i % 2 ? pineMat : pineMat2);
    c1.position.y = 7.5; c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 7.5, 7), pineMat2);
    c2.position.y = 12.0; c2.castShadow = true;
    tree.add(tr, c1, c2);
    tree.position.set(x, y - 0.5, z);
    tree.scale.setScalar(0.85 + (i % 4) * 0.22);
    group.add(tree);
  }

  // 6. Distant Shimmering Blue Sea & Far Mountains on the Left Horizon
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshBasicMaterial({ color: 0x2563eb }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-500, -78, -500);
  group.add(sea);

  // 7. THE HERO LANDMARK: Colossal White Gothic Cathedral Megastructure Towering Over the Horizon!
  const cathedral = buildWhiteCathedral();
  cathedral.scale.setScalar(1.65);
  cathedral.position.set(-22, hillHeight(-22, -620) - 18, -620);
  group.add(cathedral);

  // 8. Flocking Flapping White Seagulls Soaring Beside the Fortress Wall!
  const birds: Array<{ g: THREE.Group; lw: THREE.Mesh; rw: THREE.Mesh; bx: number; by: number; bz: number; phase: number; r: number }> = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(1.1, 0.36);
  wingGeo.translate(0.55, 0, 0);
  for (let i = 0; i < 24; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat); lw.scale.x = -1;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    bg.add(lw, rw);
    const bz = -15 - i * 32;
    const bx = wallX(bz) - 6 + Math.sin(i * 1.9) * 14;
    const by = hillHeight(bx, bz) + 18 + (i % 5) * 6;
    bg.position.set(bx, by, bz);
    group.add(bg);
    birds.push({ g: bg, lw, rw, bx, by, bz, phase: i * 1.3, r: 6 + (i % 4) * 4 });
  }

  // 9. Golden Wind-Boost Rings along the Downhill Meadow!
  const rings: Array<{ mesh: THREE.Mesh; x: number; y: number; z: number; taken: boolean }> = [];
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.2 });
  for (let i = 0; i < 10; i++) {
    const rz = -55 - i * 70;
    const rx = Math.sin(rz * 0.011) * 6.5 + (i % 2 === 0 ? -2.5 : 3.0);
    const ry = hillHeight(rx, rz) + 2.4;
    const m = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 8, 24), ringMat);
    m.position.set(rx, ry, rz);
    group.add(m);
    rings.push({ mesh: m, x: rx, y: ry, z: rz, taken: false });
  }

  // --- World Simulation State ---
  let px = 0, py = hillHeight(0, 12), pz = 12;
  let speed = 15;
  let yaw = 0; // 0 = facing -Z straight toward the White Cathedral!
  let lean = 0;
  let vy = 0;
  let airborne = false;
  let boostEnergy = 1;
  let boostActive = 0;
  let ringsHit = 0;
  let laps = 0;
  let bannerText = "";
  let bannerTimer = 0;
  let snapCamera = true;
  let t = 0;

  const reset = () => {
    px = 0; pz = 12; py = hillHeight(0, 12);
    speed = 15; yaw = 0; lean = 0; vy = 0; airborne = false;
    boostEnergy = 1; boostActive = 0; ringsHit = 0; snapCamera = true;
    rings.forEach((r) => { r.taken = false; r.mesh.visible = true; });
  };

  const setupScene = (scene: THREE.Scene, bike: BikeRig) => {
    scene.background = new THREE.Color(0x2563eb);
    scene.fog = new THREE.FogExp2(0x93c5fd, 0.00075);
    bike.setStyle(CITADEL_BIKE_STYLE);
    reset();
  };

  const update: RideWorld["update"] = (dt, input, bike, camera, audio) => {
    t += dt;
    grassUniforms.uTime.value = t;
    if (bannerTimer > 0) bannerTimer -= dt;

    // Animate soaring white seagulls
    for (const b of birds) {
      const ang = t * 0.65 + b.phase;
      b.g.position.set(b.bx + Math.cos(ang) * b.r, b.by + Math.sin(t * 1.1 + b.phase) * 2.2, b.bz + Math.sin(ang) * b.r);
      b.g.rotation.y = -ang;
      const flap = Math.sin(t * 9.5 + b.phase) * 0.58;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    }

    // Smooth steering & responsive anime bicycle lean!
    const targetLean = input.steer;
    lean += (targetLean - lean) * Math.min(1, dt * 8.5);
    yaw -= lean * (1.28 - Math.min(0.4, speed * 0.008)) * dt;
    // Gently keep heading forward downhill so you never get lost facing backwards
    yaw = Math.max(-0.92, Math.min(0.92, yaw));

    // Boost + downhill gravity acceleration
    const boosting = input.boost && boostEnergy > 0.04;
    if (boosting) {
      boostEnergy = Math.max(0, boostEnergy - dt * 0.28);
      boostActive += (1 - boostActive) * Math.min(1, dt * 8);
    } else {
      boostEnergy = Math.min(1, boostEnergy + dt * 0.14);
      boostActive += (0 - boostActive) * Math.min(1, dt * 6);
    }

    const baseCruise = 18.5 + (input.fwd > 0 ? 7.5 : input.fwd < 0 ? -9 : 0) + boostActive * 14.5;
    speed += (baseCruise - speed) * Math.min(1, dt * 2.4);
    speed = Math.max(6, Math.min(44, speed));

    // Advance position along heading (yaw=0 -> -Z)
    px -= Math.sin(yaw) * speed * dt;
    pz -= Math.cos(yaw) * speed * dt;

    // Soft keep inside meadow & beside castle wall
    const maxRight = wallX(pz) - 5.2;
    if (px > maxRight) { px = maxRight; yaw = Math.max(0.05, yaw); }
    if (px < -34) { px = -34; yaw = Math.min(-0.05, yaw); }

    // Ground height & bunny-hop physics
    const gY = hillHeight(px, pz);
    if (input.hop && !airborne) {
      vy = 9.8 + speed * 0.1;
      airborne = true;
      audio.hop();
    }
    if (airborne) {
      vy -= 26 * dt;
      py += vy * dt;
      if (py <= gY) { py = gY; vy = 0; airborne = false; }
    } else {
      py = gY;
    }

    // Collect Golden Wind-Boost Rings
    for (const r of rings) {
      r.mesh.rotation.y += dt * 1.6;
      if (!r.taken && Math.hypot(px - r.x, pz - r.z) < 4.2) {
        r.taken = true;
        r.mesh.visible = false;
        ringsHit++;
        speed = Math.min(44, speed + 8);
        boostEnergy = Math.min(1, boostEnergy + 0.45);
        audio.ring();
        bannerText = `✨ WIND BOOST! (${ringsHit}/10 Rings)`;
        bannerTimer = 1.6;
      }
    }

    // Reached the Colossal White Cathedral Archway -> loop smoothly back to the crest!
    if (pz < -560) {
      laps++;
      pz = 18; px = 0; py = hillHeight(0, 18); yaw = 0; snapCamera = true;
      rings.forEach((r) => { r.taken = false; r.mesh.visible = true; });
      audio.ring();
      bannerText = `🏰 CATHEDRAL GATE REACHED! Lap ${laps + 1} · Keep Riding!`;
      bannerTimer = 2.6;
    }

    // Orient bicycle onto terrain slope!
    const aheadY = hillHeight(px - Math.sin(yaw) * 1.4, pz - Math.cos(yaw) * 1.4);
    const sideY = hillHeight(px + Math.cos(yaw) * 1.2, pz - Math.sin(yaw) * 1.2);
    const slopePitch = Math.atan2(aheadY - gY, 1.4);
    const slopeRoll = Math.atan2(sideY - gY, 1.2);

    bike.root.position.set(px, py, pz);
    bike.root.rotation.order = "YXZ";
    bike.root.rotation.y = yaw;
    bike.root.rotation.x = airborne ? 0.12 : slopePitch * 0.75;
    bike.root.rotation.z = slopeRoll * 0.35;
    bike.update(dt, speed, lean, lean, boostActive, airborne);

    // Ghibli Cinematic Chase Camera (crisp framing showing flowing red cape, castle turrets, cliff & giant white cathedral!)
    const camDist = input.cinCam ? 6.4 + boostActive * 1.0 : 5.4 + boostActive * 0.9;
    const camHeight = input.cinCam ? 2.45 : 2.7;
    const sideOff = input.cinCam ? -1.4 + Math.sin(t * 0.35) * 0.65 : -0.7;
    const goalX = px + Math.sin(yaw) * camDist + Math.cos(yaw) * sideOff;
    const goalZ = pz + Math.cos(yaw) * camDist - Math.sin(yaw) * sideOff;
    const goalY = Math.max(hillHeight(goalX, goalZ) + 1.65, py + camHeight);
    if (snapCamera) {
      camera.position.set(goalX, goalY, goalZ);
      snapCamera = false;
    } else {
      camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 8));
    }
    camera.lookAt(px - Math.sin(yaw) * 22 + 2.5, py + 3.2, pz - Math.cos(yaw) * 22);
    camera.rotation.z += -lean * 0.045; // subtle anime bank into turns!

    const targetFov = 58 + (speed - 14) * 0.45 + boostActive * 9;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    sky.position.set(px, py, pz);

    const distLeft = Math.max(0, Math.round(560 + pz));
    return {
      speedKmh: Math.round(speed * 2.4),
      boostRatio: boostEnergy,
      progressText: `🏰 ${distLeft}m to Cathedral · ✨ ${ringsHit}/10`,
      speedLines: Math.max(0, (speed - 24) / 18),
      banner: bannerTimer > 0 ? bannerText : undefined,
    };
  };

  return {
    id: "citadel",
    title: "🏰 Citadel Hill",
    subtitle: "Ghibli Grasslands & White Cathedral",
    group,
    setupScene,
    reset,
    update,
  };
}
