import { CAMERA, activeRegion, llhToPixel, useRegion } from "./camera.ts";
import { outlinePixels } from "./outline.ts";
import { REGIONS } from "./places.ts";

/** A rendered patch of Tehran; all pipeline steps work per area. */
export interface Area {
  title: string;
  region: string;
  /** south, west, north, east (WGS84) */
  bbox: [number, number, number, number];
  /** Optional cutaway level (unused in Tehran; kept for shared pipeline compatibility). */
  mine?: string;
  /** Optional local ground ellipsoid height (m) for sloped northern Tehran (defaults to region.groundH). */
  h?: number;
}

export const AREAS: Record<string, Area> = {
  /** Azadi Tower, Azadi Square gardens, Azadi BRT corridor, and Mehrabad Airport Runway 29R threshold (~2.4 × 2.5 km). */
  "tehran-azadi": { title: "Tehran · Azadi Square & Mehrabad Approach", region: "tehran", bbox: [35.683, 51.323, 35.707, 51.352] },
  /** Mellat Park, Valiasr Street, Jordan / Nelson Mandela Blvd, Mellat Cineplex, and Sabet Pasal Palace (~2.3 × 2.3 km). */
  "tehran-mellat": { title: "Tehran · Mellat Park · Valiasr · Jordan", region: "tehran", bbox: [35.768, 51.400, 35.789, 51.426], h: 1475 },
  /** Milad Tower (435 m) and Gisha / Shahrak-e Gharb hillside. */
  "tehran-milad": { title: "Tehran · Milad Tower & Gisha", region: "tehran", bbox: [35.736, 51.364, 35.754, 51.388], h: 1380 },
  /** Tabiat Bridge, Ab-o-Atash Park, Taleghani Park, and Modarres Expressway (overlaps seamlessly with tehran-mellat). */
  "tehran-tabiat": { title: "Tehran · Tabiat Bridge & Abbas Abad", region: "tehran", bbox: [35.745, 51.402, 35.771, 51.430], h: 1410 },
  /** Golestan Palace, Shams-ol-Emareh, and Grand Bazaar expansion patch. */
  "tehran-golestan": { title: "Tehran · Golestan Palace & Grand Bazaar", region: "tehran", bbox: [35.670, 51.406, 35.692, 51.434], h: 1150 },
};

/** Look up an area and switch the camera to its region: call before any projection. */
export function openArea(name: string): Area {
  const area = AREAS[name];
  if (!area) throw new Error(`unknown area ${name}`);
  useRegion(area.region);
  return area;
}

/** Typical ground ellipsoid height of the active region (area outlines, first guess before the terrain). */
export const groundH = () => REGIONS[activeRegion()].groundH;

type Pt = [number, number];

/** Area outline in global art pixels (the bbox projected at ground level: a slanted quad). */
export function areaPolygon(bbox: [number, number, number, number], h = groundH()): Pt[] {
  const [s, w, n, e] = bbox;
  return [[s, w], [s, e], [n, e], [n, w]].map(([lat, lon]) => llhToPixel(lat, lon, h));
}

export function inside([x, y]: Pt, poly: Pt[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Render tiles whose centre lies inside the area outline (and that touch the region's outline, if it has one). */
export function areaTiles(bbox: [number, number, number, number], h = groundH()) {
  const poly = areaPolygon(bbox, h), shape = outlinePixels(), T = CAMERA.tile;
  const inShape = (tx: number, ty: number) => !shape || [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]
    .some(([a, b]) => shape.some((r) => inside([(tx + a) * T, (ty + b) * T], r)));
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const out: Array<[number, number]> = [];
  for (let ty = Math.floor(Math.min(...ys) / CAMERA.tile); ty <= Math.floor(Math.max(...ys) / CAMERA.tile); ty++)
    for (let tx = Math.floor(Math.min(...xs) / CAMERA.tile); tx <= Math.floor(Math.max(...xs) / CAMERA.tile); tx++)
      if (inside([(tx + 0.5) * CAMERA.tile, (ty + 0.5) * CAMERA.tile], poly) && inShape(tx, ty)) out.push([tx, ty]);
  return out;
}

/** Distance (art px) from a point inside an outline to its nearest edge; 0 outside. */
export function insideDistance([x, y]: Pt, poly: Pt[]) {
  if (!inside([x, y], poly)) return 0;
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)) : 0;
    d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return d;
}
