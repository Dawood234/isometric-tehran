/**
 * Live "Any Neighborhood on Earth" 3D World Streamer (OpenStreetMap Overpass + Nominatim)
 * - Default Mellat Park & Valiasr loads instantly from bundled /mellat-3d.json
 * - Pick ANY other neighborhood (search Persian/English, paste Google Maps link/coords, or click the interactive map!)
 *   and stream its real 3D buildings, streets, street signs, parks & lakes straight into Three.js!
 */
import type { MellatCityData } from "./models.ts";

export interface PlacePreset {
  name: string;
  fa: string;
  emoji: string;
  lat: number;
  lon: number;
  bundled?: boolean;
}

export const PLACE_PRESETS: PlacePreset[] = [
  { name: "Mellat Park & Valiasr", fa: "پارک ملت و ولیعصر", emoji: "🌳", lat: 35.77883, lon: 51.41288, bundled: true },
  { name: "Tabiat Bridge", fa: "پل طبیعت و آب و آتش", emoji: "🌉", lat: 35.7540, lon: 51.4203 },
  { name: "Milad Tower & Gisha", fa: "برج میلاد و گیشا", emoji: "🗼", lat: 35.7448, lon: 51.3753 },
  { name: "Azadi Square", fa: "میدان آزادی", emoji: "🏛️", lat: 35.6997, lon: 51.3380 },
  { name: "Tajrish Bazaar", fa: "میدان تجریش", emoji: "🏔️", lat: 35.8045, lon: 51.4281 },
  { name: "Vanak Square", fa: "میدان ونک", emoji: "🏙️", lat: 35.7575, lon: 51.4100 },
  { name: "Saadat Abad", fa: "سعادت آباد", emoji: "🏘️", lat: 35.7815, lon: 51.3755 },
  { name: "Times Square, NYC", fa: "میدان تایمز", emoji: "🗽", lat: 40.7580, lon: -73.9855 },
  { name: "Shibuya, Tokyo", fa: "شیبویا توکیو", emoji: "🗾", lat: 35.6595, lon: 139.7004 },
  { name: "Eiffel Tower, Paris", fa: "برج ایفل پاریس", emoji: "🗼", lat: 48.8584, lon: 2.2945 },
];

export interface SearchResult {
  name: string;
  sub: string;
  lat: number;
  lon: number;
}

/** Parse Google Maps URLs (@lat,lon or q=lat,lon) or raw "35.7788, 51.4128" coordinates */
export function parseCoordsInput(input: string): { lat: number; lon: number } | null {
  const s = input.trim();
  const atMatch = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) return { lat: Number(atMatch[1]), lon: Number(atMatch[2]) };
  const rawMatch = s.match(/(-?\d{1,2}\.\d{2,})\s*[,\s]\s*(-?\d{1,3}\.\d{2,})/);
  if (rawMatch) {
    const lat = Number(rawMatch[1]), lon = Number(rawMatch[2]);
    if (Math.abs(lat) <= 85 && Math.abs(lon) <= 180) return { lat, lon };
  }
  return null;
}

/** Free Nominatim search (supports Persian & English places/addresses worldwide!) */
export async function searchPlace(query: string): Promise<SearchResult[]> {
  const coords = parseCoordsInput(query);
  if (coords) {
    return [{ name: `Pinned Spot (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)})`, sub: "Exact GPS Coordinates", ...coords }];
  }
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=en,fa&q=${encodeURIComponent(query)}`;
  const r = await fetch(url);
  if (!r.ok) return [];
  const rows = (await r.json()) as Array<{ display_name: string; lat: string; lon: string }>;
  return rows.map((row) => {
    const parts = row.display_name.split(",").map((p) => p.trim());
    return {
      name: parts[0] || query,
      sub: parts.slice(1, 3).join(", "),
      lat: Number(row.lat),
      lon: Number(row.lon),
    };
  });
}

const OVERPASS_MIRRORS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];

type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
  members?: Array<{ type?: string; ref?: number; role?: string; geometry?: Array<{ lat: number; lon: number }> }>;
};

/** Stream real 3D buildings, streets, parks, lakes & street names for ANY (lat, lon) on Earth! */
export async function fetchNeighborhood3D(lat: number, lon: number, name: string, basePath: string): Promise<MellatCityData> {
  // Use instant bundled high-detail Mellat Park dataset if within 180m of Mellat Park!
  if (Math.hypot((lat - 35.77883) * 110574, (lon - 51.41288) * 90000) < 180) {
    const r = await fetch(`${basePath}/mellat-3d.json`);
    if (r.ok) return (await r.json()) as MellatCityData;
  }

  const cacheKey = `mellat-blox-osm2:${lat.toFixed(4)},${lon.toFixed(4)}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as MellatCityData;
  } catch { /* ignore */ }

  const MX = 111320 * Math.cos((lat * Math.PI) / 180), MZ = 110574;
  const toXZ = (la: number, lo: number): [number, number] => [
    Math.round((lo - lon) * MX * 10) / 10,
    Math.round(-(la - lat) * MZ * 10) / 10,
  ];

  let elements: OsmElement[] | null = null;
  let radiusUsed = 260;

  // 1. Primary: Official OpenStreetMap core API (~1.0-1.5s globally, full CORS, zero rate-limit flakiness!)
  for (const rMeters of [260, 180]) {
    const dLat = rMeters / MZ;
    const dLon = rMeters / MX;
    const bbox = `${(lon - dLon).toFixed(5)},${(lat - dLat).toFixed(5)},${(lon + dLon).toFixed(5)},${(lat + dLat).toFixed(5)}`;
    try {
      const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bbox}`, {
        signal: AbortSignal.timeout(10000),
      });
      if (r.ok) {
        const j = (await r.json()) as { elements?: OsmElement[] };
        if (j.elements?.length) { elements = j.elements; radiusUsed = rMeters; break; }
      }
    } catch { /* try tighter bbox or Overpass fallback */ }
  }

  // 2. Fallback: Overpass mirrors if core map API had a transient hiccup
  if (!elements) {
    const R = 280;
    const query = `[out:json][timeout:12];(
      way["building"](around:${R},${lat},${lon});
      way["highway"](around:${R},${lat},${lon});
      way["leisure"~"park|garden|playground|pitch"](around:${R + 50},${lat},${lon});
      way["landuse"~"grass|meadow|recreation_ground|forest"](around:${R + 50},${lat},${lon});
      way["natural"="water"](around:${R + 60},${lat},${lon});
    );out body geom;`;
    for (const endpoint of OVERPASS_MIRRORS) {
      try {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(11000),
        });
        if (r.ok) {
          const j = (await r.json()) as { elements?: OsmElement[] };
          if (j.elements?.length) { elements = j.elements; radiusUsed = R; break; }
        }
      } catch { /* try next mirror */ }
    }
  }
  if (!elements) throw new Error("OpenStreetMap busy — try again in a second!");

  // Resolve node/way lookup tables (for OSM map.json) while also supporting inline Overpass geometry!
  const nodeXZ = new Map<number, [number, number]>();
  const wayXZ = new Map<number, Array<[number, number]>>();
  for (const el of elements) {
    if (el.type === "node" && el.lat !== undefined && el.lon !== undefined) {
      nodeXZ.set(el.id, toXZ(el.lat, el.lon));
    }
  }
  for (const el of elements) {
    if (el.type === "way") {
      if (el.geometry?.length) {
        wayXZ.set(el.id, el.geometry.map((p) => toXZ(p.lat, p.lon)));
      } else if (el.nodes?.length) {
        const pts: Array<[number, number]> = [];
        for (const nid of el.nodes) {
          const pt = nodeXZ.get(nid);
          if (pt) pts.push(pt);
        }
        if (pts.length >= 2) wayXZ.set(el.id, pts);
      }
    }
  }

  const buildings: MellatCityData["buildings"] = [];
  const parks: MellatCityData["parks"] = [];
  const waters: MellatCityData["waters"] = [];
  const roads: MellatCityData["roads"] = [];
  const labels: NonNullable<MellatCityData["labels"]> = [];
  const seenRoad = new Set<string>();
  const seenName = new Set<string>();

  for (const el of elements) {
    const tags = el.tags;
    if (!tags) continue;
    let rings: Array<Array<[number, number]>> = [];
    if (el.type === "way") {
      const pts = wayXZ.get(el.id);
      if (pts) rings = [pts];
    } else if (el.type === "relation" && el.members) {
      for (const m of el.members) {
        if (m.role && m.role !== "outer") continue;
        if (m.geometry?.length) rings.push(m.geometry.map((p) => toXZ(p.lat, p.lon)));
        else if (m.type === "way" && m.ref) {
          const wp = wayXZ.get(m.ref);
          if (wp) rings.push(wp);
        }
      }
    }

    for (const pts of rings) {
      if (pts.length < 2) continue;
      if (tags.building && pts.length >= 4 && buildings.length < 360) {
        const ring = pts.slice(0, -1);
        const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
        const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
        if (Math.hypot(cx, cz) > 340) continue;
        const hRaw = parseFloat(tags.height ?? "")
          || (parseFloat(tags["building:levels"] ?? "") ? parseFloat(tags["building:levels"]) * 3.6 : 9 + (Math.abs(Math.round(cx * 7 + cz * 13)) % 18));
        const h = Math.round(Math.max(4.5, Math.min(80, hRaw)) * 10) / 10;
        const step = ring.length > 14 ? Math.ceil(ring.length / 12) : 1;
        const simp = ring.filter((_, i) => i % step === 0);
        if (simp.length >= 3) buildings.push({ p: simp, h });
        const bName = tags["name:en"] || tags.name;
        if (bName && !seenName.has(bName) && labels.length < 14 && Math.hypot(cx, cz) < 240) {
          seenName.add(bName);
          labels.push({ x: Math.round(cx), z: Math.round(cz), y: h + 3.5, t: bName, k: "b" });
        }
      } else if (tags.highway) {
        const hw = tags.highway;
        if (/^(steps|bridleway|corridor|elevator|bus_stop|crossing|traffic_signals)$/.test(hw)) continue;
        const w = /^(motorway|trunk|primary)/.test(hw) ? 14 : /^(secondary|tertiary)/.test(hw) ? 10 : /^(residential|unclassified|service|living_street)/.test(hw) ? 6.5 : 3.2;
        const k = /^(footway|path|pedestrian|cycleway|track)/.test(hw) ? "path" : "road";
        roads.push({ p: pts, w, k });
        const rn = tags["name:en"] || tags.name;
        if (k === "road" && rn && !seenRoad.has(rn) && labels.length < 22) {
          const mid = pts[Math.floor(pts.length / 2)];
          if (Math.hypot(mid[0], mid[1]) < 220) {
            seenRoad.add(rn);
            const disp = tags.name && tags["name:en"] && tags.name !== tags["name:en"] ? `${tags["name:en"]} · ${tags.name}` : rn;
            labels.push({ x: Math.round(mid[0]), z: Math.round(mid[1]), y: 10.5, t: `🛣️ ${disp}`, k: "r" });
          }
        }
      } else if (tags.natural === "water" || tags.water) {
        if (pts.length >= 4) waters.push(pts.filter((_, i) => i % Math.max(1, Math.ceil(pts.length / 40)) === 0));
      } else if (
        /^(park|garden|playground|pitch)$/.test(tags.leisure ?? "")
        || /^(grass|meadow|recreation_ground|forest|village_green)$/.test(tags.landuse ?? "")
      ) {
        if (pts.length >= 4) {
          parks.push(pts.filter((_, i) => i % Math.max(1, Math.ceil(pts.length / 40)) === 0));
          const pn = tags["name:en"] || tags.name;
          if (pn && !seenName.has(pn) && labels.length < 24) {
            seenName.add(pn);
            const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
            const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
            labels.push({ x: Math.round(cx), z: Math.round(cz), y: 8.5, t: `🌳 ${pn}`, k: "p" });
          }
        }
      }
    }
  }

  const out: MellatCityData = { name, center: [lat, lon], radius: radiusUsed, buildings, parks, waters, roads, labels };
  try { sessionStorage.setItem(cacheKey, JSON.stringify(out)); } catch { /* ignore */ }
  return out;
}

/** Lightweight Interactive OSM Click-to-Drop-Pin Map Picker (0 external libraries!) */
export function mountMiniMapPicker(
  container: HTMLElement,
  initLat: number,
  initLon: number,
  onPick: (lat: number, lon: number) => void,
) {
  let lat = initLat, lon = initLon, zoom = 14;
  const W = 400, H = 210;
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:100%;height:210px;border-radius:14px;overflow:hidden;border:2px solid rgba(56,189,248,0.5);background:#0f172a;cursor:crosshair;touch-action:none;";
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  c.style.cssText = "width:100%;height:100%;display:block;";
  wrap.appendChild(c);

  const ctrl = document.createElement("div");
  ctrl.style.cssText = "position:absolute;top:8px;right:8px;display:flex;gap:4px;";
  ctrl.innerHTML = `<button type="button" data-z="1" style="width:28px;height:28px;border:0;border-radius:8px;background:rgba(15,23,42,0.88);color:#fff;font-weight:900;cursor:pointer">+</button><button type="button" data-z="-1" style="width:28px;height:28px;border:0;border-radius:8px;background:rgba(15,23,42,0.88);color:#fff;font-weight:900;cursor:pointer">−</button>`;
  wrap.appendChild(ctrl);

  const hint = document.createElement("div");
  hint.style.cssText = "position:absolute;left:8px;bottom:8px;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,0.86);color:#facc15;font:700 11px ui-sans-serif,sans-serif;pointer-events:none;";
  hint.textContent = "Drag to pan · Click ANY street to drop 📍 Pin";
  wrap.appendChild(hint);
  container.appendChild(wrap);

  const ctx = c.getContext("2d")!;
  const tileCache = new Map<string, HTMLImageElement>();

  const latLonToTile = (la: number, lo: number, z: number) => {
    const n = 2 ** z;
    const x = ((lo + 180) / 360) * n;
    const rad = (la * Math.PI) / 180;
    const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
    return [x, y];
  };
  const tileToLatLon = (x: number, y: number, z: number) => {
    const n = 2 ** z;
    const lo = (x / n) * 360 - 180;
    const la = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
    return [la, lo];
  };

  const draw = () => {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, W, H);
    const [cx, cy] = latLonToTile(lat, lon, zoom);
    const t0x = Math.floor(cx - W / 512) - 1, t1x = Math.ceil(cx + W / 512) + 1;
    const t0y = Math.floor(cy - H / 512) - 1, t1y = Math.ceil(cy + H / 512) + 1;
    const n = 2 ** zoom;
    for (let tx = t0x; tx <= t1x; tx++) {
      for (let ty = t0y; ty <= t1y; ty++) {
        if (ty < 0 || ty >= n) continue;
        const wx = ((tx % n) + n) % n;
        const key = `${zoom}/${wx}/${ty}`;
        let img = tileCache.get(key);
        if (!img) {
          img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = draw;
          img.src = `https://tile.openstreetmap.org/${key}.png`;
          tileCache.set(key, img);
        }
        const dx = W / 2 + (tx - cx) * 256;
        const dy = H / 2 + (ty - cy) * 256;
        if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, dx, dy, 256, 256);
      }
    }
    // Center target pin
    ctx.fillStyle = "rgba(239,68,68,0.28)";
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ef4444"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    hint.textContent = `📍 ${lat.toFixed(4)}, ${lon.toFixed(4)} · Click street or drag`;
  };

  let down = false, moved = false, lx = 0, ly = 0;
  c.addEventListener("pointerdown", (e) => { down = true; moved = false; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    const rect = c.getBoundingClientRect();
    const scaleX = W / rect.width, scaleY = H / rect.height;
    const [tx, ty] = latLonToTile(lat, lon, zoom);
    const [nLat, nLon] = tileToLatLon(tx - (dx * scaleX) / 256, ty - (dy * scaleY) / 256, zoom);
    lat = Math.max(-80, Math.min(80, nLat)); lon = nLon;
    lx = e.clientX; ly = e.clientY;
    onPick(lat, lon);
    draw();
  });
  c.addEventListener("pointerup", (e) => {
    if (down && !moved) {
      const rect = c.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const py = ((e.clientY - rect.top) / rect.height) * H;
      const [tx, ty] = latLonToTile(lat, lon, zoom);
      const [nLat, nLon] = tileToLatLon(tx + (px - W / 2) / 256, ty + (py - H / 2) / 256, zoom);
      lat = nLat; lon = nLon;
      onPick(lat, lon);
      draw();
    }
    down = false;
  });
  ctrl.querySelectorAll<HTMLButtonElement>("button").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      zoom = Math.max(11, Math.min(17, zoom + Number(b.dataset.z)));
      draw();
    }));

  draw();
  return {
    setCenter(la: number, lo: number) { lat = la; lon = lo; draw(); },
  };
}
