/**
 * Regions and cities of Isometric World. Pure data, shared by the pipeline and the web viewer.
 *
 * A REGION is one flat map: one orthographic camera in a local East-North-Up frame at its origin,
 * one tile pyramid (web/public/regions/<id>/). A flat map is accurate to ~1° of building lean at
 * 100 km from its origin, so a region can hold all cities within ~150 km and you scroll between them.
 * Far-apart cities get their own region (joined later by a world overview).
 *
 * A CITY is a named view into a region: /<city-slug> opens the region centred on it.
 */

import type { StyleName } from "./styles.ts";

export interface Region {
  title: string;
  /** ENU origin. Fixed forever once tiles exist: changing it moves every tile of the region. */
  origin: { lat: number; lon: number; h: number };
  /** Compass bearing the camera looks toward (pick it diagonal to the main street grid). */
  headingDeg: number;
  /** OSM country (name:en of the admin_level=2 area) and municipality names (admin_level=8) for the border overlay. */
  country: string;
  municipalities: string[];
  /** admin_level values of the border overlay's municipalities (default ["8"]; a city-county like Stuttgart is 6). */
  adminLevels?: string[];
  /**
   * Where `boundaries` reads the borders: Overpass (default), or the region's `osmExtract`. The extract only
   * holds what Geofabrik cut: use it when every municipality lies well inside it (Croatia for Zagreb).
   */
  boundariesFrom?: "overpass" | "extract";
  /**
   * Airliners on final approach drawn over the map (optional): runway threshold, true heading,
   * threshold ellipsoid height (default 0) and the stretch drawn in metres before the threshold
   * (default 22000 → 7000; negative = past it, on the runway), and optionally braking after touchdown (m/s²;
   * default none: the plane rolls on at approach speed). web/src/scripts/sky.ts.
   */
  airport?: {
    lat: number; lon: number; runwayHeadingDeg: number; h?: number; from?: number; to?: number; brake?: number;
    /**
     * Ground traffic (web/src/scripts/airport.ts): bbox [s, w, n, e] of the OSM taxi network that export
     * writes to data/airport.<hash>.json, and the stand refs jets park at (regex). Then airliners land, taxi
     * to a stand, push back and take off from the threshold end of the same runway instead of fading out.
     */
    ground?: { bbox: [number, number, number, number]; stands: string };
  };
  /**
   * Local rolling stock for the animated trains (export.ts exportTrains, web/src/scripts/trains.ts). Unset: route=tram
   * lines run as Stadtbahn (kind 0) in Stuttgart's SSB and DB looks. "zet": route=tram lines are street trams
   * (kind 4: ZET TMK 2200 and ČKD T4 sets at city speeds), mainline trains in HŽPP colours, and the funiculars
   * (railway=funicular, no route relation) shuttle their cars (kind 5). `night`: refs of night-only lines, left
   * out (the map shows the day); `interval`: minutes between trams of a line (default `tramInterval`).
   * `mainline`: where route relations are single trains rather than lines (HŽPP: "Vlak 983"), refs matching `line`
   * are lines running every `every` min, the others single trains `single` min apart (a few a day: rarely seen).
   */
  rail?: {
    stock: "zet" | "mpk"; tramInterval: number; interval?: Record<string, number>; night?: string[];
    mainline?: { line: string; every: number; single: number };
  };
  /** Squares the pigeon flocks wheel over (web/src/scripts/sky.ts Pigeons), lat/lon; Tel Aviv has its parakeets instead. */
  pigeons?: Array<[number, number]>;
  /**
   * Viewer effects (web/src/scripts): fly, a biplane to fly over the map (fly.ts; a button and F take off and
   * land); clouds, their shadows drifting over the map (clouds.ts); search, a box finding streets and places by
   * name (search.ts; export.ts writes the index).
   */
  effects?: { fly?: boolean; clouds?: boolean; search?: boolean; landmarks?: boolean };
  /**
   * Life on the map (web/src/scripts). `vehicles: "detailed"`: cars drawn as body and cabin with windows and
   * lights (hatchbacks, saloons, SUVs, vans), buses with their window band, shadows cast like the render's
   * (traffic.ts). `coaches`: a tourist site's coach parks, each a row of parked coaches as measured on the
   * orthophoto (its centre, the coaches' heading and the row's direction in compass °, how many, metres
   * apart); coaches drive to and from them on the roads. `pigeons`: squares with a flock pecking on the paving
   * and taking off now and then (pigeons.ts; the region's `pigeons` are flocks wheeling in the air instead).
   * `foreground` (styled look): the render also writes what stands higher than a car (crowns, walls and roofs
   * above ~2.5 m), exported as the "fg" tile layer and drawn back over the vehicles (foreground.ts), so they
   * pass under trees and behind houses, partly covered, instead of fading out there.
   */
  life?: {
    vehicles?: "detailed";
    palette?: "tehran";
    foreground?: boolean;
    coaches?: Array<{ name: string; at: [number, number]; heading: number; row: number; count: number; step: number }>;
    pigeons?: Array<{ name: string; at: [number, number]; r: number; count: number }>;
    /** horse-drawn carriages walking round a closed loop of [lat, lon] (carriages.ts: Kraków's dorożki round Rynek Główny) */
    carriages?: { loop: Array<[number, number]>; count: number };
  };
  /** Small airfield with light aircraft taking off, flying its routes and landing (optional). web/src/scripts/sky.ts. */
  airfield?: Airfield;
  /** Rotating rooftop signs, drawn in 3D over the map (web/src/scripts/sky.ts `Signs`). */
  signs?: RoofSign[];
  /** Credit lines (video mode and footer). */
  credits: string[];
  /** Geoid undulation at the origin (EGM2008, m): sea level as ellipsoid height. */
  geoidM: number;
  /** Typical ground ellipsoid height (m): area outlines and the first guess before the terrain is known. */
  groundH: number;
  /**
   * Ellipsoid height (m) the height pass counts from: it stores 0…655 m above `heightBase - 100`
   * (cm, 16 bit), so a hilly region shifts it to keep its valleys and towers in range. Default 0.
   */
  heightBase?: number;
  /**
   * Where buildings, trees and terrain come from beyond OSM (data only; how they are drawn is `look`):
   *   "tlv"      Tel Aviv-Yafo municipal GIS (buildings + canopy), Copernicus GLO-30 terrain
   *   "lgl"      LGL Baden-Württemberg open data: LoD2 buildings, nDOM1 tree crowns, DGM1 terrain
   *   "zg3d"     City of Zagreb ZG3D 2022 LoD2 buildings (zg3d.ts), OSM trees, Copernicus GLO-30 terrain
   *   "gugik"    GUGiK (Poland) open data: LoD2 + LoD1 2024 buildings with their BDOT10k function, the buildings
   *              they lack from BDOT10k and OSM outlines (roofs fitted to the NMPT: fitroof.ts), tree crowns from
   *              NMPT − NMT, NMT terrain (gugik.ts; the powiats in `teryt`)
   *   "overture" OpenStreetMap buildings + Overture Maps building footprints/heights, OSM trees, Copernicus GLO-30 terrain
   *   unset      OSM buildings and trees, Copernicus GLO-30 terrain
   */
  sources?: "tlv" | "lgl" | "zg3d" | "gugik" | "overture";
  /** sources "gugik": TERYT codes of the powiats (counties) whose buildings the areas need, e.g. ["1219"]. */
  teryt?: string[];
  /**
   * How the map is drawn:
   *   "painted"  (default) the render is only the input: every window is repainted by the image model (paint.ts)
   *   "styled"   the renderer draws the finished look itself (STYLED in page/renderer.ts): LoD2 roofs and
   *              facades, hillshade, outlines, OSM roof/facade colours, landmarks, tunnel portals, bridge models
   * Only the styled look draws LoD2 meshes, so a region with LoD2 buildings ("lgl") needs "styled".
   */
  look?: "painted" | "styled";
  /** look "styled": the preset in styles.ts (shadows, palettes…; default "stuttgart"). */
  style?: StyleName;
  /** OSM from this Geofabrik .osm.pbf extract (osmlocal.ts) instead of the Overpass API. */
  osmExtract?: string;
  /**
   * Shape of the map (outline.ts): the union of OSM boundary relations (from `osmExtract`) plus extra
   * boxes [s, w, n, e]. Only tiles inside are fetched and rendered, and the map edge fades along its
   * outer border (not along borders between the relations). Default: the areas' bboxes.
   */
  outline?: {
    relations: number[];
    add?: Array<[number, number, number, number]>;
    /** Box [s, w, n, e] the relations are cut to (a mountain beyond the height pass's range stays out). */
    clip?: [number, number, number, number];
  };
}

/** [lat, lon] or [lat, lon, metres above the field (default `agl`)] */
type Fix = [number, number] | [number, number, number];

/**
 * A small airfield (Echo-class planes and ultralights), one runway direction. A flight is one of:
 *   departure  take off, `out`, one of `exits` (fades out)
 *   arrival    one of `entries` (fades in), `in`, land
 *   circuit    take off, `out`, `circuit`, `in`, land
 */
/** A three-pointed star in a ring on a mast, turning about the vertical (the Bonatzbau tower's). */
export interface RoofSign {
  /** foot of the mast: roof centre, ellipsoid height (m) */
  lat: number; lon: number; h: number;
  diameterM: number; mastM: number; rpm: number;
}

export interface Airfield {
  /** threshold of the landing/take-off direction and the far runway end: [lat, lon, ellipsoid h] */
  runway: [[number, number, number], [number, number, number]];
  /** height of the route legs above the threshold (m) */
  agl: number;
  out: Fix[]; exits: Fix[][]; circuit: Fix[]; in: Fix[]; entries: Fix[][];
}

export interface City {
  title: string;
  region: string;
  /** Opening view: centre and on-screen width in metres. */
  center: [number, number];
  widthM: number;
  /** Optional opening ground ellipsoid height (m); defaults to region.groundH. */
  h?: number;
}

export const REGIONS: Record<string, Region> = {
  tehran: {
    title: "Tehran",
    origin: { lat: 35.69974, lon: 51.33806, h: 0 }, // Azadi Tower (برج آزادی)
    headingDeg: 332,
    country: "Iran",
    municipalities: [
      "منطقه ۱ شهر تهران", "منطقه ۲ شهر تهران", "منطقه ۳ شهر تهران", "منطقه ۴ شهر تهران",
      "منطقه ۵ شهر تهران", "منطقه ۶ شهر تهران", "منطقه ۷ شهر تهران", "منطقه ۸ شهر تهران",
      "منطقه ۹ شهر تهران", "منطقه ۱۰ شهر تهران", "منطقه ۱۱ شهر تهران", "منطقه ۱۲ شهر تهران",
      "منطقه ۱۳ شهر تهران", "منطقه ۱۴ شهر تهران", "منطقه ۱۵ شهر تهران", "منطقه ۱۶ شهر تهران",
      "منطقه ۱۷ شهر تهران", "منطقه ۱۸ شهر تهران", "منطقه ۱۹ شهر تهران", "منطقه ۲۰ شهر تهران",
      "منطقه ۲۱ شهر تهران", "منطقه ۲۲ شهر تهران",
    ],
    adminLevels: ["9"],
    boundariesFrom: "extract",
    airport: { lat: 35.6845503, lon: 51.3336965, runwayHeadingDeg: 289.7, h: 1185, from: 6500, to: -2600, brake: 2.3 },
    pigeons: [[35.69974, 51.33806], [35.77883, 51.41288], [35.75417, 51.42028]],
    effects: { fly: true, clouds: true, search: true, landmarks: true },
    life: {
      vehicles: "detailed",
      palette: "tehran",
      foreground: true,
      pigeons: [
        { name: "Azadi Square (میدان آزادی)", at: [35.69974, 51.33806], r: 34, count: 28 },
        { name: "Mellat Park (بوستان ملت)", at: [35.77883, 51.41288], r: 30, count: 22 },
        { name: "Tabiat Bridge & Ab-o-Atash (پل طبیعت)", at: [35.75417, 51.42028], r: 28, count: 20 },
      ],
    },
    credits: [
      "Map data © OpenStreetMap contributors · Buildings: Overture Maps Foundation (ODbL / CDLA-Permissive-2.0)",
      "Terrain: Copernicus DEM © DLR, Airbus DS",
    ],
    osmExtract: "https://download.geofabrik.de/asia/iran-latest.osm.pbf",
    geoidM: -17.5,
    groundH: 1170,
    heightBase: 1200,
    sources: "overture",
    look: "styled",
    style: "tehran",
  },
};

export const CITIES: Record<string, City> = {
  tehran: { title: "Tehran · Azadi Square", region: "tehran", center: [35.69974, 51.33806], widthM: 1800 },
  "mellat-park": { title: "Tehran · Mellat Park", region: "tehran", center: [35.77883, 51.41288], widthM: 1500, h: 1475 },
  "tabiat-bridge": { title: "Tehran · Tabiat Bridge", region: "tehran", center: [35.75417, 51.42028], widthM: 1400, h: 1410 },
  "milad-tower": { title: "Tehran · Milad Tower", region: "tehran", center: [35.74484, 51.37532], widthM: 1500, h: 1380 },
};

export const DEFAULT_CITY = "mellat-park";
