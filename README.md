# Isometric Tehran · تهران ایزومتریک

An interactive isometric 3D map of **Tehran** built from open data (OpenStreetMap, Overture Maps Foundation, and Copernicus DEM) with hand-modeled landmarks, live Tehran street life, and interactive toys.

**Live map:** https://dawood234.github.io/isometric-tehran/

## Covered Neighborhoods & Landmarks
- **Mellat Park, Valiasr Street & Jordan** (`/mellat-park`) — Mellat Park lake & footbridge, Mellat Park Cineplex, Sabet Pasal Palace, Valiasr sycamores, and Niayesh Expressway.
- **Tabiat Bridge & Abbas Abad** (`/tabiat-bridge`) — Hand-modeled 3-level curving diagrid bridge spanning Modarres Expressway, seamlessly connected north to Mellat Park.
- **Milad Tower & Gisha** (`/milad-tower`) — Hand-modeled 435 m tower with turquoise octagonal plaza and 12-storey lotus head.
- **Azadi Square & Mehrabad Approach** (`/tehran`) — Hand-modeled 45 m Esfahan-marble Azadi Tower, turquoise base pools, Persian garden paths, and Mehrabad Airport (OIII) Runway 29R approaches.

## Interactive Features & Shortcuts
- **`M`** — Atmosphere Switcher: Alborz Morning, Tehran Sunset, **Tehran Night Lights** (headlights, taillights & illuminated landmarks), and **Alborz Snow**.
- **`T`** — Drive a **Yellow Tehran Peykan Taxi** (`WASD`/Arrows, `Shift` turbo, `Space` Peykan horn `بوق!`) with live passenger pickup/drop-off fares — or click any live car, motorcycle, or red BRT bus to **Ride-Along**.
- **`L`** — Bilingual **Tehran Landmarks · نشانه‌های تهران** guide drawer.
- **`/`** — Bilingual Persian & English street/place search (with Persian/Arabic character folding).
- **`G`** — **"Find It in Tehran · پیدا کن"** scavenger hunt mini-game with confetti bursts.
- **`P`** — Drop a custom shareable note pin (`?pin=`) or download a framed **Isometric Tehran Postcard PNG**.
- **`F`** — Fly a biplane over Tehran.

## Local Development
```bash
npm install
npm run dev
```

## Building & Rendering a New Tehran Patch
```bash
npm run fetch -- tehran-golestan
npm run ground -- tehran-golestan
npm run scene -- tehran-golestan
npm run render -- tehran-golestan --ss 1 -j 2
npm run export -- tehran-azadi tehran-mellat tehran-tabiat tehran-milad tehran-golestan
```

## License & Credits
Source code is MIT-licensed (see `LICENSE`); built on top of the open-source [Isometric World](https://github.com/krasun/isometricworld) rendering architecture. Open map data credits are listed in `ATTRIBUTION.md`.
