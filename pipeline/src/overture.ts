/**
 * Overture Maps open building footprints (ODbL / CDLA-Permissive-2.0): fills gaps where OpenStreetMap
 * misses buildings or heights (e.g. Tehran, where OSM maps landmarks and major avenues well while Microsoft
 * and Google ML footprints in Overture fill residential blocks).
 *
 * Uses the `overturemaps` Python CLI (`pip install overturemaps`) to stream only the area's bounding box
 * from Overture's cloud-hosted GeoParquet release into `data/raw/<area>/overture_buildings.geojson`.
 */
import { execFileSync } from "node:child_process";
import { existsSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { RAW, readJson } from "./paths.ts";

export interface OvertureFeature {
  ring: Array<[number, number]>; // [lon, lat]
  height: number | null;
  floors: number | null;
  tags: Record<string, string>;
}

/** Download Overture Maps buildings for `bbox` [s, w, n, e] (with a small margin) into `data/raw/<area>/`. */
export function fetchOverture(areaName: string, bbox: [number, number, number, number]) {
  const file = join(RAW, areaName, "overture_buildings.geojson");
  if (existsSync(file)) return file;
  const [s, w, n, e] = bbox, m = 0.002;
  const tmp = `${file}.tmp`;
  rmSync(tmp, { force: true });
  console.log(`  downloading Overture Maps buildings for ${areaName}…`);
  execFileSync("overturemaps", [
    "download",
    `--bbox=${(w - m).toFixed(5)},${(s - m).toFixed(5)},${(e + m).toFixed(5)},${(n + m).toFixed(5)}`,
    "-f", "geojson",
    "--type=building",
    "-o", tmp,
  ], { stdio: "inherit" });
  renameSync(tmp, file);
  rmSync(`${tmp}.state`, { force: true });
  return file;
}

/** Map an Overture building class/subtype to the OSM `building` tag values scene.ts understands. */
function buildingTag(cls?: string | null, subtype?: string | null): string {
  const v = (cls || subtype || "").toLowerCase();
  if (/^(apartments|residential|house|detached|terrace|semidetached_house|bungalow)$/.test(v)) return v;
  if (/^(commercial|retail|office|hotel|supermarket|kiosk)$/.test(v)) return v;
  if (/^(industrial|warehouse|factory|shed|garage|garages|hangar)$/.test(v)) return v;
  if (/^(mosque|church|temple|religious|cathedral|chapel)$/.test(v)) return v === "religious" ? "mosque" : v;
  if (/^(school|university|college|education|hospital|civic|public|government|museum)$/.test(v)) return v === "education" ? "school" : v === "government" ? "public" : v;
  return "yes";
}

/** Read the area's downloaded Overture buildings as rings + OSM-compatible tags. */
export function loadOvertureBuildings(areaName: string): OvertureFeature[] {
  const file = join(RAW, areaName, "overture_buildings.geojson");
  if (!existsSync(file)) return [];
  const fc = readJson<{ features?: Array<{ geometry?: { type: string; coordinates: any }; properties?: Record<string, any> }> }>(file);
  const out: OvertureFeature[] = [];
  for (const f of fc.features ?? []) {
    const g = f.geometry, p = f.properties ?? {};
    if (!g || p.is_underground) continue;
    const polys: number[][][][] = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    const height = typeof p.height === "number" && Number.isFinite(p.height) && p.height > 1.5 ? p.height : null;
    const floors = typeof p.num_floors === "number" && Number.isFinite(p.num_floors) && p.num_floors > 0 ? p.num_floors : null;
    const tags: Record<string, string> = { building: buildingTag(p.class, p.subtype) };
    if (height) tags.height = String(height);
    if (floors) tags["building:levels"] = String(floors);
    if (typeof p.facade_color === "string" && p.facade_color) tags["building:colour"] = p.facade_color;
    if (typeof p.roof_color === "string" && p.roof_color) tags["roof:colour"] = p.roof_color;
    if (typeof p.roof_shape === "string" && p.roof_shape) tags["roof:shape"] = p.roof_shape;
    if (typeof p.facade_material === "string" && p.facade_material) tags["building:material"] = p.facade_material;
    if (typeof p.roof_material === "string" && p.roof_material) tags["roof:material"] = p.roof_material;
    for (const poly of polys) {
      const outer = poly[0];
      if (!outer || outer.length < 4) continue;
      out.push({ ring: outer.map(([lon, lat]) => [lon, lat]), height, floors, tags });
    }
  }
  return out;
}
