/**
 * Articulated 3D Bicycle + Expressive Anime Rider + Real-Time Billowing Cloth Cape
 * + Procedural Wind / Freehub / Uplifting Trance Web Audio Engine
 */
import * as THREE from "three";

export interface BikeStyle {
  jersey: number;
  shorts: number;
  cape: number;
  frame: number;
  hasCape: boolean;
  capeLength: number;
}

export const CITADEL_BIKE_STYLE: BikeStyle = {
  jersey: 0x38bdf8,
  shorts: 0x1e3a8a,
  cape: 0xf9411c,
  frame: 0xf8fafc,
  hasCape: true,
  capeLength: 2.55,
};

export const WALLCITY_BIKE_STYLE: BikeStyle = {
  jersey: 0xf8fafc,
  shorts: 0x1e293b,
  cape: 0xe11d48,
  frame: 0x0f172a,
  hasCape: true,
  capeLength: 1.05, // shorter fluttering scarf/jacket tail for urban ledge cycling
};

export interface BikeRig {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  forkGroup: THREE.Group;
  crankGroup: THREE.Group;
  leftThigh: THREE.Group;
  rightThigh: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  torsoGroup: THREE.Group;
  capeMesh: THREE.Mesh;
  capeGeo: THREE.PlaneGeometry;
  capeBasePos: Float32Array;
  setStyle(style: BikeStyle): void;
  update(dt: number, speed: number, lean: number, steer: number, boost: number, airborne: boolean): void;
}

function makeWheel(): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5, roughness: 0.35 });

  // Torus sits in XY plane; rotateY(PI/2) puts wheel rolling along -Z/+Z!
  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 26), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.024, 8, 24), rimMat);
  rim.rotation.y = Math.PI / 2;
  g.add(tire, rim);

  // Hub & 6 crisp spinning spokes so wheel rotation reads unmistakably!
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10), rimMat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const spokeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.72, 5);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(spokeGeo, spokeMat);
    sp.rotation.x = (i * Math.PI) / 6;
    g.add(sp);
  }
  return g;
}

export function buildBikeRig(initStyle: BikeStyle): BikeRig {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const frameMat = new THREE.MeshStandardMaterial({ color: initStyle.frame, roughness: 0.28, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbd3a8, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
  const jerseyMat = new THREE.MeshStandardMaterial({ color: initStyle.jersey, roughness: 0.48 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: initStyle.shorts, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

  // Bike faces -Z (forward)!
  // Rear wheel at z = +0.62, Front wheel at z = -0.68
  const rearWheel = makeWheel();
  rearWheel.position.set(0, 0.44, 0.62);
  tiltGroup.add(rearWheel);

  const forkGroup = new THREE.Group();
  forkGroup.position.set(0, 0.94, -0.52);
  tiltGroup.add(forkGroup);

  const frontWheel = makeWheel();
  frontWheel.position.set(0, -0.50, -0.16);
  forkGroup.add(frontWheel);

  // Fork blades & drop handlebars
  for (const sx of [-0.075, 0.075]) {
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.58, 7), frameMat);
    blade.position.set(sx, -0.24, -0.08);
    blade.rotation.x = 0.28;
    blade.castShadow = true;
    forkGroup.add(blade);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.24, 8), darkMat);
  stem.position.set(0, 0.14, 0.02);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.23, -0.05);
  forkGroup.add(stem, bar);

  // Tubular Bike Frame (diamond geometry)
  const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, r = 0.028, mat = frameMat) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    m.position.copy(p1).add(p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    tiltGroup.add(m);
  };
  const bb = new THREE.Vector3(0, 0.46, 0.08);       // bottom bracket
  const seat = new THREE.Vector3(0, 1.06, 0.26);     // saddle base
  const headTop = new THREE.Vector3(0, 1.02, -0.50);
  const headBot = new THREE.Vector3(0, 0.86, -0.54);
  const rearL = new THREE.Vector3(-0.06, 0.44, 0.62);
  const rearR = new THREE.Vector3(0.06, 0.44, 0.62);
  addTube(bb, seat, 0.03);
  addTube(seat, headTop, 0.028);
  addTube(bb, headBot, 0.032);
  addTube(headBot, headTop, 0.034);
  addTube(bb, rearL, 0.02); addTube(bb, rearR, 0.02);
  addTube(seat, rearL, 0.018); addTube(seat, rearR, 0.018);

  // Saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.34), darkMat);
  saddle.position.set(0, 1.12, 0.28);
  tiltGroup.add(saddle);

  // Spinning Crank + Pedals
  const crankGroup = new THREE.Group();
  crankGroup.position.copy(bb);
  tiltGroup.add(crankGroup);
  const chainring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), darkMat);
  chainring.rotation.z = Math.PI / 2;
  crankGroup.add(chainring);
  for (const [sx, sy] of [[-0.14, 0.16], [0.14, -0.16]]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.14), darkMat);
    ped.position.set(sx, sy, 0);
    crankGroup.add(ped);
  }

  // --- Articulated Anime Rider ---
  const hipY = 1.24, hipZ = 0.28;
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, hipY, hipZ);
  torsoGroup.rotation.x = -0.68; // sporty forward cycling tuck!
  tiltGroup.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 6, 12), jerseyMat);
  torso.position.set(0, 0.34, 0);
  torso.scale.set(1.08, 1, 0.78);
  torso.castShadow = true;
  torsoGroup.add(torso);

  // Head + windswept anime hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), skinMat);
  head.position.set(0, 0.74, -0.02);
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.178, 12, 10), hairMat);
  hair.position.set(0, 0.78, 0.03);
  hair.scale.set(1.04, 0.96, 1.12);
  torsoGroup.add(head, hair);

  // Reaching Arms gripping handlebars
  for (const sx of [-0.23, 0.23]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.46, 5, 8), skinMat);
    arm.position.set(sx, 0.36, -0.26);
    arm.rotation.x = Math.PI * 0.42;
    arm.rotation.z = sx > 0 ? -0.1 : 0.1;
    arm.castShadow = true;
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 5, 8), jerseyMat);
    sleeve.position.set(sx, 0.48, -0.08);
    sleeve.rotation.x = Math.PI * 0.42;
    torsoGroup.add(arm, sleeve);
  }

  // Articulated Legs (thigh + shin + shoe)
  const makeLeg = (sx: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(sx, hipY - 0.04, hipZ);
    const tMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 5, 8), shortsMat);
    tMesh.position.y = -0.22; tMesh.castShadow = true;
    thigh.add(tMesh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.44, 0);
    const sMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 5, 8), skinMat);
    sMesh.position.y = -0.21; sMesh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.23), shoeMat);
    shoe.position.set(0, -0.42, -0.05);
    shin.add(sMesh, shoe);
    thigh.add(shin);
    tiltGroup.add(thigh);
    return { thigh, shin };
  };
  const lLeg = makeLeg(-0.14);
  const rLeg = makeLeg(0.14);

  // --- Real Multi-Segment Dynamic Flowing Red Cape / Scarf! ---
  const segW = 6, segH = 14;
  const capeGeo = new THREE.PlaneGeometry(0.86, 2.55, segW, segH);
  // Shift plane so top edge (y=0) attaches right at shoulders and trails backwards along +Z
  capeGeo.rotateX(Math.PI / 2);
  capeGeo.translate(0, 0, 2.55 * 0.5);
  const capeBasePos = new Float32Array(capeGeo.attributes.position.array);

  const capeMat = new THREE.MeshStandardMaterial({
    color: initStyle.cape,
    emissive: 0x7c1d12,
    emissiveIntensity: 0.22,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(0, 0.58, 0.14);
  capeMesh.rotation.x = 0.68; // undo torso tilt so cape streams straight back in world horizon!
  capeMesh.castShadow = true;
  torsoGroup.add(capeMesh);

  let capeLenScale = initStyle.capeLength / 2.55;
  capeMesh.visible = initStyle.hasCape;

  const setStyle = (st: BikeStyle) => {
    jerseyMat.color.setHex(st.jersey);
    shortsMat.color.setHex(st.shorts);
    capeMat.color.setHex(st.cape);
    frameMat.color.setHex(st.frame);
    capeMesh.visible = st.hasCape;
    capeLenScale = st.capeLength / 2.55;
  };

  let wheelPhase = 0;
  let pedalPhase = 0;
  let capeTime = 0;

  const update = (dt: number, speed: number, lean: number, steer: number, boost: number, airborne: boolean) => {
    const absSpd = Math.max(0, speed);
    wheelPhase += (absSpd / 0.42) * dt;
    rearWheel.rotation.x = -wheelPhase;
    frontWheel.rotation.x = -wheelPhase;
    forkGroup.rotation.y = -steer * 0.42;

    // Expressive bike leaning into turns!
    tiltGroup.rotation.z = -lean * 0.52;
    tiltGroup.rotation.x = airborne ? 0.14 : -boost * 0.04;

    // Pedaling animation (faster when sprinting, slows smoothly when coasting!)
    pedalPhase += dt * (2.5 + absSpd * 0.34);
    crankGroup.rotation.x = -pedalPhase;

    // Smooth inverse-kinematics-like leg pumping
    const lAng = Math.sin(pedalPhase);
    const rAng = Math.sin(pedalPhase + Math.PI);
    lLeg.thigh.rotation.x = 0.62 + lAng * 0.48;
    lLeg.shin.rotation.x = -0.82 - Math.max(0, lAng) * 0.55;
    rLeg.thigh.rotation.x = 0.62 + rAng * 0.48;
    rLeg.shin.rotation.x = -0.82 - Math.max(0, rAng) * 0.55;

    // Aggressive sprint aero tuck when boosting!
    torsoGroup.rotation.x = -0.66 - boost * 0.18 + (airborne ? 0.12 : 0);

    // Real-time cloth wave simulation on the flowing red cape!
    capeTime += dt * (7.5 + absSpd * 0.45 + boost * 6);
    const pos = capeGeo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const windStrength = Math.min(1.6, 0.35 + absSpd * 0.045 + boost * 0.4);

    for (let i = 0; i < pos.count; i++) {
      const bx = capeBasePos[i * 3];
      const bz = capeBasePos[i * 3 + 2] * capeLenScale;
      const u = Math.min(1, bz / (2.55 * Math.max(0.2, capeLenScale))); // 0 at shoulders, 1 at trailing edge

      // Tapering + billow spread near tail
      const widthSpread = 0.52 + u * 0.72;
      // Traveling cloth flutter waves (stronger toward the trailing edge!)
      const waveY = (Math.sin(u * 6.8 - capeTime) * 0.24 + Math.cos(u * 11.5 - capeTime * 1.45 + bx * 3.5) * 0.09) * u * windStrength;
      const waveX = Math.sin(u * 5.2 - capeTime * 0.9) * 0.18 * u * windStrength;
      // Gravity sag when slow, lifting straight behind when fast!
      const droop = (1 - Math.min(1, absSpd / 16)) * (u * u) * -0.85;
      // Dynamic sideways whip opposite to bike lean!
      const whipX = lean * (u * u) * 1.55;
      const liftY = u * 0.18 * windStrength + (airborne ? u * 0.28 : 0);

      arr[i * 3] = bx * widthSpread + waveX + whipX;
      arr[i * 3 + 1] = waveY + droop + liftY;
      arr[i * 3 + 2] = bz;
    }
    pos.needsUpdate = true;
    capeGeo.computeVertexNormals();
  };

  return {
    root, tiltGroup, frontWheel, rearWheel, forkGroup, crankGroup,
    leftThigh: lLeg.thigh, rightThigh: rLeg.thigh, leftShin: lLeg.shin, rightShin: rLeg.shin,
    torsoGroup, capeMesh, capeGeo, capeBasePos, setStyle, update,
  };
}

/** Procedural Wind Rush + Freehub Clicks + Euphoric Uplifting Trance / Synthwave Beat! */
export class RideAudio {
  private ctx: AudioContext | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private musicTimer: number | null = null;
  musicOn = false;
  private step = 0;

  private ensure(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return this.ctx;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      // Continuous wind rush buffer (bandpass-filtered white noise)
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 320;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      this.windFilter = filter;
      this.windGain = gain;
      return ctx;
    } catch { return null; }
  }

  updateWind(speed: number, boost: number) {
    if (!this.ctx || !this.windGain || !this.windFilter || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const norm = Math.min(1, speed / 34);
    this.windGain.gain.setTargetAtTime(0.008 + norm * 0.045 + boost * 0.03, now, 0.08);
    this.windFilter.frequency.setTargetAtTime(240 + norm * 920 + boost * 420, now, 0.08);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slide?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  hop() { this.tone(240, 0.14, "triangle", 0.1, 520); }
  ring() { this.tone(660, 0.1, "sine", 0.12, 990); setTimeout(() => this.tone(990, 0.16, "triangle", 0.1, 1320), 65); }
  whoosh() { this.tone(180, 0.26, "sawtooth", 0.06, 620); }
  respawn() { this.tone(320, 0.22, "sawtooth", 0.1, 120); }

  toggleMusic(): boolean {
    this.musicOn = !this.musicOn;
    if (this.musicOn) {
      this.ensure();
      // Energetic 136 BPM uplifting trance / anime cycling groove!
      const bass = [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 130.81]; // Dm -> Bb -> C -> Am/C
      const arp = [587.33, 698.46, 880.0, 1046.5, 880.0, 698.46, 587.33, 523.25];
      this.musicTimer = window.setInterval(() => {
        if (!this.musicOn) return;
        const bar = Math.floor(this.step / 4) % bass.length;
        // Punchy four-on-the-floor kick on every 2 steps
        if (this.step % 2 === 0) this.tone(135, 0.13, "sine", 0.14, 38);
        // Rolling trance bassline
        this.tone(bass[bar] * (this.step % 2 === 1 ? 1 : 0.5), 0.12, "sawtooth", 0.045);
        // Sparkling uplifting synth lead arp
        const lead = arp[this.step % arp.length] * (bar >= 4 ? 1.122 : 1);
        this.tone(lead, 0.11, "triangle", 0.036);
        this.step++;
      }, 110);
    } else if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    return this.musicOn;
  }

  dispose() {
    if (this.musicTimer !== null) clearInterval(this.musicTimer);
    if (this.ctx) void this.ctx.close();
  }
}
