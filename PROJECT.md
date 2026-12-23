# Project: Hemsedal Interactive Ski Map

## Architecture
A full-stack TypeScript web application displaying live open/closed status for all **22 ski lifts (elevators)** and **47 ski slopes (routes)** in **Hemsedal Skisenter**, sourced from SkiStar (`https://www.skistar.com/no/vare-skisteder/hemsedal/vinter-i-hemsedal/var-og-bakker/`), with a **Hybrid Dual-Mode Interactive Map** (Geographic Vector Map + Official Illustrated Piste Map) bidirectionally synchronized with a searchable, filterable Open & Closed list panel.

### System Data Flow
```
SkiStar Upstream (server-side only; no browser CORS):
  1. GET /__api/mapbox/slopes/hemsedalskisenter  (47/47 slopes WGS84 LineString/MultiLineString + live status)
  2. GET /__api/mapbox/lifts/hemsedalskisenter   (20/22 lifts WGS84 LineString + live status/hours)
  3. GET /Lpv/PistMap?lang=no&area=hemsedalskisenter (69/69 live statuses, lift hours, queues, pixel coords, dynamic map URL)
  4. GET /no/vare-skisteder/hemsedal/vinter-i-hemsedal/var-og-bakker/ (Topp/Dal weather, snow depth, daily report & timestamp)
         │
         ▼
Express + TypeScript Backend Proxy (`server/`, default port 3001)
  - Parses GeoJSON + Cheerio HTML, merges by canonical SkiStar ID (`l-*`, `s-*`)
  - Patches `l-512` (`S` Fjellnest 1) & `l-513` (`T` Fjellnest 2) WGS84 geometries from bundled OSM patch (`data/hemsedal-osm-patch.json`)
  - Enriches night-skiing (`lit`) flags from OSM patch
  - Computes deterministic collision offsets for twin-lift pairs (`A1/A2`, `B1/B2`, `M1/M2`) on the 2387×1440 Piste Map
  - Computes live open/closed totals directly from individual item `isOpen` flags (avoiding SkiStar's "for sesongen" header discrepancy)
  - 2-minute in-memory TTL cache + `?refresh=1` force refresh (with cooldown) + automatic graceful fallback to `data/` snapshot
  - Proxies & caches the dynamic SkiStar piste map JPEG at `GET /api/hemsedal/piste-map-image`
  - Serves production Vite bundle (`dist/`) in `pnpm start`
         │
         ▼
React + TypeScript + Vite Frontend (`src/`, dev port 5173 proxying `/api` → `3001`; prod served from `3001`)
  - HeaderBar: live open counters, Topp/Dal weather & snow depth bar, daily SkiStar report, freshness badge, manual Refresh, EN/NO toggle, Geo ↔ Piste Map mode toggle
  - SidebarPanel: instant search, Status/Category/Difficulty/Night-skiing filter chips, Open & Closed grouped lift/slope lists with lift hours, queue badges, difficulty icons & night-skiing icons
  - MapViewport:
      • Mode 1 (Default): GeographicMap (MapLibre GL JS over Kartverket `topograatone` / `topo` `{z}/{y}/{x}`, Esri `World_Imagery`, optional 3D Terrarium DEM terrain + south-facing perspective; vivid open lines vs dimmed dashed closed lines; popups, flyTo, legend)
      • Mode 2: PisteMapView (pan/zoom viewer over proxied SkiStar 2387×1440 piste map + 69 live open/closed pins at exact `(x, y)` coords with twin-lift separation)
  - Shared Selection & Filter Store: full bidirectional map ↔ list highlight, focus, and filter synchronization
```

---

## Code Layout
Strict exclusive ownership per milestone (concurrent workers MUST NOT write to files owned by another milestone):

```
/home/antigravity/
├── package.json                               # M1 (includes all runtime/dev/Playwright deps & scripts)
├── pnpm-lock.yaml                             # M1
├── tsconfig.json                              # M1
├── tsconfig.server.json                       # M1
├── vite.config.ts                             # M1
├── vitest.config.ts                           # M1
├── index.html                                 # M1
├── shared/                                    # M1
│   ├── types.ts                               # Canonical TypeScript interfaces & Zod schemas
│   └── constants.ts                           # Official SkiStar colors, Hemsedal bbox, tile URLs, twin-lift pairs
├── data/                                      # M1 (curated real Hemsedal static datasets, ZERO fake coords)
│   ├── hemsedal-osm-patch.json                # Verified OSM geometries for l-512 (S) & l-513 (T) + 17 lit slope IDs
│   ├── hemsedal-fallback-geometries.geojson   # Complete 69-feature (22 lifts + 47 slopes) WGS84 fallback
│   ├── hemsedal-fallback-status.json          # Bundled last-known-good Hemsedal status + 69 PistMap coords + weather/snow
│   └── fallback-piste-map.jpg                 # Optional local fallback JPEG (or fetched/cached copy of 2387x1440 map)
├── server/                                    # M2
│   ├── index.ts                               # Server entrypoint (listens on PORT || 3001, serves dist/ in prod)
│   ├── app.ts                                 # Express app factory createApp(options) for testable DI
│   ├── routes/
│   │   └── hemsedal.ts                        # /api/health, /api/hemsedal/status, /api/hemsedal/piste-map-image
│   └── services/
│       ├── skistarClient.ts                   # Upstream HTTP fetcher (Accept-Language: no, timeouts, error handling)
│       ├── parsers.ts                         # Cheerio parsers for /Lpv/PistMap & /var-og-bakker/ + GeoJSON validation
│       ├── merger.ts                          # Canonical ID join, OSM S/T patch, lit enrichment, twin-lift offsets, counts
│       └── cache.ts                           # 2-min TTL cache, force-refresh cooldown, snapshot fallback
├── src/                                       # M3 (shell/i18n/state/header/sidebar) + M4 (map engine)
│   ├── main.tsx                               # M3
│   ├── index.css                              # M3 (Tailwind CSS + design tokens)
│   ├── App.tsx                                # M3 (initial layout w/ MapViewport), wired with full MapViewport in M4
│   ├── api/
│   │   └── client.ts                          # M3 (fetch /api/hemsedal/status, refresh, error handling)
│   ├── i18n/
│   │   ├── translations.ts                    # M3 (EN & NO dictionaries; keeps authentic Norwegian proper names)
│   │   └── I18nContext.tsx                    # M3
│   ├── state/
│   │   ├── filters.ts                         # M3 (pure filter/search/grouping functions for lifts & slopes)
│   │   └── ResortContext.tsx                  # M3 (data fetching, refresh, filters, selectedId, hoveredId, mapMode)
│   └── components/
│       ├── HeaderBar.tsx                      # M3 (counters, weather/snow bar, daily report, refresh, EN/NO, map toggle)
│       ├── FilterBar.tsx                      # M3 (search input, Open-only/All/Closed, Lifts/Slopes, difficulty, night-skiing)
│       ├── SidebarPanel.tsx                   # M3 (Open & Closed grouped lists, lift hours, queues, lit badge, scroll-to-selected)
│       ├── ItemBadges.tsx                     # M3 (official SkiStar green circle / blue square / red rect / black diamond / park / lift badges)
│       └── map/                               # M4 (M3 creates minimal placeholder MapViewport.tsx ONLY if M4 runs strictly after M3)
│           ├── MapViewport.tsx                # M4 (switches GeographicMap ↔ PisteMapView + error boundary)
│           ├── GeographicMap.tsx              # M4 (MapLibre GL JS, basemaps, 3D terrain, 69 vector lines, popups, flyTo)
│           ├── PisteMapView.tsx               # M4 (pan/zoom illustrated map + 69 live status pins w/ twin-lift offsets)
│           ├── MapControls.tsx                # M4 (basemap switcher, 3D toggle, reset view, zoom controls)
│           └── MapLegend.tsx                  # M4 (interactive legend for open/closed + difficulty + lift styles)
├── playwright.config.ts                       # E2E Testing Track
├── TEST_INFRA.md                              # E2E Testing Track
├── TEST_READY.md                              # E2E Testing Track
└── tests/
    ├── unit/
    │   ├── m1-*.test.ts                       # M1 (schema & static dataset integrity tests)
    │   ├── server-*.test.ts                   # M2 (parser, merger, cache unit tests)
    │   ├── frontend-*.test.tsx                # M3 (filters, i18n, HeaderBar, SidebarPanel tests)
    │   └── map-*.test.tsx                     # M4 (map layer style expressions, pin offsets, PisteMapView/MapViewport tests)
    ├── integration/
    │   └── api-*.test.ts                      # M2 (Express supertest integration tests)
    └── e2e/                                   # E2E Testing Track (Tiers 1-4) + M5 Phase 2 (Tier 5)
```

---

## Feature Inventory
Every Survey feature and confirmed user requirement is assigned to a milestone (zero unassigned features):

| # | Feature | Description | Milestone | Source |
|---|---|---|---|---|
| F1 | Shared Data Schema & Static Fallbacks | Canonical TypeScript/Zod types for 22 lifts, 47 slopes, weather, snow, daily report, freshness; verified static WGS84 fallback geometries (69/69), OSM Fjellnest S/T patch, 17 `lit` night-skiing slope IDs, and bundled fallback snapshot | M1 | survey_1, survey_2, survey_3 |
| F2 | SkiStar GeoJSON Live Proxy | Server-side fetch of `/__api/mapbox/slopes/hemsedalskisenter` (47/47, `LineString` + `MultiLineString` #24) & `/__api/mapbox/lifts/hemsedalskisenter` (20/22) with `Accept: application/geo+json` and `Accept-Language: no` | M2 | survey_2 |
| F3 | SkiStar `/Lpv/PistMap` Live Parser | Cheerio parser extracting all 69/69 live open/closed statuses, lift opening hours, live queue badges (`green`/`orange`/`red`), exact `(x, y)` pixel coords, dynamic current-season piste map URL (`data-src`), and optional detailed alert notes | M2 | survey_1 |
| F4 | SkiStar Weather, Snow & Daily Report Parser | Cheerio parser for `/var-og-bakker/` extracting Topp/Dal temp & wind, weather condition/icon, snow depth (`Terreng`, `Løype`, `24t`, `72t`), daily operator message, and `Oppdatert` timestamp | M2 | survey_1 |
| F5 | Canonical ID Merger & Edge-Case Reconciliation | Joins GeoJSON + PistMap by `l-*`/`s-*` ID; patches `l-512` (`S` Fjellnest 1) & `l-513` (`T` Fjellnest 2) from OSM; enriches `lit` night-skiing flags; computes live open counts from item statuses; assigns deterministic offsets to twin-lift pairs (`A1/A2`, `B1/B2`, `M1/M2`) | M2 | survey_1, survey_2 |
| F6 | TTL Cache, Force Refresh & Graceful Fallback | 2-min in-memory cache, `GET /api/hemsedal/status?refresh=1` with cooldown protection, automatic fallback to bundled snapshot (`source: "live" \| "cache" \| "fallback"`) when upstream fails or returns invalid data | M2 | survey_3, user `/grill-me` |
| F7 | Same-Origin Piste Map Image Proxy | `GET /api/hemsedal/piste-map-image` proxying & caching SkiStar's dynamic 2387×1440 JPEG (with fallback image) to avoid CORS taint and season URL breakage | M2 | survey_1, survey_2 |
| F8 | Responsive Split-Screen / Mobile Layout | Full-height split-screen dashboard (map + sidebar panel) on desktop (`>=1024px`), cleanly stacked (map on top, list below) on mobile (`<1024px`) | M3 | user `/grill-me` Q3 |
| F9 | Header Bar with Weather, Snow & Freshness | Compact top bar showing live open counters (`X / 22 Lifts`, `Y / 47 Slopes`), Topp/Dal weather & wind, snow depth (`Terreng`/`Løype`/`24t`), expandable daily SkiStar note + timestamp, freshness badge (`Live`/`Cached`/`Fallback`), manual Refresh button | M3 | user `/grill-me` Q4, survey_1 |
| F10 | Bilingual EN / NO UI Toggle | 1-click English / Norwegian UI switch (defaults to English while preserving authentic Norwegian proper names like *Hollvin Express*, *Turistløypa*) | M3 | user `/grill-me` Q5 |
| F11 | Search & Multi-Facet Filtering | Instant search by name/code/number + filter chips: Status (`All` / `Open only` / `Closed only`), Category (`All` / `Lifts` / `Slopes`), Difficulty (`Green`, `Blue`, `Red`, `Black`, `Park`), and `Night skiing` (`lit`); applies simultaneously to list and map | M3 | user `/grill-me` Q2, Q3, Q4 |
| F12 | Open & Closed Grouped List Panel | Searchable list clearly distinguishing Open vs. Closed lifts & slopes, showing official SkiStar difficulty shapes/colors, lift types, opening hours, live queue badges (`No queue`/`Some queue`/`Busy`), night-skiing indicator, and zero-match empty state | M3 | ORIGINAL_REQUEST, survey_1 |
| F13 | Bidirectional Map ↔ List Synchronization | Shared selection & hover state: clicking a list item focuses/highlights & opens popup on active map; clicking a lift/slope on either map highlights & smoothly scrolls to the item in the list | M3, M4 | user `/grill-me` Q3 |
| F14 | Geographic Vector Map (MapLibre GL JS) | Default interactive map over Kartverket `topograatone` (`{z}/{y}/{x}`, default), Kartverket `topo`, Esri `World_Imagery` satellite, and optional 3D Terrarium DEM terrain + south-facing perspective; all 69 vector polylines (including `MultiLineString` #24) styled vivid when Open vs dimmed dashed grey when Closed; popups, flyTo, Reset View, Legend | M4 | user `/grill-me` Q1, Q2, survey_2 |
| F15 | Official Illustrated Piste Map View | 1-click toggle from Geo Map to pan/zoom viewer of proxied 2387×1440 SkiStar piste map with all 69/69 live open/closed pins at `(x/naturalWidth*100%, y/naturalHeight*100%)`, clear open vs closed styling, twin-lift collision separation (`A1/A2`, `B1/B2`, `M1/M2`), zoom +/-/reset, click popups, and filter sync | M4 | user `/grill-me` Q1, Q2, survey_1, survey_2 |
| F16 | End-to-End Automated Test Suite (Tiers 1–4) | Opaque-box Playwright test suite covering all features (F1–F15), boundary/error conditions, pairwise cross-feature interactions, and real-world skier workflows | E2E Track | Project Pattern |
| F17 | E2E Pass & Tier 5 Adversarial Hardening | Pass 100% of Tiers 1–4 E2E tests and run Tier 5 white-box adversarial coverage hardening | M5 | Project Pattern |

---

## Milestones

| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| M1 | Foundation, Contracts & Static Geodata | Repo scaffolding, TypeScript/Vite/Vitest configs, `shared/` schemas & constants, curated `data/` static datasets (69/69 fallback geometries, OSM S/T patch, 17 lit slopes, fallback status snapshot) | none | IN_PROGRESS (`28a7d5243337d92c26b4b1202d9bdab6`) |
| M2 | Backend SkiStar Proxy, Parsers & Cache | Express server (`server/`), SkiStar GeoJSON & HTML fetchers/parsers, canonical ID merger, twin-lift offsets, 2-min TTL cache + fallback, image proxy, unit & API integration tests | M1 | PLANNED |
| M3 | Frontend Shell, Weather Bar, i18n & Open/Closed List | React app shell, EN/NO i18n, HeaderBar (counters/weather/snow/daily note/refresh/mode toggle), FilterBar, SidebarPanel (Open/Closed lists + badges + search/filters), shared selection store, component unit tests | M1 | PLANNED |
| M4 | Dual-Mode Interactive Map Engine | MapLibre GL JS `GeographicMap` (Kartverket/Satellite/3D, 69 styled polylines, popups, flyTo, legend) + `PisteMapView` (pan/zoom 2387×1440 image, 69 status pins with twin-lift separation) + full `App.tsx` bidirectional sync wiring + tests | M2, M3 | PLANNED |
| E2E | E2E Testing Track (Parallel) | Requirement-driven opaque-box Playwright test infrastructure (`TEST_INFRA.md`, `playwright.config.ts`, `tests/e2e/` Tiers 1–4) publishing `TEST_READY.md` | none (uses `PROJECT.md` contracts; does not edit `package.json`) | IN_PROGRESS (`9a71968203b8b2467fc417f8f1a018cd`) |
| M5 | Final Milestone (E2E Tiers 1–4 + Tier 5 Hardening) | Phase 1: pass 100% E2E Tiers 1→2→3→4 sequentially after `TEST_READY.md`. Phase 2: Tier 5 white-box adversarial coverage hardening | M4, E2E (`TEST_READY.md`) | PLANNED |

---

## Interface Contracts

### 1. Canonical Scripts & Ports (`package.json`)
- `pnpm dev` — runs backend proxy (`http://127.0.0.1:3001`) and Vite dev server (`http://127.0.0.1:5173`, proxying `/api/*` → `http://127.0.0.1:3001`) concurrently.
- `pnpm build` — builds TypeScript frontend (`dist/`) and backend (`dist-server/` or `tsc -p tsconfig.server.json`).
- `pnpm start` — runs production server on `PORT || 3001` serving both `/api/*` and built `dist/` SPA at `http://127.0.0.1:3001` (supports env `HEMSEDAL_FORCE_FALLBACK=1` for deterministic offline/fallback testing!).
- `pnpm test` — runs Vitest unit + API integration test suite.
- `pnpm typecheck` — runs `tsc --noEmit` across frontend, shared, and server.
- `pnpm test:e2e` — runs Playwright E2E suite (`playwright test`).

### 2. HTTP API Contract (`server/routes/hemsedal.ts`)
- **`GET /api/health`**:
  - Returns `200 OK`: `{ status: "ok", timestamp: string, cacheAgeMs: number | null }`
- **`GET /api/hemsedal/status`** (optional query `?refresh=1`):
  - Returns `200 OK` (`application/json`) matching `ResortStatusResponse`:
  ```ts
  export type DataSource = 'live' | 'cache' | 'fallback';
  export type ItemCategory = 'lift' | 'slope';
  export type LiftType = 'chairlift' | 't-bar' | 'button' | 'conveyor';
  export type SlopeDifficulty = 'green' | 'blue' | 'red' | 'black' | 'green-park' | 'blue-park';
  export type QueueLevel = 'none' | 'green' | 'orange' | 'red';
  export type StatusKey = 'open' | 'closed' | 'closed-for-the-season' | 'info';

  export interface GeoLineGeometry {
    type: 'LineString' | 'MultiLineString';
    coordinates: number[][] | number[][][];
  }

  export interface PisteMapPin {
    x: number;          // Raw pixel X on naturalWidth (2387)
    y: number;          // Raw pixel Y on naturalHeight (1440)
    offsetX: number;    // Deterministic pixel offset for colliding twin lifts (0 for non-colliding)
    offsetY: number;
  }

  export interface LiftItem {
    id: string;                 // Canonical SkiStar ID e.g. "l-178"
    category: 'lift';
    code: string;               // Letter code e.g. "E", "A1", "S"
    name: string;               // Authentic Norwegian name e.g. "Hollvin Express"
    liftType: LiftType;
    liftSubType?: string;       // e.g. "chair-8", "tbar", "button", "conveyorbelt"
    isOpen: boolean;
    statusKey: StatusKey;
    openingHours: string | null; // e.g. "9:00 – 15:30"
    queueLevel: QueueLevel;
    queueTextNo: string | null;  // e.g. "Ingen kø", "Litt kø"
    detailedAlert: { text: string; timestamp?: string } | null;
    geometry: GeoLineGeometry;
    markerCoord: [number, number]; // [lng, lat]
    pistePin: PisteMapPin;
    geometrySource: 'skistar' | 'osm-patch' | 'fallback';
  }

  export interface SlopeItem {
    id: string;                 // Canonical SkiStar ID e.g. "s-234"
    category: 'slope';
    number: string;             // e.g. "1", "24", "53"
    name: string;               // Authentic Norwegian name e.g. "Trolløypa"
    difficulty: SlopeDifficulty;
    isOpen: boolean;
    statusKey: StatusKey;
    isLit: boolean;             // Night skiing (enriched from OSM lit=yes)
    detailedAlert: { text: string; timestamp?: string } | null;
    geometry: GeoLineGeometry;
    markerCoord: [number, number]; // [lng, lat]
    pistePin: PisteMapPin;
    geometrySource: 'skistar' | 'fallback';
  }

  export interface ResortStatusResponse {
    resort: 'hemsedal';
    source: DataSource;         // 'live' | 'cache' | 'fallback'
    fetchedAt: string;          // ISO 8601 UTC timestamp
    skistarUpdatedText: string | null; // e.g. "Oppdatert: I dag 08:54"
    dailyMessage: string | null;
    summary: {
      liftsOpen: number;
      liftsTotal: number;       // 22
      slopesOpen: number;
      slopesTotal: number;      // 47
    };
    weather: {
      condition: string | null;
      iconUrl: string | null;
      peakTempC: number | null;
      peakWindMs: number | null;
      peakWindGustMs: number | null;
      valleyTempC: number | null;
      valleyWindMs: number | null;
      valleyWindGustMs: number | null;
    };
    snow: {
      terrainCm: number | null;
      pisteCm: number | null;
      last24hCm: number | null;
      last72hCm: number | null;
    };
    pisteMap: {
      imageUrl: string;         // Always "/api/hemsedal/piste-map-image"
      upstreamUrl: string;
      naturalWidth: number;     // 2387
      naturalHeight: number;    // 1440
    };
    lifts: LiftItem[];          // 22 lifts
    slopes: SlopeItem[];        // 47 slopes
    warnings: string[];         // Non-fatal degraded notices (e.g., partial upstream failure)
  }
  ```
- **`GET /api/hemsedal/piste-map-image`**:
  - Returns `200 OK` (`image/jpeg`) with `Cache-Control: public, max-age=3600` (proxied from dynamic SkiStar URL or local `data/fallback-piste-map.jpg` fallback).

### 3. Frontend Component & E2E Entry-Point Contract
- `MapViewport` props (`src/components/map/MapViewport.tsx`): consumes `ResortContext` directly (no fragile prop drilling) and renders either `GeographicMap` (`mapMode === 'geo'`) or `PisteMapView` (`mapMode === 'piste'`).
- Stable semantic `data-testid` attributes (for accessible, deterministic UI & E2E verification):
  - Header & global controls: `header-bar`, `lifts-open-counter`, `slopes-open-counter`, `weather-summary`, `snow-summary`, `daily-message-toggle`, `daily-message-content`, `freshness-badge`, `refresh-button`, `lang-toggle`, `map-mode-geo`, `map-mode-piste`
  - Filters & search: `search-input`, `search-clear`, `filter-status-all`, `filter-status-open`, `filter-status-closed`, `filter-category-all`, `filter-category-lifts`, `filter-category-slopes`, `filter-diff-green`, `filter-diff-blue`, `filter-diff-red`, `filter-diff-black`, `filter-diff-park`, `filter-night-skiing`, `filter-reset`
  - Sidebar list: `sidebar-panel`, `list-open-section`, `list-closed-section`, `list-item-<id>` (e.g., `list-item-l-178`, `list-item-s-234`), `list-empty-state`
  - Maps & popups: `map-viewport`, `geo-map-container`, `basemap-topograatone`, `basemap-topo`, `basemap-satellite`, `toggle-3d-terrain`, `map-reset-view`, `map-legend`, `piste-map-container`, `piste-map-image`, `piste-pin-<id>`, `piste-zoom-in`, `piste-zoom-out`, `piste-zoom-reset`, `item-detail-popup`, `item-detail-close`
- Official SkiStar color tokens (`shared/constants.ts`):
  - Open Lift: `#f2994a`
  - Open Green Slope: `#28a745`
  - Open Blue Slope: `#55acee`
  - Open Red Slope: `#e10e1d`
  - Open Black Slope: `#111827` (with crisp white casing `#ffffff` on dark/topo maps)
  - Closed Lift / Slope: `#94a3b8` (dashed/dimmed, low opacity)
  - Queue levels: `green` `#208839`, `orange` `#b47c04`, `red` `#e00000`
- Kartverket WMTS tile URLs (explicit `{z}/{y}/{x}` axis order!):
  - Greyscale Topo (default): `https://cache.kartverket.no/v1/wmts/1.0.0/topograatone/default/webmercator/{z}/{y}/{x}.png`
  - Color Topo: `https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png`
  - Esri Satellite: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
  - AWS Terrarium 3D DEM: `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`
