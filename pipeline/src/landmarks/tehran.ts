/**
 * Tehran's hand-modelled 3D landmarks (registries merged in landmarks.ts).
 * Built from published architectural dimensions so iconic silhouettes read crisply at 0.25 m/px:
 *   - Azadi Tower (برج آزادی, 1971, Hossein Amanat): 45 m high, 63 × 42 m base, Esfahan white marble & turquoise tile
 *   - Milad Tower (برج میلاد, 2008, Mohammad Reza Hafezi): 435 m high, octagonal shaft, 12-storey lotus head, 120 m mast
 *   - Tabiat Bridge (پل طبیعت, 2014, Leila Araghian): 270 m S-curved white diagrid pedestrian bridge on 3 tree columns
 *   - Shams-ol-Emareh / Golestan Palace (شمس‌العماره, 1867): Qajar twin-tower palace with turquoise tile friezes
 */
import type { Placed } from "../landmarks.ts";
import { beam, CLAD, disc, face, frame, lathe, type Look, type P2, type P3, panel, type Piece, piece, prism, quad, roofFace } from "./shapes.ts";

const MARBLE = [0.96, 0.95, 0.92];
const MARBLE_WARM = [0.91, 0.89, 0.84];
const MARBLE_SHADE = [0.80, 0.79, 0.76];
const TURQUOISE = [0.12, 0.62, 0.68];
const COBALT = [0.13, 0.30, 0.56];
const GLASS = [0.19, 0.28, 0.35];
const GLASS_TEAL = [0.22, 0.42, 0.48];
const CONCRETE = [0.86, 0.85, 0.82];
const STEEL_WHITE = [0.93, 0.93, 0.92];
const RED_MAST = [0.80, 0.20, 0.18];
const WOOD = [0.74, 0.54, 0.34];
const QAJAR_OCHRE = [0.90, 0.79, 0.60];
const QAJAR_BRICK = [0.83, 0.66, 0.46];
const GOLD = [0.88, 0.70, 0.28];

const part = (ring: P2[], base: number, height: number, look: Look): Piece =>
  ({ roof: [], wall: [], footprint: ring, height, base, look });
const clad = (wall: number[], roof = wall, bare: 1 | 2 | 3 = 1): Look => ({ roof, wall, style: CLAD, bare });

/** Loft a 4-corner solid between a sequence of rectangular/trapezoidal horizontal rings [z, corners4]. */
function loftQuad(p: Piece, rings: Array<[number, P2[]]>, capTop = true) {
  for (let k = 0; k + 1 < rings.length; k++) {
    const [z0, r0] = rings[k], [z1, r1] = rings[k + 1];
    const cx = (r0.reduce((s, q) => s + q[0], 0) + r1.reduce((s, q) => s + q[0], 0)) / 8;
    const cy = (r0.reduce((s, q) => s + q[1], 0) + r1.reduce((s, q) => s + q[1], 0)) / 8;
    const mid: P3 = [cx, cy, (z0 + z1) / 2];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(p, [
        [r0[i][0], r0[i][1], z0],
        [r0[j][0], r0[j][1], z0],
        [r1[j][0], r1[j][1], z1],
        [r1[i][0], r1[i][1], z1],
      ], mid);
    }
  }
  if (capTop && rings.length) {
    const [zt, rt] = rings[rings.length - 1];
    roofFace(p, rt.map((q) => [q[0], q[1], zt]));
  }
}

/**
 * Azadi Tower (برج آزادی, 1971, Hossein Amanat): 45 m high, 63 m E–W × 42 m N–S.
 * Four sweeping white Esfahan marble corner piers curve gracefully inward into a ribbed central vault
 * pierced by a monumental 21 m Sassanid/Persian arch, rising into a vertically finned tower shaft
 * crowned with turquoise tilework and crenelated marble battlements.
 */
function azadiTower(c: P2, base: number): Piece[] {
  // Major 63 m axis runs nearly E–W (bearing ~90° along Azadi St)
  const at = frame(c, 90);
  const rect = (u0: number, u1: number, v0: number, v1: number): P2[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const foot = rect(-32, 32, -22, 22);
  const out: Piece[] = [];

  // Stepped marble plinth & turquoise reflecting water ring around the base
  const plinth = part(rect(-35, 35, -24, 24), base, 1.4, clad(MARBLE_WARM, MARBLE));
  prism(plinth, rect(-35, 35, -24, 24), -1.0, 0.7);
  prism(plinth, rect(-31.5, 31.5, -21, 21), 0.7, 1.4);
  out.push(plinth);

  const pool = part(rect(-39, 39, -28, 28), base, 0.5, clad(TURQUOISE, TURQUOISE, 3));
  for (const [u0, u1, v0, v1] of [
    [-38, -35.4, -18, 18], [35.4, 38, -18, 18], [-28, 28, -27.2, -24.4], [-28, 28, 24.4, 27.2],
  ] as Array<[number, number, number, number]>) {
    prism(pool, rect(u0, u1, v0, v1), 0.1, 0.45);
  }
  out.push(pool);

  // 4 sweeping curved marble corner legs: start wide at (±30.5, ±20.5) and curve inward to (±10.5, ±7.2) at z=24
  const legs = part(foot, base, 25, clad(MARBLE, MARBLE));
  const zs = [1.4, 5, 9.5, 14, 18.5, 22.5, 25.5];
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      const rings: Array<[number, P2[]]> = zs.map((z) => {
        const t = (z - 1.4) / (25.5 - 1.4);
        // Parabolic sweep inward: dramatic wide stance at ground, steepening as legs merge into the shaft
        const curve = 1 - Math.pow(t, 1.55);
        const uOuter = 11.2 + 19.3 * curve;
        const uInner = 4.2 + 13.5 * Math.pow(1 - t, 1.85);
        const vOuter = 7.4 + 13.1 * curve;
        const vInner = 2.4 + 8.6 * Math.pow(1 - t, 1.85);
        const u0 = su > 0 ? uInner : -uOuter, u1 = su > 0 ? uOuter : -uInner;
        const v0 = sv > 0 ? vInner : -vOuter, v1 = sv > 0 ? vOuter : -vInner;
        return [z, rect(u0, u1, v0, v1)];
      });
      loftQuad(legs, rings, true);
    }
  }
  out.push(legs);

  // Sculpted arch vault & geometric turquoise soffit linking the four legs (z = 19..27 m)
  const vault = part(rect(-16, 16, -11, 11), base, 28, clad(MARBLE, MARBLE));
  // Lower arch bridge shoulders (east & west sides)
  for (const su of [-1, 1]) {
    loftQuad(vault, [
      [19.5, rect(su > 0 ? 5.5 : -14.5, su > 0 ? 14.5 : -5.5, -9.8, 9.8)],
      [23.5, rect(su > 0 ? 4.2 : -13.0, su > 0 ? 13.0 : -4.2, -8.5, 8.5)],
      [27.0, rect(su > 0 ? 0 : -11.5, su > 0 ? 11.5 : 0, -7.4, 7.4)],
    ]);
  }
  // Pointed central arch crown above z=21.5 m
  loftQuad(vault, [
    [22.5, rect(-12.5, 12.5, -8.2, 8.2)],
    [26.8, rect(-11.2, 11.2, -7.2, 7.2)],
  ]);
  out.push(vault);

  // Turquoise Persian geometric mosaic lining the arch throat and ribs
  const mosaic = part(rect(-12, 12, -8, 8), base, 25, clad(TURQUOISE, COBALT, 3));
  prism(mosaic, rect(-5.2, 5.2, -7.8, -7.2), 19.2, 22.8);
  prism(mosaic, rect(-5.2, 5.2, 7.2, 7.8), 19.2, 22.8);
  // Sweeping diagonal turquoise accent ribs along the arch curve
  for (const sv of [-1, 1]) {
    beam(mosaic, [...at(-14, sv * 10), 12], [...at(0, sv * 7.6), 22.6], 0.65);
    beam(mosaic, [...at(14, sv * 10), 12], [...at(0, sv * 7.6), 22.6], 0.65);
  }
  out.push(mosaic);

  // Upper tower shaft (z = 26.8..42.5 m) with subtle taper, vertical marble fins & observation gallery
  const shaft = part(rect(-11.2, 11.2, -7.2, 7.2), base, 42.5, clad(MARBLE, MARBLE_WARM));
  loftQuad(shaft, [
    [26.8, rect(-11.2, 11.2, -7.2, 7.2)],
    [33.0, rect(-10.4, 10.4, -6.7, 6.7)],
    [42.2, rect(-9.6, 9.6, -6.2, 6.2)],
  ]);
  // Signature vertical sculptural marble fins along north, south, east and west faces
  for (let i = -3; i <= 3; i++) {
    const u = i * 2.6;
    for (const sv of [-1, 1]) {
      prism(shaft, rect(u - 0.45, u + 0.45, sv > 0 ? 6.1 : -7.2, sv > 0 ? 7.2 : -6.1), 26.5, 42.6);
    }
  }
  for (let j = -1; j <= 1; j++) {
    const v = j * 2.8;
    for (const su of [-1, 1]) {
      prism(shaft, rect(su > 0 ? 9.5 : -10.8, su > 0 ? 10.8 : -9.5, v - 0.5, v + 0.5), 26.5, 42.6);
    }
  }
  out.push(shaft);

  // Recessed dark observation gallery windows at z = 34..37.5 m
  const obs = part(rect(-10.5, 10.5, -7.0, 7.0), base, 38, clad(GLASS, GLASS, 3));
  prism(obs, rect(-8.2, 8.2, -6.95, 6.95), 34.2, 37.4, false);
  out.push(obs);

  // Turquoise frieze & crenelated white marble crown (z = 42.2..45.0 m)
  const frieze = part(rect(-10.0, 10.0, -6.5, 6.5), base, 43.3, clad(TURQUOISE, COBALT));
  prism(frieze, rect(-9.9, 9.9, -6.45, 6.45), 42.0, 43.2);
  out.push(frieze);

  const crown = part(rect(-10.2, 10.2, -6.6, 6.6), base, 45.0, clad(MARBLE, MARBLE));
  prism(crown, rect(-10.1, 10.1, -6.55, 6.55), 43.1, 44.3);
  // Crenelated marble battlements around the roof rim
  for (let i = -4; i <= 4; i++) {
    const u = i * 2.2;
    prism(crown, rect(u - 0.65, u + 0.65, -6.6, -5.6), 44.2, 45.2);
    prism(crown, rect(u - 0.65, u + 0.65, 5.6, 6.6), 44.2, 45.2);
  }
  for (let j = -2; j <= 2; j++) {
    const v = j * 2.4;
    prism(crown, rect(-10.1, -9.1, v - 0.65, v + 0.65), 44.2, 45.2);
    prism(crown, rect(9.1, 10.1, v - 0.65, v + 0.65), 44.2, 45.2);
  }
  out.push(crown);

  return out;
}

/**
 * Milad Tower (برج میلاد, 2008, Mohammad Reza Hafezi): 435 m total height.
 * Octagonal stepped lobby (0–27 m), 4-winged star concrete shaft (27–246 m), 12-storey flared
 * Persian lotus steel head (246–315 m) with turquoise glass & white ribs, and 4-stage red/white
 * steel antenna mast (315–435 m).
 */
function miladTower(c: P2, base: number): Piece[] {
  const N = 8, out: Piece[] = [];

  // Stepped octagonal lobby podium (0–27 m)
  const lobby = piece(c, base, 28, 27, clad(MARBLE_WARM, MARBLE_SHADE));
  lathe(lobby, c, [[-2, 28], [8, 26], [8, 22], [18, 20], [18, 15], [27, 13]], N, Math.PI / 8);
  disc(lobby, c, 8, 26, 22, N, Math.PI / 8);
  disc(lobby, c, 18, 20, 15, N, Math.PI / 8);
  disc(lobby, c, 27, 13, 8, N, Math.PI / 8);
  out.push(lobby);

  // Lobby teal glass curtain wall bands
  const lobbyGlass = piece(c, base, 27, 26, clad(GLASS_TEAL, GLASS_TEAL, 3));
  lathe(lobbyGlass, c, [[2, 27.2], [6.5, 26.4]], N, Math.PI / 8);
  lathe(lobbyGlass, c, [[10, 21.5], [16.5, 20.4]], N, Math.PI / 8);
  out.push(lobbyGlass);

  // Iconic concrete shaft (27–248 m): central octagon + 4 projecting radial wings
  const shaft = piece(c, base, 14, 248, clad(CONCRETE, CONCRETE));
  lathe(shaft, c, [[25, 9.0], [90, 7.6], [170, 6.6], [248, 6.0]], N, Math.PI / 8);
  for (let k = 0; k < 4; k++) {
    const at = frame(c, k * 90 + 45);
    const wing = (r0: number, r1: number, w0: number, w1: number): P2[] =>
      [at(r0, -w0), at(r1, -w1), at(r1, w1), at(r0, w0)];
    loftQuad(shaft, [
      [25, wing(6.5, 14.5, 3.8, 1.8)],
      [120, wing(5.8, 12.2, 3.2, 1.5)],
      [246, wing(5.0, 10.2, 2.7, 1.2)],
    ]);
  }
  out.push(shaft);

  // 12-storey octagonal Persian lotus head (246–315 m): flared steel ribs + turquoise glass bands
  const head = piece(c, base, 30, 315, clad(STEEL_WHITE, MARBLE_WARM));
  lathe(head, c, [[246, 9.5], [254, 15.5], [262, 22.0], [270, 27.5], [275, 29.8], [286, 29.8], [294, 26.5], [302, 19.5], [308, 13.0], [315, 5.0]], N, Math.PI / 8);
  disc(head, c, 286, 29.8, 26.0, N, Math.PI / 8);
  disc(head, c, 302, 19.5, 13.0, N, Math.PI / 8);
  disc(head, c, 315, 5.0, 3.5, N, Math.PI / 8);
  out.push(head);

  // Teal curtain-wall glass bands on the lotus head
  const headGlass = piece(c, base, 30.2, 308, clad(GLASS_TEAL, GLASS_TEAL, 3));
  for (const [z0, z1, r0, r1] of [
    [256, 261, 17.5, 21.6],
    [264, 269, 23.6, 27.2],
    [272, 278, 28.8, 30.1],
    [280, 285, 30.1, 30.0],
    [288, 293, 28.8, 26.9],
    [296, 301, 24.8, 20.6],
  ] as Array<[number, number, number, number]>) {
    lathe(headGlass, c, [[z0, r0], [z1, r1]], N, Math.PI / 8);
  }
  out.push(headGlass);

  // 8 dramatic vertical white fins around the lotus pod
  const fins = piece(c, base, 31, 310, clad(STEEL_WHITE, STEEL_WHITE, 3));
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * Math.PI + Math.PI / 8;
    const dx = Math.cos(a), dy = Math.sin(a);
    beam(fins, [c[0] + dx * 10, c[1] + dy * 10, 246], [c[0] + dx * 30.5, c[1] + dy * 30.5, 276], 1.3);
    beam(fins, [c[0] + dx * 30.5, c[1] + dy * 30.5, 276], [c[0] + dx * 20.5, c[1] + dy * 20.5, 303], 1.1);
  }
  out.push(fins);

  // 4-stage tapering steel antenna mast (315–435 m), alternating white and red bands
  const whiteMast = piece(c, base, 3.6, 435, clad(STEEL_WHITE, STEEL_WHITE, 3));
  const redMast = piece(c, base, 3.6, 435, clad(RED_MAST, RED_MAST, 3));
  const bands = 10;
  const rMast = (z: number) => 3.5 * (1 - ((z - 315) / 120) * 0.88);
  for (let k = 0; k < bands; k++) {
    const z0 = 315 + (120 * k) / bands, z1 = 315 + (120 * (k + 1)) / bands;
    lathe(k % 2 ? redMast : whiteMast, c, [[z0, rMast(z0)], [z1, rMast(z1)]], 12);
  }
  disc(redMast, c, 435, rMast(435), 0, 12);
  out.push(whiteMast, redMast);

  return out;
}

/**
 * Tabiat Bridge (پل طبیعت, 2014, Leila Araghian): 270 m curving 3-level pedestrian bridge
 * spanning Modarres Expressway between Ab-o-Atash Park (west) and Taleghani Park (east),
 * carried by 3 sculptural flaring white steel diagrid tree-columns.
 */
function tabiatBridge(c: P2, base: number): Piece[] {
  const at = frame(c, 86); // spans roughly W–E across Modarres Expressway
  const N = 24, halfL = 126;
  const spine = (u: number): [number, number] => [u, 11 * Math.sin((u / halfL) * Math.PI * 0.95)];
  const halfW = (u: number) => 7.2 + 2.8 * Math.cos((u / halfL) * Math.PI * 2) ** 2;
  const deck1Z = 14, deck2Z = 20.5, roofZ = 27.2;

  const foot: P2[] = [at(-halfL, -22), at(halfL, -22), at(halfL, 22), at(-halfL, 22)];
  const decks = part(foot, base, deck2Z + 1, clad(WOOD, WOOD, 2));
  const steel = part(foot, base, roofZ + 1, clad(STEEL_WHITE, STEEL_WHITE, 3));
  const glass = part(foot, base, deck2Z + 1.4, clad(GLASS_TEAL, GLASS_TEAL, 3));
  const out: Piece[] = [decks, steel, glass];

  const leftPts: P2[] = [], rightPts: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const u = -halfL + (2 * halfL * i) / N;
    const [su, sv] = spine(u), hw = halfW(u);
    leftPts.push(at(su, sv - hw));
    rightPts.push(at(su, sv + hw));
  }

  // Two warm timber promenade decks + glass parapets + sweeping white steel 3D diagrid truss
  for (let i = 0; i < N; i++) {
    const l0 = leftPts[i], l1 = leftPts[i + 1], r0 = rightPts[i], r1 = rightPts[i + 1];
    const quadRing: P2[] = [l0, l1, r1, r0];
    prism(decks, quadRing, deck1Z - 0.7, deck1Z);
    prism(decks, quadRing, deck2Z - 0.65, deck2Z);
    // Upper level terrace over central spans
    if (i >= 4 && i < N - 4) {
      const m0: P2 = [(l0[0] + r0[0]) / 2, (l0[1] + r0[1]) / 2];
      const m1: P2 = [(l1[0] + r1[0]) / 2, (l1[1] + r1[1]) / 2];
      prism(decks, [
        [(l0[0] + m0[0]) / 2, (l0[1] + m0[1]) / 2],
        [(l1[0] + m1[0]) / 2, (l1[1] + m1[1]) / 2],
        [(r1[0] + m1[0]) / 2, (r1[1] + m1[1]) / 2],
        [(r0[0] + m0[0]) / 2, (r0[1] + m0[1]) / 2],
      ], roofZ - 0.5, roofZ);
    }
    // White steel longitudinal chords & iconic X-braced diagrid sides
    for (const [a, b] of [[l0, l1], [r0, r1]] as Array<[P2, P2]>) {
      beam(steel, [a[0], a[1], deck1Z], [b[0], b[1], deck1Z], 0.55);
      beam(steel, [a[0], a[1], deck2Z], [b[0], b[1], deck2Z], 0.55);
      beam(steel, [a[0], a[1], roofZ], [b[0], b[1], roofZ], 0.55);
      beam(steel, [a[0], a[1], deck1Z], [b[0], b[1], deck2Z], 0.42);
      beam(steel, [b[0], b[1], deck1Z], [a[0], a[1], deck2Z], 0.42);
      beam(steel, [a[0], a[1], deck2Z], [b[0], b[1], roofZ], 0.42);
      beam(steel, [b[0], b[1], deck2Z], [a[0], a[1], roofZ], 0.42);
    }
    // Overhead diagrid cross-ribs
    beam(steel, [l0[0], l0[1], roofZ], [r1[0], r1[1], roofZ], 0.42);
    beam(steel, [r0[0], r0[1], roofZ], [l1[0], l1[1], roofZ], 0.42);
    panel(glass, [l0, l1], deck2Z, deck2Z + 1.2, false);
    panel(glass, [r0, r1], deck2Z, deck2Z + 1.2, false);
  }

  // Three flaring sculptural tree-columns supporting the span
  for (const cu of [-62, 2, 64]) {
    const [su, sv] = spine(cu), colC = at(su, sv);
    const colBase = piece(colC, base, 6.5, deck1Z, clad(CONCRETE, CONCRETE, 3));
    lathe(colBase, colC, [[-2, 3.2], [5, 2.5], [10, 4.2], [deck1Z, 7.2]], 10);
    // Steel diagonal branches flaring into the truss
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      beam(steel,
        [colC[0] + Math.cos(ang) * 2.4, colC[1] + Math.sin(ang) * 2.4, 3.5],
        [colC[0] + Math.cos(ang) * 8.0, colC[1] + Math.sin(ang) * 8.0, deck1Z], 0.48);
    }
    out.push(colBase);
  }

  return out;
}

/**
 * Shams-ol-Emareh (شمس‌العماره, 1867, Golestan Palace): Qajar 5-storey royal pavilion
 * with warm ochre-brick arched facades, haft-rang turquoise tile friezes, two symmetrical 35 m
 * twin towers capped by timber shahneshin pavilions, and central clock cupola.
 */
function shamsOlEmareh(c: P2, base: number): Piece[] {
  const at = frame(c, 0); // faces west into Golestan gardens, long axis N–S
  const rect = (u0: number, u1: number, v0: number, v1: number): P2[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const out: Piece[] = [];

  // Main 5-storey palace hall (38 m N–S × 16 m E–W, 21 m high)
  const main = part(rect(-19, 19, -8, 8), base, 21.5, clad(QAJAR_OCHRE, QAJAR_BRICK));
  prism(main, rect(-19, 19, -8, 8), -1, 21.2);
  // Stepping side wings
  prism(main, rect(-24, -19, -6.5, 6.5), -1, 13.5);
  prism(main, rect(19, 24, -6.5, 6.5), -1, 13.5);
  out.push(main);

  // Persian turquoise & cobalt haft-rang glazed tile friezes and arched iwan recesses
  const tiles = part(rect(-20, 20, -8.3, 8.3), base, 22, clad(TURQUOISE, COBALT, 3));
  for (const z0 of [5.5, 11.2, 16.5, 20.0]) {
    prism(tiles, rect(-19.2, 19.2, -8.2, 8.2), z0, z0 + 1.1, false);
  }
  out.push(tiles);

  // Twin symmetrical Qajar towers (north & south ends, rising to 35 m)
  const towers = part(rect(-17, 17, -7, 7), base, 35, clad(QAJAR_OCHRE, TURQUOISE));
  const pavilions = part(rect(-17, 17, -7, 7), base, 35, clad(WOOD, TURQUOISE));
  for (const su of [-11.5, 11.5]) {
    prism(towers, rect(su - 5.2, su + 5.2, -5.6, 5.6), 21.0, 29.5);
    prism(tiles, rect(su - 5.35, su + 5.35, -5.75, 5.75), 28.4, 29.6, false);
    // Open upper shahneshin gallery & turquoise pyramidal roof
    const pC = at(su, 0);
    for (const [du, dv] of [[-4.4, -4.6], [4.4, -4.6], [4.4, 4.6], [-4.4, 4.6]]) {
      const q = at(su + du, dv);
      beam(pavilions, [q[0], q[1], 29.5], [q[0], q[1], 32.8], 0.45);
    }
    loftQuad(pavilions, [
      [32.6, rect(su - 5.0, su + 5.0, -5.2, 5.2)],
      [35.2, rect(su - 0.5, su + 0.5, -0.5, 0.5)],
    ]);
    lathe(pavilions, pC, [[35.2, 0.35], [36.4, 0.08]], 6);
  }
  out.push(towers, pavilions);

  // Central gilded clock cupola between the twin towers
  const clock = piece(c, base, 3.8, 28, clad(GOLD, GOLD));
  lathe(clock, c, [[21.2, 3.4], [24.2, 3.4], [25.6, 2.8], [27.0, 1.4], [27.8, 0.1]], 10);
  out.push(clock);

  // Iconic turquoise courtyard reflecting pool (howz) just west of the palace
  const howz = part(rect(-14, 14, -30, -14), base, 0.6, clad(MARBLE_WARM, TURQUOISE, 3));
  prism(howz, rect(-13, 13, -29, -15), 0.0, 0.55);
  out.push(howz);

  return out;
}

/** Placed Tehran landmarks: replace any coarse OSM/Overture massing within `replace` m and clear trees within `clear` m. */
export const PLACED: Placed[] = [
  { name: "Azadi Tower (برج آزادی)", at: [35.69973, 51.33807], clear: 38, replace: 42, model: azadiTower },
  { name: "Milad Tower (برج میلاد)", at: [35.74484, 51.37532], clear: 34, replace: 38, model: miladTower },
  { name: "Tabiat Bridge (پل طبیعت)", at: [35.75417, 51.42028], clear: 18, replace: 20, model: tabiatBridge },
  { name: "Shams-ol-Emareh (شمس‌العماره)", at: [35.67972, 51.42148], clear: 24, replace: 28, model: shamsOlEmareh },
];

export const LOOKS: Record<string, Record<string, string>> = {
  "برج آزادی": { "building:material": "marble", "building:colour": "#f5f2eb" },
  "Azadi Tower": { "building:material": "marble", "building:colour": "#f5f2eb" },
};
