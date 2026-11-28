/**
 * World 2: 🌆 Giant Wall City (Golden-Hour 950m Skyscraper Ledge Cycling)
 * Inspired by @lemomo_ai's "骑行挑战 8 - 巨墙之城":
 * - Colossal 500m+ sunset megastructure canyon with glowing golden skyscraper window walls & sprawling city far below
 * - Razor-thin 2.6m concrete wall ledges, overhead stone portal frames, warm glowing wall sconces & planters
 * - Dizzying open-air Sky-Bridge crossing the abyss with automatic cinematic camera sweep!
 * - Sweeping curved skyscraper balcony, cross-canyon cables & blistering anime speed-line sprint!
 */
import * as THREE from "three";
import { WALLCITY_BIKE_STYLE, type BikeRig, type RideAudio } from "./bike.ts";
import type { RideWorld } from "./citadel.ts";

function makeSunsetSkyDome(): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 16; c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "#3b1d5e");
  g.addColorStop(0.32, "#7c3b6e");
  g.addColorStop(0.52, "#db6b5c");
  g.addColorStop(0.68, "#fb923c");
  g.addColorStop(0.80, "#fde047");
  g.addColorStop(1.0, "#f59e0b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(1500, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
}

/** High-density glowing golden skyscraper window matrix (iconic Lemomo mega-tower look!) */
function makeGlowingSkyscraperTexture(warmth = 1): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = warmth > 0.5 ? "#8b6359" : "#6c5261";
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal concrete floor slabs every 32px
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = "#5b3f44";
    ctx.fillRect(0, y, 512, 5);
    ctx.fillStyle = "rgba(255,214,165,0.28)";
    ctx.fillRect(0, y + 5, 512, 3);
  }
  // Dense horizontal office/apartment window bands (cluster lit + unlit organically!)
  for (let row = 0; row < 16; row++) {
    const wy = row * 32 + 9;
    let litRun = 0;
    for (let col = 0; col < 32; col++) {
      if (litRun <= 0) {
        const h = Math.sin(row * 31.7 + col * 17.3 + warmth * 9) * 43758.54;
        litRun = ((h - Math.floor(h)) > 0.36) ? (2 + (col + row) % 5) : -(1 + (col % 3));
      }
      const isLit = litRun > 0;
      litRun += isLit ? -1 : 1;
      const wx = col * 16 + 2;
      if (isLit) {
        ctx.fillStyle = (row + col) % 4 === 0 ? "#fffbeb" : (row + col) % 3 === 0 ? "#fef08a" : "#fdba74";
      } else {
        ctx.fillStyle = "#3f2e3e";
      }
      ctx.fillRect(wx, wy, 12, 18);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Classical warm sandstone mega-wall facade with arched glowing windows & cornices (Left Giant Wall) */
function makeClassicalWallTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c9967a";
  ctx.fillRect(0, 0, 512, 512);

  // Monumental stone coursing & recessed arches
  for (let row = 0; row < 8; row++) {
    const ry = row * 64;
    ctx.fillStyle = "#9c6d59";
    ctx.fillRect(0, ry, 512, 6);
    ctx.fillStyle = "#e6b89c";
    ctx.fillRect(0, ry + 6, 512, 4);

    for (let col = 0; col < 8; col++) {
      const cx = col * 64 + 14;
      const lit = ((row * 7 + col * 13) % 5) !== 0;
      // Arched window recess
      ctx.fillStyle = "#7a5248";
      ctx.beginPath();
      ctx.roundRect(cx - 3, ry + 14, 42, 44, [20, 20, 2, 2]);
      ctx.fill();
      // Glowing warm interior glass
      ctx.fillStyle = lit ? ((row + col) % 2 ? "#fef08a" : "#fed7aa") : "#46313a";
      ctx.beginPath();
      ctx.roundRect(cx + 2, ry + 18, 32, 38, [16, 16, 0, 0]);
      ctx.fill();
      // Mullion crossbars
      ctx.fillStyle = "#7a5248";
      ctx.fillRect(cx + 16, ry + 18, 3, 38);
      ctx.fillRect(cx + 2, ry + 36, 32, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface TrackFrame {
  pos: THREE.Vector3;
  tan: THREE.Vector3;
  right: THREE.Vector3;
  width: number;
  wallSide: "left" | "right" | "none"; // "none" = dizzying open-air Sky-Bridge!
  section: "wall1" | "bridge" | "curve" | "sprint";
}

interface Obstacle {
  s: number;
  lat: number;
  mesh: THREE.Group;
  cleared: boolean;
}

export function createWallCityWorld(): RideWorld {
  const group = new THREE.Group();

  // 1. Golden-Hour Sunset Sky Dome
  const sky = makeSunsetSkyDome();
  group.add(sky);

  // 2. Define the Continuous 1,050m Thrilling High-Altitude Spline Course (y ≈ 220..180m above city!)
  // Control points:
  //  - Start on Left Giant Wall ledge heading -Z (0 -> -260)
  //  - Swing across open-air Sky-Bridge from x=0 to x=54 (-260 -> -360)
  //  - Hug sweeping curved Opposite Skyscraper Balcony curving out to x=86 and back to x=54 (-360 -> -720)
  //  - Fast canyon downhill sprint + sweeping return sky-bridge (-720 -> -1060)
  const ctrlPts = [
    new THREE.Vector3(0, 220, 40),
    new THREE.Vector3(0, 218, -80),
    new THREE.Vector3(0, 215, -220),
    new THREE.Vector3(8, 214, -270),    // launch onto Sky-Bridge!
    new THREE.Vector3(28, 213, -315),   // dead center over 220m abyss!
    new THREE.Vector3(52, 212, -365),   // land on Opposite Tower curved balcony!
    new THREE.Vector3(68, 209, -460),   // sweeping outer curve!
    new THREE.Vector3(74, 205, -570),   // deep sunset canyon view!
    new THREE.Vector3(62, 200, -680),   // sweeping back in!
    new THREE.Vector3(44, 196, -770),   // high-speed Sky-Bridge #2!
    new THREE.Vector3(14, 192, -850),
    new THREE.Vector3(0, 187, -940),    // blistering Giant Wall sprint!
    new THREE.Vector3(0, 182, -1080),
    new THREE.Vector3(0, 178, -1180),
  ];
  const curve = new THREE.CatmullRomCurve3(ctrlPts, false, "catmullrom", 0.45);
  const totalLen = curve.getLength();
  const UP = new THREE.Vector3(0, 1, 0);

  const sampleTrack = (s: number): TrackFrame => {
    const u = Math.max(0.0001, Math.min(0.9999, s / totalLen));
    const pos = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    const right = new THREE.Vector3().crossVectors(tan, UP).normalize();

    let section: TrackFrame["section"] = "wall1";
    let wallSide: TrackFrame["wallSide"] = "left";
    let width = 2.8;
    if (s > 275 && s < 415) {
      section = "bridge"; wallSide = "none"; width = 2.35;
    } else if (s >= 415 && s < 795) {
      section = "curve"; wallSide = "left"; width = 2.75;
    } else if (s >= 795 && s < 930) {
      section = "bridge"; wallSide = "none"; width = 2.4;
    } else if (s >= 930) {
      section = "sprint"; wallSide = "left"; width = 2.8;
    }
    return { pos, tan, right, width, wallSide, section };
  };

  // 3. Build the Continuous 3D Concrete Ledge & Open-Air Sky-Bridge Ribbon Mesh!
  const ledgeMat = new THREE.MeshStandardMaterial({ color: 0xc29e88, roughness: 0.72 });
  const edgeTrimMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.5 });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x3b2c35, roughness: 0.6, metalness: 0.4 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd6a68c, roughness: 0.75 });
  const classicTex = makeClassicalWallTexture();
  classicTex.repeat.set(16, 12);
  const classicWallMat = new THREE.MeshStandardMaterial({ map: classicTex, roughness: 0.72 });
  const classicCurveTex = makeClassicalWallTexture();
  classicCurveTex.repeat.set(10, 10);
  const classicCurveMat = new THREE.MeshStandardMaterial({ map: classicCurveTex, roughness: 0.72 });

  const STEP = 4.0;
  const numSteps = Math.floor(totalLen / STEP);

  for (let i = 0; i < numSteps; i++) {
    const s1 = i * STEP, s2 = Math.min(totalLen, (i + 1) * STEP);
    const f1 = sampleTrack(s1);
    const f2 = sampleTrack(s2);
    const mid = f1.pos.clone().add(f2.pos).multiplyScalar(0.5);
    const dir = f2.pos.clone().sub(f1.pos);
    const len = dir.length();
    const angY = Math.atan2(dir.x, dir.z);

    // Concrete Ledge Slab
    const slab = new THREE.Mesh(new THREE.BoxGeometry(f1.width, 0.55, len + 0.35), ledgeMat);
    slab.position.copy(mid).add(new THREE.Vector3(0, -0.28, 0));
    slab.rotation.y = angY;
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);

    // Warm golden edge warning lip along the open abyss side!
    const lipOff = f1.right.clone().multiplyScalar(f1.width * 0.5 - 0.1);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, len + 0.3), edgeTrimMat);
    lip.position.copy(mid).add(lipOff).add(new THREE.Vector3(0, 0.04, 0));
    lip.rotation.y = angY;
    group.add(lip);

    // Underneath cantilever support bracket (every 12m on ledges, steel truss on bridges!)
    if (i % 3 === 0) {
      if (f1.wallSide === "none") {
        // Dramatic diagonal bridge steel strut underneath the open-air sky-bridge!
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 4.6), trussMat);
        strut.position.copy(mid).add(new THREE.Vector3(0, -1.5, 0));
        strut.rotation.y = angY;
        group.add(strut);
      } else {
        // Architectural stone corbel bracket anchoring ledge to the Giant Wall!
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(f1.width * 0.9, 2.2, 0.9), pillarMat);
        corbel.position.copy(mid).add(new THREE.Vector3(0, -1.4, 0));
        corbel.rotation.y = angY;
        group.add(corbel);
      }
    }

    // Monumental Overhead Portal Frames + Glowing Wall Sconces every 16m on wall sections!
    if (f1.wallSide === "left" && i % 4 === 0) {
      // Glowing Warm Cube Wall Lantern right beside the rider's left shoulder (signature Lemomo detail!)
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.55), lampGlowMat);
      const wallEdge = f1.right.clone().multiplyScalar(-f1.width * 0.5 + 0.15);
      lamp.position.copy(f1.pos).add(wallEdge).add(new THREE.Vector3(0, 2.65, 0));
      lamp.rotation.y = angY;
      group.add(lamp);

      // Repeating towering architectural portal arches framing the straight & sprint wall!
      if ((f1.section === "wall1" || f1.section === "sprint") && i % 8 === 0) {
        const portal = new THREE.Group();
        const outerPillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 7.5, 1.1), pillarMat);
        outerPillar.position.set(f1.width * 0.5 + 0.2, 3.5, 0);
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(f1.width + 1.4, 0.9, 1.2), pillarMat);
        topBeam.position.set(0.1, 7.1, 0);
        const overheadLamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.9), lampGlowMat);
        overheadLamp.position.set(0, 6.55, 0);
        portal.add(outerPillar, topBeam, overheadLamp);
        portal.position.copy(f1.pos);
        portal.rotation.y = angY;
        group.add(portal);
      }
    }

    // Curved Wall Backdrop Blocks hugging the sweeping Curve Section!
    if (f1.section === "curve" && i % 4 === 0) {
      const segWall = new THREE.Mesh(new THREE.BoxGeometry(14, 340, 20), classicCurveMat);
      const backOff = f1.right.clone().multiplyScalar(-(f1.width * 0.5 + 7.0));
      segWall.position.copy(mid).add(backOff).add(new THREE.Vector3(0, -10, 0));
      segWall.rotation.y = angY;
      segWall.receiveShadow = true;
      group.add(segWall);
    }
  }

  // 4. COLOSSAL 520m TALL LEFT GIANT WALL (Stretches along X = -11 from Z = +80 to Z = -1260!)
  const giantWall1 = new THREE.Mesh(new THREE.BoxGeometry(20, 520, 360), classicWallMat);
  giantWall1.position.set(-11.4, 210, -110);
  giantWall1.receiveShadow = true;
  group.add(giantWall1);

  const giantWall2 = new THREE.Mesh(new THREE.BoxGeometry(20, 520, 380), classicWallMat);
  giantWall2.position.set(-11.4, 190, -1070);
  giantWall2.receiveShadow = true;
  group.add(giantWall2);

  // 5. COLOSSAL OPPOSITE GLOWING SKYSCRAPER CANYON WALLS (Right Side across the Abyss!)
  const skyTex1 = makeGlowingSkyscraperTexture(1);
  skyTex1.repeat.set(3, 8);
  const skyMat1 = new THREE.MeshStandardMaterial({
    map: skyTex1,
    emissiveMap: skyTex1,
    emissive: new THREE.Color(0xffb86b),
    emissiveIntensity: 0.62,
    roughness: 0.55,
  });
  const skyTex2 = makeGlowingSkyscraperTexture(0.2);
  skyTex2.repeat.set(2, 7);
  const skyMat2 = new THREE.MeshStandardMaterial({
    map: skyTex2,
    emissiveMap: skyTex2,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.52,
    roughness: 0.6,
  });

  // Towering glowing mega-blocks lining the far side of the sunset canyon!
  const megaSpecs: Array<[number, number, number, number, number, number]> = [
    [72, 220, -110, 46, 560, 150],
    [88, 230, -280, 52, 620, 130],
    [136, 210, -490, 58, 580, 170],
    [126, 200, -680, 52, 540, 155],
    [82, 195, -900, 48, 580, 175],
    [72, 190, -1110, 44, 540, 185],
    [-85, 240, -520, 52, 600, 220],
  ];
  megaSpecs.forEach(([x, y, z, w, h, d], idx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), idx % 2 === 0 ? skyMat1 : skyMat2);
    m.position.set(x, y, z);
    group.add(m);
  });

  // 6. Cross-Canyon Golden Hanging Wires / Power Cables Stretching High Across the Abyss!
  const wireMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  for (let i = 0; i < 14; i++) {
    const wz = -40 - i * 82;
    const wy = 236 - i * 3.5;
    const pts = [
      new THREE.Vector3(-2, wy + 8, wz),
      new THREE.Vector3(34, wy - 4, wz - 6),
      new THREE.Vector3(74, wy + 10, wz - 12),
    ];
    const wCurve = new THREE.QuadraticBezierCurve3(pts[0], pts[1], pts[2]);
    const wMesh = new THREE.Mesh(new THREE.TubeGeometry(wCurve, 14, 0.14, 5, false), wireMat);
    group.add(wMesh);
  }

  // 7. Dizzying Sprawling Sunset Metropolis 220m Straight Below! (Gives HUGE Vertigo Scale!)
  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 2200),
    new THREE.MeshBasicMaterial({ color: 0x3b2442 }),
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.set(60, -25, -560);
  group.add(floorPlane);

  // Instanced lower city skyscrapers glowing softly far below in golden sunset haze!
  const CITY_COUNT = 260;
  const lowCity = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), skyMat2, CITY_COUNT);
  const dObj = new THREE.Object3D();
  for (let i = 0; i < CITY_COUNT; i++) {
    const cx = -180 + ((i * 83) % 520);
    const cz = 120 - ((i * 67) % 1550);
    const bw = 14 + (i % 5) * 7;
    const bh = 25 + (i % 7) * 18;
    dObj.position.set(cx, -25 + bh * 0.5, cz);
    dObj.scale.set(bw, bh, bw);
    dObj.updateMatrix();
    lowCity.setMatrixAt(i, dObj.matrix);
  }
  lowCity.instanceMatrix.needsUpdate = true;
  group.add(lowCity);

  // 8. Interactive Ledge Planters & Glowing Speed Chevrons along the Ledge!
  const obstacles: Obstacle[] = [];
  const planterBoxMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  for (let s = 95; s < totalLen - 60; s += 88) {
    const f = sampleTrack(s);
    if (f.section === "bridge") continue;
    const lat = (Math.floor(s / 88) % 2 === 0) ? -0.62 : 0.48;
    const og = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 1.3), planterBoxMat);
    box.position.y = 0.28;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), bushMat);
    bush.position.y = 0.72;
    og.add(box, bush);
    const p = f.pos.clone().add(f.right.clone().multiplyScalar(lat));
    og.position.copy(p);
    og.rotation.y = Math.atan2(f.tan.x, f.tan.z);
    group.add(og);
    obstacles.push({ s, lat, mesh: og, cleared: false });
  }

  // --- Simulation State ---
  let sPos = 22;
  let lat = 0;
  let speed = 22;
  let lean = 0;
  let jumpY = 0;
  let vy = 0;
  let airborne = false;
  let falling = false;
  let fallTimer = 0;
  let boostEnergy = 1;
  let boostActive = 0;
  let laps = 0;
  let bannerText = "";
  let bannerTimer = 0;
  let snapCamera = true;
  let t = 0;

  const reset = () => {
    sPos = 22; lat = 0; speed = 22; lean = 0;
    jumpY = 0; vy = 0; airborne = false; falling = false; fallTimer = 0;
    boostEnergy = 1; boostActive = 0; snapCamera = true;
    obstacles.forEach((o) => { o.cleared = false; });
  };

  const setupScene = (scene: THREE.Scene, bike: BikeRig) => {
    scene.background = new THREE.Color(0xc26d5c);
    scene.fog = new THREE.FogExp2(0xd97d54, 0.00145);
    bike.setStyle(WALLCITY_BIKE_STYLE);
    reset();
  };

  const update: RideWorld["update"] = (dt, input, bike, camera, audio) => {
    t += dt;
    if (bannerTimer > 0) bannerTimer -= dt;

    if (falling) {
      fallTimer -= dt;
      vy -= 36 * dt;
      jumpY += vy * dt;
      const f = sampleTrack(sPos);
      const wp = f.pos.clone().add(f.right.clone().multiplyScalar(lat));
      bike.root.position.set(wp.x, wp.y + jumpY, wp.z);
      bike.root.rotation.x += dt * 3;
      if (fallTimer <= 0) {
        falling = false; jumpY = 0; vy = 0; lat = 0; speed = 20; snapCamera = true;
        sPos = Math.max(20, sPos - 35);
        bannerText = "⚡ REWOUND ONTO LEDGE — KEEP SPRINTING!";
        bannerTimer = 1.6;
      }
      return {
        speedKmh: Math.round(speed * 2.6),
        boostRatio: boostEnergy,
        progressText: `🌆 Falling off Giant Wall...`,
        speedLines: 0.7,
        banner: "😱 DROPPED OFF THE 950m WALL!",
      };
    }

    const f = sampleTrack(sPos);

    // Responsive leaning + ledge carving!
    lean += (input.steer - lean) * Math.min(1, dt * 10);
    // Subtle magnetic safety nudge toward ledge center when not steering so it feels exhilarating yet playable!
    const steerVel = lean * 4.6 + (Math.abs(input.steer) < 0.05 ? -lat * 0.75 : 0);
    lat += steerVel * dt;

    // Wall boundary on left vs thrilling abyss drop on right (or both sides on Sky-Bridge!)
    const halfW = f.width * 0.5;
    if (f.wallSide === "left" && lat < -halfW + 0.42) {
      lat = -halfW + 0.42;
    } else if (Math.abs(lat) > halfW + 0.35 && !airborne) {
      falling = true;
      fallTimer = 0.85;
      vy = -4;
      audio.respawn();
    }

    // Turbo boost + blazing speed along the canyon!
    const boosting = input.boost && boostEnergy > 0.04;
    if (boosting) {
      boostEnergy = Math.max(0, boostEnergy - dt * 0.25);
      boostActive += (1 - boostActive) * Math.min(1, dt * 9);
    } else {
      boostEnergy = Math.min(1, boostEnergy + dt * 0.16);
      boostActive += (0 - boostActive) * Math.min(1, dt * 6);
    }

    const targetSpd = 23 + (input.fwd > 0 ? 9 : input.fwd < 0 ? -11 : 0) + boostActive * 15 + (f.section === "sprint" ? 6 : 0);
    speed += (targetSpd - speed) * Math.min(1, dt * 2.8);
    speed = Math.max(9, Math.min(48, speed));
    sPos += speed * dt;

    // Bunny-hop over planters!
    if (input.hop && !airborne) {
      vy = 10.2; airborne = true; audio.hop();
    }
    if (airborne) {
      vy -= 28 * dt;
      jumpY += vy * dt;
      if (jumpY <= 0) { jumpY = 0; vy = 0; airborne = false; }
    }

    // Planter dodge / hop bonus check
    for (const o of obstacles) {
      if (!o.cleared && Math.abs(sPos - o.s) < 1.3 && Math.abs(lat - o.lat) < 0.78) {
        if (jumpY > 0.55) {
          o.cleared = true;
          boostEnergy = Math.min(1, boostEnergy + 0.35);
          audio.ring();
          bannerText = "🔥 CLEAN HOP OVER PLANTER! (+Boost)";
          bannerTimer = 1.4;
        } else {
          o.cleared = true;
          speed = Math.max(12, speed * 0.68);
          audio.whoosh();
          bannerText = "🌿 CLIPPED PLANTER — PRESS [SPACE] TO HOP!";
          bannerTimer = 1.4;
        }
      }
    }

    // Complete 1,050m Giant Wall loop!
    if (sPos >= totalLen - 25) {
      laps++;
      sPos = 22; lat = 0; snapCamera = true;
      obstacles.forEach((o) => { o.cleared = false; });
      audio.ring();
      bannerText = `🌆 GIANT WALL LAP ${laps} COMPLETE!`;
      bannerTimer = 2.4;
    }

    const fNow = sampleTrack(sPos);
    const worldPos = fNow.pos.clone().add(fNow.right.clone().multiplyScalar(lat));
    // Bike rig faces -Z locally, so rotateY by atan2(-tan.x, -tan.z) aligns -Z along tan!
    const bikeYaw = Math.atan2(-fNow.tan.x, -fNow.tan.z);
    bike.root.position.set(worldPos.x, worldPos.y + jumpY, worldPos.z);
    bike.root.rotation.order = "YXZ";
    bike.root.rotation.y = bikeYaw;
    bike.root.rotation.x = Math.asin(Math.max(-0.5, Math.min(0.5, fNow.tan.y)));
    bike.root.rotation.z = 0;
    bike.update(dt, speed, lean, lean, boostActive, airborne);

    // Dynamic One-Take Cinematic Camera (@lemomo_ai signature transitions!!):
    let backDist = 5.0 + boostActive * 1.1;
    let camUp = 2.1;
    let camSide = 0.85;
    let lookAhead = 18;
    if (input.cinCam && fNow.section === "bridge") {
      backDist = 3.2;
      camUp = 4.4;
      camSide = 8.2; // iconic Lemomo 0:05 dramatic aerial bridge reveal!
      lookAhead = 8;
    } else if (input.cinCam && fNow.section === "curve") {
      backDist = 5.4;
      camUp = 2.5;
      camSide = 2.4; // shows dizzying drop + glowing opposite mega-wall!
    } else if (fNow.section === "sprint") {
      backDist = 4.3;
      camUp = 1.9;
      camSide = 0.9;
    }

    const camGoal = worldPos.clone()
      .addScaledVector(fNow.tan, -backDist)
      .addScaledVector(fNow.right, camSide)
      .add(new THREE.Vector3(0, camUp, 0));
    if (snapCamera) {
      camera.position.copy(camGoal);
      snapCamera = false;
    } else {
      camera.position.lerp(camGoal, Math.min(1, dt * 5.2));
    }

    const lookGoal = worldPos.clone()
      .addScaledVector(fNow.tan, lookAhead)
      .add(new THREE.Vector3(0, 1.4, 0));
    camera.lookAt(lookGoal);
    camera.rotation.z += -lean * 0.085; // juicy cinema Dutch-angle bank on curves!

    const targetFov = 62 + (speed - 20) * 0.65 + boostActive * 11;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    sky.position.copy(worldPos);

    const pct = Math.round((sPos / totalLen) * 100);
    const secLabel = fNow.section === "bridge" ? "🌉 SKY-BRIDGE" : fNow.section === "curve" ? "🌀 CURVED BALCONY" : fNow.section === "sprint" ? "⚡ CANYON SPRINT" : "🏙️ 950m WALL LEDGE";
    return {
      speedKmh: Math.round(speed * 2.6),
      boostRatio: boostEnergy,
      progressText: `${secLabel} · ${pct}%`,
      speedLines: Math.max(0, (speed - 26) / 16 + boostActive * 0.45),
      banner: bannerTimer > 0 ? bannerText : undefined,
    };
  };

  return {
    id: "wallcity",
    title: "🌆 Giant Wall City",
    subtitle: "950m Sunset Skyscraper Ledge",
    group,
    setupScene,
    reset,
    update,
  };
}
