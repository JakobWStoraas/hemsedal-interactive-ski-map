import { describe, expect, it } from 'vitest';
import {
  BASEMAP_CONFIGS,
  CACHE_TTL_MS,
  DEFAULT_GEO_CAMERA,
  DEFAULT_PISTE_MAP_UPSTREAM_URL,
  EXPECTED_LIFT_COUNT,
  EXPECTED_SLOPE_COUNT,
  EXPECTED_TOTAL_ITEMS,
  HEMSEDAL_BBOX,
  HEMSEDAL_BOUNDS_SW_NE,
  HEMSEDAL_CENTER,
  MAP_TILE_URLS,
  OSM_PATCH_LIFT_IDS,
  PISTE_MAP_API_IMAGE_URL,
  PISTE_MAP_NATURAL_HEIGHT,
  PISTE_MAP_NATURAL_WIDTH,
  QUEUE_LEVEL_COLORS,
  REFRESH_COOLDOWN_MS,
  SKISTAR_COLORS,
  SKISTAR_URLS,
  SLOPE_DIFFICULTY_COLORS,
  TERRAIN_3D_CAMERA,
  TWIN_LIFT_OFFSET_PX,
  TWIN_LIFT_OFFSETS,
  TWIN_LIFT_PAIRS,
  getTwinLiftOffset,
  isCoordInHemsedalBbox,
} from '../../shared/constants.js';

describe('shared/constants.ts — Official SkiStar Color Tokens', () => {
  it('exports exact canonical SkiStar hex values', () => {
    expect(SKISTAR_COLORS.openLift).toBe('#f2994a');
    expect(SKISTAR_COLORS.openGreenSlope).toBe('#28a745');
    expect(SKISTAR_COLORS.openBlueSlope).toBe('#55acee');
    expect(SKISTAR_COLORS.openRedSlope).toBe('#e10e1d');
    expect(SKISTAR_COLORS.openBlackSlope).toBe('#111827');
    expect(SKISTAR_COLORS.blackSlopeCasing).toBe('#ffffff');
    expect(SKISTAR_COLORS.openGreenPark).toBe('#28a745');
    expect(SKISTAR_COLORS.openBluePark).toBe('#55acee');
    expect(SKISTAR_COLORS.closed).toBe('#94a3b8');
    expect(SKISTAR_COLORS.queueGreen).toBe('#208839');
    expect(SKISTAR_COLORS.queueOrange).toBe('#b47c04');
    expect(SKISTAR_COLORS.queueRed).toBe('#e00000');
  });

  it('maps all 6 slope difficulties and all 4 queue levels', () => {
    expect(Object.keys(SLOPE_DIFFICULTY_COLORS).sort()).toEqual([
      'black',
      'blue',
      'blue-park',
      'green',
      'green-park',
      'red',
    ]);
    expect(SLOPE_DIFFICULTY_COLORS.green).toBe('#28a745');
    expect(SLOPE_DIFFICULTY_COLORS.blue).toBe('#55acee');
    expect(SLOPE_DIFFICULTY_COLORS.red).toBe('#e10e1d');
    expect(SLOPE_DIFFICULTY_COLORS.black).toBe('#111827');
    expect(SLOPE_DIFFICULTY_COLORS['green-park']).toBe('#28a745');
    expect(SLOPE_DIFFICULTY_COLORS['blue-park']).toBe('#55acee');

    expect(Object.keys(QUEUE_LEVEL_COLORS).sort()).toEqual(['green', 'none', 'orange', 'red']);
    expect(QUEUE_LEVEL_COLORS.green).toBe('#208839');
    expect(QUEUE_LEVEL_COLORS.orange).toBe('#b47c04');
    expect(QUEUE_LEVEL_COLORS.red).toBe('#e00000');
  });
});

describe('shared/constants.ts — Tile & DEM URL Axis Order', () => {
  it('uses {z}/{y}/{x} for Kartverket WMTS and Esri Satellite, and {z}/{x}/{y} for AWS Terrarium DEM', () => {
    for (const url of [
      MAP_TILE_URLS.kartverketTopograatone,
      MAP_TILE_URLS.kartverketTopo,
      MAP_TILE_URLS.esriSatellite,
    ]) {
      expect(url).toContain('{z}/{y}/{x}');
      expect(url).not.toContain('{z}/{x}/{y}');
    }

    expect(MAP_TILE_URLS.awsTerrariumDem).toContain('{z}/{x}/{y}');
    expect(MAP_TILE_URLS.awsTerrariumDem).not.toContain('{z}/{y}/{x}');
  });

  it('defines complete BASEMAP_CONFIGS with non-empty attributions and 256px tiles', () => {
    for (const id of ['topograatone', 'topo', 'satellite'] as const) {
      const cfg = BASEMAP_CONFIGS[id];
      expect(cfg.id).toBe(id);
      expect(cfg.tileUrl).toMatch(/^https:\/\//);
      expect(cfg.attribution.length).toBeGreaterThan(5);
      expect(cfg.tileSize).toBe(256);
    }
  });
});

describe('shared/constants.ts — Hemsedal Bounds & Camera Defaults', () => {
  it('defines valid Hemsedal bbox covering Hemsedal & Fjellnest while excluding Solheisen & swapped coords', () => {
    expect(HEMSEDAL_BBOX.south).toBeLessThan(HEMSEDAL_BBOX.north);
    expect(HEMSEDAL_BBOX.west).toBeLessThan(HEMSEDAL_BBOX.east);
    expect(HEMSEDAL_BOUNDS_SW_NE).toEqual([
      [HEMSEDAL_BBOX.west, HEMSEDAL_BBOX.south],
      [HEMSEDAL_BBOX.east, HEMSEDAL_BBOX.north],
    ]);

    expect(isCoordInHemsedalBbox(HEMSEDAL_CENTER)).toBe(true);
    // Fjellnest north end (OSM way/1418376808)
    expect(isCoordInHemsedalBbox([8.5258668, 60.8641504])).toBe(true);
    // Solheisen (~60.92 N) must be outside
    expect(isCoordInHemsedalBbox([8.5, 60.92])).toBe(false);
    // Swapped [lat, lng] must be outside
    expect(isCoordInHemsedalBbox([60.8513, 8.5107])).toBe(false);
    // Non-finite coords must be outside
    expect(isCoordInHemsedalBbox([Number.NaN, 60.85])).toBe(false);
  });

  it('defines north-up 2D camera and pitched 3D camera defaults', () => {
    expect(DEFAULT_GEO_CAMERA.pitch).toBe(0);
    expect(DEFAULT_GEO_CAMERA.bearing).toBe(0);
    expect(TERRAIN_3D_CAMERA.pitch).toBeGreaterThan(0);
    expect(TERRAIN_3D_CAMERA.exaggeration).toBeGreaterThan(1);
  });
});

describe('shared/constants.ts — Piste Map, Counts, Cache & Upstream URLs', () => {
  it('defines canonical piste map dimensions, item counts, cache timings, and SkiStar endpoints', () => {
    expect(PISTE_MAP_NATURAL_WIDTH).toBe(2387);
    expect(PISTE_MAP_NATURAL_HEIGHT).toBe(1440);
    expect(PISTE_MAP_API_IMAGE_URL).toBe('/api/hemsedal/piste-map-image');
    expect(DEFAULT_PISTE_MAP_UPSTREAM_URL).toMatch(/^https:\/\/www\.skistar\.com\//);

    expect(EXPECTED_LIFT_COUNT).toBe(22);
    expect(EXPECTED_SLOPE_COUNT).toBe(47);
    expect(EXPECTED_TOTAL_ITEMS).toBe(EXPECTED_LIFT_COUNT + EXPECTED_SLOPE_COUNT);
    expect(OSM_PATCH_LIFT_IDS).toEqual(['l-512', 'l-513']);

    expect(CACHE_TTL_MS).toBe(120_000);
    expect(REFRESH_COOLDOWN_MS).toBe(15_000);

    for (const url of Object.values(SKISTAR_URLS)) {
      expect(url).toMatch(/^https:\/\/www\.skistar\.com\//);
    }
  });
});

describe('shared/constants.ts — Twin-Lift Collision Pairs & Symmetry', () => {
  it('defines the 3 exact colliding twin-lift pairs with symmetric ±14px horizontal offsets', () => {
    expect(TWIN_LIFT_OFFSET_PX).toBe(14);
    expect(TWIN_LIFT_PAIRS).toHaveLength(3);
    expect(
      TWIN_LIFT_PAIRS.map((p) => ({
        pairKey: p.pairKey,
        firstId: p.first.id,
        secondId: p.second.id,
        rawX: p.rawX,
        rawY: p.rawY,
      })),
    ).toEqual([
      { pairKey: 'A', firstId: 'l-175', secondId: 'l-174', rawX: 1508, rawY: 1288 },
      { pairKey: 'B', firstId: 'l-176', secondId: 'l-293', rawX: 1425, rawY: 1319 },
      { pairKey: 'M', firstId: 'l-185', secondId: 'l-186', rawX: 1086, rawY: 484 },
    ]);

    expect(Object.keys(TWIN_LIFT_OFFSETS).sort()).toEqual([
      'l-174',
      'l-175',
      'l-176',
      'l-185',
      'l-186',
      'l-293',
    ]);

    for (const pair of TWIN_LIFT_PAIRS) {
      const firstOff = getTwinLiftOffset(pair.first.id);
      const secondOff = getTwinLiftOffset(pair.second.id);
      expect(firstOff.offsetX).toBe(-14);
      expect(secondOff.offsetX).toBe(14);
      expect(firstOff.offsetY).toBe(0);
      expect(secondOff.offsetY).toBe(0);
      expect(firstOff.offsetX + secondOff.offsetX).toBe(0);
      expect(firstOff.offsetY + secondOff.offsetY).toBe(0);

      const dx = secondOff.offsetX - firstOff.offsetX;
      const dy = secondOff.offsetY - firstOff.offsetY;
      expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(20);
    }

    expect(getTwinLiftOffset('l-178')).toEqual({ offsetX: 0, offsetY: 0 });
    expect(getTwinLiftOffset('s-234')).toEqual({ offsetX: 0, offsetY: 0 });
  });
});
