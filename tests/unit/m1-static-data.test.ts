import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EXPECTED_LIFT_COUNT,
  EXPECTED_SLOPE_COUNT,
  EXPECTED_TOTAL_ITEMS,
  PISTE_MAP_API_IMAGE_URL,
  PISTE_MAP_NATURAL_HEIGHT,
  PISTE_MAP_NATURAL_WIDTH,
  TWIN_LIFT_OFFSETS,
  TWIN_LIFT_PAIRS,
  isCoordInHemsedalBbox,
} from '../../shared/constants.js';
import {
  FallbackGeometriesFeatureCollectionSchema,
  OsmPatchSchema,
  ResortStatusResponseSchema,
  type GeoLineGeometry,
} from '../../shared/types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');

const VERIFIED_LIT_SLOPE_IDS = [
  's-234',
  's-235',
  's-240',
  's-242',
  's-243',
  's-244',
  's-1004',
  's-253',
  's-502',
  's-264',
  's-265',
  's-268',
  's-269',
];

const EXCLUDED_LIT_NO_SLOPE_IDS = ['s-237', 's-239', 's-256', 's-257'];

function readJson(filename: string): unknown {
  const fullPath = path.join(DATA_DIR, filename);
  expect(fs.existsSync(fullPath), `${filename} must exist`).toBe(true);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function allGeometryCoords(geometry: GeoLineGeometry): Array<[number, number]> {
  if (geometry.type === 'LineString') {
    return geometry.coordinates;
  }
  return geometry.coordinates.flat();
}

function parseJpegDimensions(buf: Buffer): { width: number; height: number; sofMarker: number } {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error('Invalid JPEG: missing SOI (0xFFD8)');
  }
  const SOF_MARKERS = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
  ]);
  let offset = 2;
  while (offset < buf.length - 1) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;

    // Standalone markers (SOI, EOI, TEM, RST0..RST7) have no length field
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buf.length) break;
    const segmentLength = buf.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buf.length) {
      throw new Error(`Malformed JPEG segment at offset ${offset}`);
    }
    if (SOF_MARKERS.has(marker)) {
      if (offset + 7 > buf.length) {
        throw new Error('Truncated JPEG SOF frame header');
      }
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height, sofMarker: marker };
    }
    offset += segmentLength;
  }
  throw new Error('No JPEG SOF0/SOF2 frame header found');
}

describe('data/hemsedal-osm-patch.json', () => {
  it('validates against OsmPatchSchema with verified Fjellnest S/T lifts and 13 lit=yes slopes', () => {
    const patch = OsmPatchSchema.parse(readJson('hemsedal-osm-patch.json'));

    expect(Object.keys(patch.lifts).sort()).toEqual(['l-512', 'l-513']);

    const l512 = patch.lifts['l-512'];
    expect(l512.code).toBe('S');
    expect(l512.name).toBe('Fjellnest 1');
    expect(l512.liftType).toBe('conveyor');
    expect(l512.osmId).toBe('way/1418376808');

    const l513 = patch.lifts['l-513'];
    expect(l513.code).toBe('T');
    expect(l513.name).toBe('Fjellnest 2');
    expect(l513.liftType).toBe('conveyor');
    expect(l513.osmId).toBe('way/1418376809');

    for (const lift of [l512, l513]) {
      expect(isCoordInHemsedalBbox(lift.markerCoord)).toBe(true);
      expect(lift.markerCoord[0]).toBeGreaterThanOrEqual(8.524);
      expect(lift.markerCoord[0]).toBeLessThanOrEqual(8.527);
      expect(lift.markerCoord[1]).toBeGreaterThanOrEqual(60.862);
      expect(lift.markerCoord[1]).toBeLessThanOrEqual(60.865);

      for (const pt of allGeometryCoords(lift.geometry)) {
        expect(isCoordInHemsedalBbox(pt)).toBe(true);
        expect(pt[0]).toBeGreaterThanOrEqual(8.524);
        expect(pt[0]).toBeLessThanOrEqual(8.527);
        expect(pt[1]).toBeGreaterThanOrEqual(60.862);
        expect(pt[1]).toBeLessThanOrEqual(60.865);
      }
    }

    // Exact 13 verified lit=yes/piste:lit=yes SkiStar slopes
    expect(patch.litSlopes).toHaveLength(13);
    expect(patch.litSlopeIds).toHaveLength(13);
    expect(patch.litSlopeNumbers).toHaveLength(13);
    expect([...patch.litSlopeIds].sort()).toEqual([...VERIFIED_LIT_SLOPE_IDS].sort());

    // Must NEVER falsely include the 4 lit=no slopes (#6, #7, #24, #25)
    for (const excludedId of EXCLUDED_LIT_NO_SLOPE_IDS) {
      expect(patch.litSlopeIds).not.toContain(excludedId);
    }
  });
});

describe('data/hemsedal-fallback-geometries.geojson', () => {
  it('contains all 69 unique Hemsedal features inside HEMSEDAL_BBOX with s-256 MultiLineString & OSM S/T patch', () => {
    const fc = FallbackGeometriesFeatureCollectionSchema.parse(
      readJson('hemsedal-fallback-geometries.geojson'),
    );
    const osmPatch = OsmPatchSchema.parse(readJson('hemsedal-osm-patch.json'));

    expect(fc.features).toHaveLength(EXPECTED_TOTAL_ITEMS);

    const liftFeatures = fc.features.filter((f) => f.properties.category === 'lift');
    const slopeFeatures = fc.features.filter((f) => f.properties.category === 'slope');
    expect(liftFeatures).toHaveLength(EXPECTED_LIFT_COUNT);
    expect(slopeFeatures).toHaveLength(EXPECTED_SLOPE_COUNT);

    // Every coordinate and markerCoord inside HEMSEDAL_BBOX
    for (const feature of fc.features) {
      expect(
        isCoordInHemsedalBbox(feature.properties.markerCoord),
        `markerCoord out of bbox for ${feature.properties.id}`,
      ).toBe(true);
      for (const pt of allGeometryCoords(feature.geometry)) {
        expect(
          isCoordInHemsedalBbox(pt),
          `vertex ${JSON.stringify(pt)} out of bbox for ${feature.properties.id}`,
        ).toBe(true);
      }
    }

    // Slope #24 Hamarløypa (s-256) MultiLineString verified
    const s256 = slopeFeatures.find((f) => f.properties.id === 's-256');
    expect(s256).toBeDefined();
    expect(s256?.geometry.type).toBe('MultiLineString');
    if (s256?.geometry.type === 'MultiLineString') {
      expect(s256.geometry.coordinates.length).toBeGreaterThanOrEqual(2);
      for (const part of s256.geometry.coordinates) {
        expect(part.length).toBeGreaterThanOrEqual(2);
      }
    }

    // l-512 & l-513 osm-patch coordinates match hemsedal-osm-patch.json exactly
    for (const patchId of ['l-512', 'l-513'] as const) {
      const f = liftFeatures.find((feat) => feat.properties.id === patchId);
      expect(f).toBeDefined();
      expect(f?.properties.geometrySource).toBe('osm-patch');
      expect(f?.geometry).toEqual(osmPatch.lifts[patchId].geometry);
      expect(f?.properties.markerCoord).toEqual(osmPatch.lifts[patchId].markerCoord);
    }

    // isLit on all 47 slope features matches osmPatch.litSlopeIds 1-to-1
    const litSet = new Set(osmPatch.litSlopeIds);
    for (const f of slopeFeatures) {
      if (f.properties.category === 'slope') {
        expect(f.properties.isLit).toBe(litSet.has(f.properties.id));
      }
    }
  });
});

describe('data/hemsedal-fallback-status.json', () => {
  it('validates against ResortStatusResponseSchema with 69-ID bijection, zero pin collisions, and authentic data', () => {
    const status = ResortStatusResponseSchema.parse(readJson('hemsedal-fallback-status.json'));
    const fc = FallbackGeometriesFeatureCollectionSchema.parse(
      readJson('hemsedal-fallback-geometries.geojson'),
    );
    const osmPatch = OsmPatchSchema.parse(readJson('hemsedal-osm-patch.json'));

    expect(status.resort).toBe('hemsedal');
    expect(status.source).toBe('fallback');
    expect(status.lifts).toHaveLength(EXPECTED_LIFT_COUNT);
    expect(status.slopes).toHaveLength(EXPECTED_SLOPE_COUNT);

    // Exact 69-ID bijection with GeoJSON
    const statusIds = new Set([
      ...status.lifts.map((l) => l.id),
      ...status.slopes.map((s) => s.id),
    ]);
    const geoIds = new Set(fc.features.map((f) => f.properties.id));
    expect(statusIds.size).toBe(EXPECTED_TOTAL_ITEMS);
    expect([...statusIds].sort()).toEqual([...geoIds].sort());

    // Live open counts match arrays
    expect(status.summary.liftsOpen).toBe(status.lifts.filter((l) => l.isOpen).length);
    expect(status.summary.liftsTotal).toBe(EXPECTED_LIFT_COUNT);
    expect(status.summary.slopesOpen).toBe(status.slopes.filter((s) => s.isOpen).length);
    expect(status.summary.slopesTotal).toBe(EXPECTED_SLOPE_COUNT);

    // Piste map metadata
    expect(status.pisteMap.imageUrl).toBe(PISTE_MAP_API_IMAGE_URL);
    expect(status.pisteMap.naturalWidth).toBe(PISTE_MAP_NATURAL_WIDTH);
    expect(status.pisteMap.naturalHeight).toBe(PISTE_MAP_NATURAL_HEIGHT);
    expect(status.pisteMap.upstreamUrl).not.toContain('&amp;');

    // All 69 effective (x+offsetX, y+offsetY) positions inside [0..2387] x [0..1440] and strictly unique
    const allItems = [...status.lifts, ...status.slopes];
    const effectiveCoords = new Set<string>();
    for (const item of allItems) {
      const { x, y, offsetX, offsetY } = item.pistePin;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(PISTE_MAP_NATURAL_WIDTH);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(PISTE_MAP_NATURAL_HEIGHT);

      const effX = x + offsetX;
      const effY = y + offsetY;
      expect(effX).toBeGreaterThanOrEqual(0);
      expect(effX).toBeLessThanOrEqual(PISTE_MAP_NATURAL_WIDTH);
      expect(effY).toBeGreaterThanOrEqual(0);
      expect(effY).toBeLessThanOrEqual(PISTE_MAP_NATURAL_HEIGHT);

      const key = `${effX},${effY}`;
      expect(effectiveCoords.has(key), `Duplicate effective pistePin position ${key} on ${item.id}`).toBe(
        false,
      );
      effectiveCoords.add(key);
    }
    expect(effectiveCoords.size).toBe(EXPECTED_TOTAL_ITEMS);

    // Twin-lift pairs separated by >= 20px and match TWIN_LIFT_OFFSETS
    const liftById = new Map(status.lifts.map((l) => [l.id, l]));
    for (const pair of TWIN_LIFT_PAIRS) {
      const first = liftById.get(pair.first.id);
      const second = liftById.get(pair.second.id);
      expect(first).toBeDefined();
      expect(second).toBeDefined();
      expect({ offsetX: first!.pistePin.offsetX, offsetY: first!.pistePin.offsetY }).toEqual(
        TWIN_LIFT_OFFSETS[pair.first.id],
      );
      expect({ offsetX: second!.pistePin.offsetX, offsetY: second!.pistePin.offsetY }).toEqual(
        TWIN_LIFT_OFFSETS[pair.second.id],
      );
      const dx =
        second!.pistePin.x +
        second!.pistePin.offsetX -
        (first!.pistePin.x + first!.pistePin.offsetX);
      const dy =
        second!.pistePin.y +
        second!.pistePin.offsetY -
        (first!.pistePin.y + first!.pistePin.offsetY);
      expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(20);
    }

    // Critical SkiStar edge cases
    // 1. l-175 & l-293 liftType derived from group/type ('button'), NOT corrupted marker_sub_type
    expect(liftById.get('l-175')?.liftType).toBe('button');
    expect(liftById.get('l-293')?.liftType).toBe('button');

    // 2. Closed lifts must have openingHours === null
    for (const lift of status.lifts) {
      if (!lift.isOpen) {
        expect(lift.openingHours, `Closed lift ${lift.id} must have openingHours: null`).toBeNull();
      }
    }

    // 3. l-512 & l-513 have geometrySource === 'osm-patch'
    expect(liftById.get('l-512')?.geometrySource).toBe('osm-patch');
    expect(liftById.get('l-513')?.geometrySource).toBe('osm-patch');

    // 4. Exact 13 isLit === true slopes matching osmPatch.litSlopeIds
    const litSlopes = status.slopes.filter((s) => s.isLit);
    expect(litSlopes).toHaveLength(13);
    expect(litSlopes.map((s) => s.id).sort()).toEqual([...osmPatch.litSlopeIds].sort());
    for (const excludedId of EXCLUDED_LIT_NO_SLOPE_IDS) {
      expect(status.slopes.find((s) => s.id === excludedId)?.isLit).toBe(false);
    }

    // 5. Realistic non-null weather, snow, dailyMessage & skistarUpdatedText
    expect(status.skistarUpdatedText).toBeTruthy();
    expect(status.dailyMessage).toBeTruthy();
    expect(status.weather.condition).toBeTruthy();
    expect(status.weather.iconUrl).toMatch(/^https:\/\//);
    expect(status.weather.peakTempC).not.toBeNull();
    expect(status.weather.valleyTempC).not.toBeNull();
    expect(status.weather.peakWindMs).not.toBeNull();
    expect(status.weather.valleyWindMs).not.toBeNull();
    expect(status.snow.terrainCm).not.toBeNull();
    expect(status.snow.pisteCm).not.toBeNull();
  });
});

describe('data/fallback-piste-map.jpg', () => {
  it('is a valid progressive/baseline JPEG with SOI, EOI, size > 500 KB, and exact 2387x1440 dimensions', () => {
    const imgPath = path.join(DATA_DIR, 'fallback-piste-map.jpg');
    expect(fs.existsSync(imgPath)).toBe(true);

    const buf = fs.readFileSync(imgPath);
    expect(buf.length).toBeGreaterThan(500_000);
    // SOI 0xFF 0xD8
    expect(buf[0]).toBe(0xff);
    expect(buf[1]).toBe(0xd8);
    // EOI 0xFF 0xD9
    expect(buf[buf.length - 2]).toBe(0xff);
    expect(buf[buf.length - 1]).toBe(0xd9);

    const dims = parseJpegDimensions(buf);
    expect(dims.width).toBe(PISTE_MAP_NATURAL_WIDTH);
    expect(dims.height).toBe(PISTE_MAP_NATURAL_HEIGHT);
    expect([0xc0, 0xc2]).toContain(dims.sofMarker);
  });
});
