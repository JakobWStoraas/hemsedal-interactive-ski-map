import type { GeoPosition, QueueLevel, SlopeDifficulty } from './types.js';

// ============================================================================
// Resort Identity, Canonical Counts & Cache Timing
// ============================================================================

export const RESORT_ID = 'hemsedal' as const;
export const SKISTAR_AREA_ID = 'hemsedalskisenter' as const;

export const EXPECTED_LIFT_COUNT = 22 as const;
export const EXPECTED_SLOPE_COUNT = 47 as const;
export const EXPECTED_TOTAL_ITEMS = 69 as const;

/** Two lifts omitted by SkiStar's GeoJSON API and patched from OpenStreetMap */
export const OSM_PATCH_LIFT_IDS = ['l-512', 'l-513'] as const;

export const CACHE_TTL_MS = 120_000 as const; // 2 minutes
export const REFRESH_COOLDOWN_MS = 15_000 as const; // 15 seconds

// ============================================================================
// Official SkiStar Color Tokens (PROJECT.md § Interface Contracts)
// ============================================================================

export const SKISTAR_COLORS = {
  openLift: '#f2994a',
  openGreenSlope: '#28a745',
  openBlueSlope: '#55acee',
  openRedSlope: '#e10e1d',
  openBlackSlope: '#111827',
  blackSlopeCasing: '#ffffff',
  openGreenPark: '#28a745',
  openBluePark: '#55acee',
  closed: '#94a3b8',
  queueGreen: '#208839',
  queueOrange: '#b47c04',
  queueRed: '#e00000',
  queueNone: '#94a3b8',
} as const;

export const SLOPE_DIFFICULTY_COLORS: Readonly<Record<SlopeDifficulty, string>> = Object.freeze({
  green: SKISTAR_COLORS.openGreenSlope,
  blue: SKISTAR_COLORS.openBlueSlope,
  red: SKISTAR_COLORS.openRedSlope,
  black: SKISTAR_COLORS.openBlackSlope,
  'green-park': SKISTAR_COLORS.openGreenPark,
  'blue-park': SKISTAR_COLORS.openBluePark,
});

export const QUEUE_LEVEL_COLORS: Readonly<Record<QueueLevel, string>> = Object.freeze({
  none: SKISTAR_COLORS.queueNone,
  green: SKISTAR_COLORS.queueGreen,
  orange: SKISTAR_COLORS.queueOrange,
  red: SKISTAR_COLORS.queueRed,
});

// ============================================================================
// Hemsedal Geographic Bounds & MapLibre GL JS Camera Defaults
// ============================================================================

export interface GeoBbox {
  readonly south: number;
  readonly west: number;
  readonly north: number;
  readonly east: number;
}

/**
 * Tight WGS84 bounding box covering all 69 Hemsedal Skisenter features
 * (SkiStar 67: 60.83823..60.86256 N, 8.46960..8.55185 E + OSM Fjellnest S/T up to 60.86415 N),
 * while strictly excluding Solheisen (~60.92 N) and summer zip lines (>8.555 E).
 */
export const HEMSEDAL_BBOX: GeoBbox = Object.freeze({
  south: 60.835,
  west: 8.465,
  north: 60.866,
  east: 8.555,
});

/** MapLibre LngLatBoundsLike [[west, south], [east, north]] */
export const HEMSEDAL_BOUNDS_SW_NE: readonly [GeoPosition, GeoPosition] = Object.freeze([
  [HEMSEDAL_BBOX.west, HEMSEDAL_BBOX.south] as GeoPosition,
  [HEMSEDAL_BBOX.east, HEMSEDAL_BBOX.north] as GeoPosition,
]);

/** Center of Hemsedal Skisenter [lng, lat] */
export const HEMSEDAL_CENTER: GeoPosition = [8.5107, 60.8513];

/** Default 2D north-up MapLibre camera */
export const DEFAULT_GEO_CAMERA = Object.freeze({
  center: HEMSEDAL_CENTER,
  zoom: 13.4,
  minZoom: 11,
  maxZoom: 17.5,
  bearing: 0,
  pitch: 0,
});

/** Optional 3D Terrarium DEM camera facing south-southeast so peaks rise like a piste map */
export const TERRAIN_3D_CAMERA = Object.freeze({
  center: HEMSEDAL_CENTER,
  zoom: 13.6,
  bearing: 168,
  pitch: 52,
  exaggeration: 1.35,
});

export function isCoordInHemsedalBbox(
  coord: readonly [number, number],
  bbox: GeoBbox = HEMSEDAL_BBOX,
): boolean {
  const [lng, lat] = coord;
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= bbox.west &&
    lng <= bbox.east &&
    lat >= bbox.south &&
    lat <= bbox.north
  );
}

// ============================================================================
// Map Tile & DEM URLs + Attributions
// Note: Kartverket WMTS & Esri use {z}/{y}/{x} (row before col);
//       AWS Terrarium DEM uses standard {z}/{x}/{y} (col before row).
//       Kartverket topo/topograatone migrate to new Norgeskart WMTS by 2027-04-13.
// ============================================================================

export type BasemapId = 'topograatone' | 'topo' | 'satellite';

export const MAP_TILE_URLS = Object.freeze({
  kartverketTopograatone:
    'https://cache.kartverket.no/v1/wmts/1.0.0/topograatone/default/webmercator/{z}/{y}/{x}.png',
  kartverketTopo:
    'https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png',
  esriSatellite:
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  awsTerrariumDem:
    'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
});

export const MAP_ATTRIBUTIONS = Object.freeze({
  kartverket: '© Kartverket (CC BY 4.0)',
  esri: 'Powered by Esri — Source: Esri, Maxar, Earthstar Geographics',
  terrarium: 'Elevation data © Mapzen / AWS Open Data',
  skistarAndOsm: 'Live status © SkiStar · Fjellnest/Night-skiing © OpenStreetMap contributors',
});

export interface BasemapConfig {
  readonly id: BasemapId;
  readonly tileUrl: string;
  readonly attribution: string;
  readonly tileSize: number;
  readonly maxzoom: number;
}

export const BASEMAP_CONFIGS: Readonly<Record<BasemapId, BasemapConfig>> = Object.freeze({
  topograatone: {
    id: 'topograatone',
    tileUrl: MAP_TILE_URLS.kartverketTopograatone,
    attribution: MAP_ATTRIBUTIONS.kartverket,
    tileSize: 256,
    maxzoom: 18,
  },
  topo: {
    id: 'topo',
    tileUrl: MAP_TILE_URLS.kartverketTopo,
    attribution: MAP_ATTRIBUTIONS.kartverket,
    tileSize: 256,
    maxzoom: 18,
  },
  satellite: {
    id: 'satellite',
    tileUrl: MAP_TILE_URLS.esriSatellite,
    attribution: MAP_ATTRIBUTIONS.esri,
    tileSize: 256,
    maxzoom: 18,
  },
});

// ============================================================================
// Official Illustrated Piste Map Constants (2387 x 1440 px)
// ============================================================================

export const PISTE_MAP_NATURAL_WIDTH = 2387 as const;
export const PISTE_MAP_NATURAL_HEIGHT = 1440 as const;
export const PISTE_MAP_API_IMAGE_URL = '/api/hemsedal/piste-map-image' as const;
export const DEFAULT_PISTE_MAP_UPSTREAM_URL =
  'https://www.skistar.com/globalassets/myskistarapp/pistemaps/hemsedal/2627/2627_hemsedal-2387x1440.jpg?maxwidth=2880&quality=90' as const;

// ============================================================================
// Twin-Lift Collision Pairs & Deterministic Pixel Offsets (Single Source of Truth)
// ============================================================================

export interface TwinLiftMember {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface TwinLiftPair {
  readonly pairKey: 'A' | 'B' | 'M';
  readonly rawX: number;
  readonly rawY: number;
  readonly first: TwinLiftMember;
  readonly second: TwinLiftMember;
}

export interface PinOffset {
  readonly offsetX: number;
  readonly offsetY: number;
}

/**
 * Horizontal separation per twin member (±14px => 28px center-to-center).
 * Empirically verified against all 69 PistMap pins: keeps >= 29.8px clearance
 * from every neighboring marker (nearest is B2 -> l-477 Lille-Olav at 29.8px).
 */
export const TWIN_LIFT_OFFSET_PX = 14 as const;

export const TWIN_LIFT_PAIRS: readonly TwinLiftPair[] = Object.freeze([
  {
    pairKey: 'A',
    rawX: 1508,
    rawY: 1288,
    first: { id: 'l-175', code: 'A1', name: 'Valle 1' },
    second: { id: 'l-174', code: 'A2', name: 'Valle 2' },
  },
  {
    pairKey: 'B',
    rawX: 1425,
    rawY: 1319,
    first: { id: 'l-176', code: 'B1', name: 'Fjellreven' },
    second: { id: 'l-293', code: 'B2', name: 'Fjellugla' },
  },
  {
    pairKey: 'M',
    rawX: 1086,
    rawY: 484,
    first: { id: 'l-185', code: 'M1', name: 'Fjellheisen 1' },
    second: { id: 'l-186', code: 'M2', name: 'Fjellheisen 2' },
  },
]);

export const TWIN_LIFT_OFFSETS: Readonly<Record<string, PinOffset>> = Object.freeze(
  Object.fromEntries(
    TWIN_LIFT_PAIRS.flatMap((pair) => [
      [pair.first.id, Object.freeze({ offsetX: -TWIN_LIFT_OFFSET_PX, offsetY: 0 })],
      [pair.second.id, Object.freeze({ offsetX: TWIN_LIFT_OFFSET_PX, offsetY: 0 })],
    ]),
  ),
);

export const ZERO_PIN_OFFSET: PinOffset = Object.freeze({ offsetX: 0, offsetY: 0 });

export function getTwinLiftOffset(itemId: string): PinOffset {
  return TWIN_LIFT_OFFSETS[itemId] ?? ZERO_PIN_OFFSET;
}

// ============================================================================
// SkiStar Upstream Endpoints (Server-Side Proxy Only — No Browser CORS)
// ============================================================================

export const SKISTAR_BASE_URL = 'https://www.skistar.com' as const;

export const SKISTAR_URLS = Object.freeze({
  liftsGeoJson: `${SKISTAR_BASE_URL}/__api/mapbox/lifts/${SKISTAR_AREA_ID}`,
  slopesGeoJson: `${SKISTAR_BASE_URL}/__api/mapbox/slopes/${SKISTAR_AREA_ID}`,
  pistMapHtml: `${SKISTAR_BASE_URL}/Lpv/PistMap?lang=no&area=${SKISTAR_AREA_ID}`,
  weatherAndSlopesPage: `${SKISTAR_BASE_URL}/no/vare-skisteder/hemsedal/vinter-i-hemsedal/var-og-bakker/`,
});
