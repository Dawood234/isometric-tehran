/**
 * Hand-modelled landmarks for the procedural (LoD2) look, where LoD2 and OSM building:parts are too coarse:
 * the registries below, matched by OSM `name`, merge every region's file in landmarks/ (stuttgart.ts …);
 * shared building blocks are in landmarks/shapes.ts. Shapes come from published dimensions; the Wikimedia
 * Commons photos in ATTRIBUTION.md were only looked at for proportions and colours.
 */
import { graduationTower } from "./landmarks/structures.ts";
import * as tehran from "./landmarks/tehran.ts";
import { CLAD, lathe, type P2, type Piece } from "./landmarks/shapes.ts";

export { lathe, type Piece };

export type Arcade = { facing: number; height: number; depth: number; spacing: number; r: number };

type V5 = [number, number, number, number, number];
export function arcade(b: { wall: number[]; base: number; footprint: P2[]; height: number }, a: Arcade): Piece[] {
  const az = (a.facing * Math.PI) / 180, n: P2 = [Math.sin(az), Math.cos(az)], t: P2 = [-n[1], n[0]];
  const dn = (v: number[]) => v[0] * n[0] + v[1] * n[1], dt = (v: number[]) => v[0] * t[0] + v[1] * t[1];
  const tris: V5[][] = [];
  for (let i = 0; i + 14 < b.wall.length; i += 15) tris.push([0, 1, 2].map((k) => b.wall.slice(i + k * 5, i + k * 5 + 5) as V5));
  const facingN = (tr: V5[]) => {
    const ux = tr[1][0] - tr[0][0], uy = tr[1][1] - tr[0][1], uz = tr[1][2] - tr[0][2], vx = tr[2][0] - tr[0][0], vy = tr[2][1] - tr[0][1], vz = tr[2][2] - tr[0][2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, L = Math.hypot(nx, ny) || 1;
    return Math.abs((nx * n[0] + ny * n[1]) / L);
  };
  const cand = tris.filter((tr) => facingN(tr) > 0.96);
  if (!cand.length) return [];
  const front = Math.max(...cand.flatMap((tr) => tr.map(dn)));
  const isFront = (tr: V5[]) => facingN(tr) > 0.96 && tr.every((v) => dn(v) > front - 1.5);
  const keep: number[] = [], hall: number[] = [];
  let s0 = Infinity, s1 = -Infinity;
  for (const tr of tris) {
    if (!isFront(tr)) { for (const v of tr) keep.push(...v); continue; }
    for (const v of tr) { s0 = Math.min(s0, dt(v)); s1 = Math.max(s1, dt(v)); }
    const lo: V5[] = [], hi: V5[] = [];
    for (let k = 0; k < 3; k++) {
      const p = tr[k], q = tr[(k + 1) % 3], fp = p[4] - a.height, fq = q[4] - a.height;
      (fp <= 0 ? lo : hi).push(p);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
        const f = fp / (fp - fq), x = p.map((c, j) => c + (q[j] - c) * f) as V5;
        lo.push(x); hi.push(x);
      }
    }
    for (let k = 1; k + 1 < hi.length; k++) for (const v of [hi[0], hi[k], hi[k + 1]]) keep.push(...v);
    for (let k = 1; k + 1 < lo.length; k++) for (const v of [lo[0], lo[k], lo[k + 1]])
      hall.push(v[0] - n[0] * a.depth, v[1] - n[1] * a.depth, v[2], v[3], v[4]);
  }
  b.wall.splice(0, b.wall.length, ...keep);
  if (!hall.length) return [];
  const SAND = [0.88, 0.8, 0.64], SHADE = [0.58, 0.52, 0.44];
  const hallP: Piece = { roof: [], wall: hall, footprint: b.footprint, height: a.height, base: b.base, look: { roof: null, wall: SHADE, style: 2 } };
  const at = (s: number, d: number, z: number) => [n[0] * d + t[0] * s, n[1] * d + t[1] * s, z];
  const floor: Piece = { roof: [], wall: [], footprint: b.footprint, height: 0.1, base: b.base, look: { roof: [0.5, 0.47, 0.42], wall: SHADE, style: 4 } };
  const z = b.base + 0.08, f0 = at(s0, front - a.depth, z), f1 = at(s1, front - a.depth, z), f2 = at(s1, front, z), f3 = at(s0, front, z);
  floor.roof.push(...f0, ...f1, ...f2, ...f0, ...f2, ...f3);
  const cols: Piece = { roof: [], wall: [], footprint: b.footprint, height: a.height, base: b.base, look: { roof: SAND, wall: SAND, style: CLAD } };
  const count = Math.max(2, Math.round((s1 - s0) / a.spacing)), step = (s1 - s0 - 2 * a.r) / (count - 1);
  for (let k = 0; k < count; k++) {
    const c = at(s0 + a.r + k * step, front - a.r - 0.15, 0), r = a.r, H = a.height;
    lathe(cols, [c[0], c[1]], [[0, r * 1.3], [0.5, r * 1.3], [0.5, r], [H - 0.7, r * 0.86], [H - 0.7, r * 1.25], [H, r * 1.25]], 10);
  }
  return [hallP, floor, cols];
}

export const LOOKS: Record<string, Record<string, string>> = { ...tehran.LOOKS };
export const ARCADES: Record<string, Arcade> = {};
export const TOWERS: Record<string, (c: P2, base: number) => Piece[]> = {};
export const TOPS: Record<string, (c: P2, top: number, headingDeg: number) => Piece[]> = {};

export type Rings = { outer: P2[][]; inner: P2[][] };
export type Structure = { ql: string; match: (t: Record<string, string>) => boolean; model: (r: Rings, ground: (x: number, y: number) => number, t: Record<string, string>) => Piece[] };
export const STRUCTURES: Structure[] = [
  { ql: `["man_made"="graduation_tower"]["building"]`, match: (t) => t.man_made === "graduation_tower" && !!t.building, model: graduationTower },
];

export type Placed = {
  name: string; at: [number, number]; clear: number; cut?: number; replace?: number; building?: { wall?: number[]; roof?: number[]; style?: number };
  model: (c: P2, base: number, ground: number) => Piece[];
};
export const PLACED: Placed[] = [...tehran.PLACED];

export interface MeshRef { roof: number[]; wall: number[]; footprint: P2[]; base: number; height: number }
export interface RebuildCtx { ring: P2[]; parts: Array<{ ring: P2[]; h: number; min: number; t: Record<string, string> }>; meshes: MeshRef[] }
export const PAINT: Record<string, { roof?: number[]; wall?: number[]; style?: number }> = {};
export const REBUILDS: Record<string, (ctx: RebuildCtx) => Piece[]> = {};
export const UMBRELLAS: Record<string, { pitch: number; r: number; color: number[] }> = {};
export function umbrellas(_ring: P2[], _ground: (x: number, y: number) => number, _spec: { pitch: number; r: number; color: number[] }, _inside: (p: P2, r: P2[]) => boolean): Piece[] { return []; }
