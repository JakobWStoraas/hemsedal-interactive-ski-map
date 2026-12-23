import { describe, expect, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';
import {
  DataSourceSchema,
  FallbackGeometriesFeatureCollectionSchema,
  GeoLineGeometrySchema,
  HealthResponseSchema,
  HttpUrlSchema,
  IsoTimestampSchema,
  ItemCategorySchema,
  LiftItemSchema,
  LiftTypeSchema,
  NonEmptyStringSchema,
  OsmLitSlopeEntrySchema,
  OsmPatchSchema,
  QueueLevelSchema,
  ResortItemSchema,
  ResortStatusResponseSchema,
  SafeAssetUrlSchema,
  SlopeDifficultySchema,
  SlopeItemSchema,
  StatusKeySchema,
  type FallbackGeometriesFeatureCollection,
  type HealthResponse,
  type LiftItem,
  type OsmPatch,
  type ResortItem,
  type ResortStatusResponse,
  type SlopeItem,
} from '../../shared/types.js';

function makeValidLift(overrides: Partial<LiftItem> = {}): LiftItem {
  return {
    id: 'l-178',
    category: 'lift',
    code: 'E',
    name: 'Hollvin Express',
    liftType: 'chairlift',
    liftSubType: 'chair-8',
    isOpen: true,
    statusKey: 'open',
    openingHours: '9:00 \u2013 15:30',
    queueLevel: 'green',
    queueTextNo: 'Ingen kø',
    detailedAlert: null,
    geometry: {
      type: 'LineString',
      coordinates: [
        [8.513, 60.861],
        [8.514, 60.855],
      ],
    },
    markerCoord: [8.5135, 60.858],
    pistePin: { x: 1200, y: 700, offsetX: 0, offsetY: 0 },
    geometrySource: 'skistar',
    ...overrides,
  };
}

function makeValidSlope(overrides: Partial<SlopeItem> = {}): SlopeItem {
  return {
    id: 's-234',
    category: 'slope',
    number: '1',
    name: 'Trolløypa',
    difficulty: 'green',
    isOpen: true,
    statusKey: 'open',
    isLit: true,
    detailedAlert: null,
    geometry: {
      type: 'LineString',
      coordinates: [
        [8.514, 60.861],
        [8.512, 60.857],
      ],
    },
    markerCoord: [8.513, 60.859],
    pistePin: { x: 1150, y: 650, offsetX: 0, offsetY: 0 },
    geometrySource: 'skistar',
    ...overrides,
  };
}

function makeValidStatusResponse(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const lifts = overrides.lifts ?? [makeValidLift()];
  const slopes = overrides.slopes ?? [makeValidSlope()];
  return {
    resort: 'hemsedal',
    source: 'live',
    fetchedAt: '2026-12-23T12:45:00.000Z',
    skistarUpdatedText: 'Oppdatert: I dag 08:54',
    dailyMessage: 'Fine forhold i bakkene i dag!',
    summary: {
      liftsOpen: lifts.filter((l) => l.isOpen).length,
      liftsTotal: lifts.length,
      slopesOpen: slopes.filter((s) => s.isOpen).length,
      slopesTotal: slopes.length,
    },
    weather: {
      condition: 'Lett snø',
      iconUrl: 'https://www.skistar.com/LpvImageService/SvgWeatherIcon/2775015',
      peakTempC: -5,
      peakWindMs: 1,
      peakWindGustMs: 2,
      valleyTempC: 0,
      valleyWindMs: 4,
      valleyWindGustMs: 7,
    },
    snow: {
      terrainCm: 19,
      pisteCm: 76,
      last24hCm: 5,
      last72hCm: 6,
    },
    pisteMap: {
      imageUrl: '/api/hemsedal/piste-map-image',
      upstreamUrl:
        'https://www.skistar.com/globalassets/myskistarapp/pistemaps/hemsedal/2627/2627_hemsedal-2387x1440.jpg?maxwidth=2880&quality=90',
      naturalWidth: 2387,
      naturalHeight: 1440,
    },
    lifts,
    slopes,
    warnings: [],
    ...overrides,
  };
}

describe('shared/types.ts — Enum & Scalar Schemas', () => {
  it('accepts all valid enum members and rejects unknown values', () => {
    for (const v of ['live', 'cache', 'fallback']) {
      expect(DataSourceSchema.parse(v)).toBe(v);
    }
    expect(DataSourceSchema.safeParse('stale').success).toBe(false);

    for (const v of ['lift', 'slope']) {
      expect(ItemCategorySchema.parse(v)).toBe(v);
    }
    expect(ItemCategorySchema.safeParse('park').success).toBe(false);

    for (const v of ['chairlift', 't-bar', 'button', 'conveyor']) {
      expect(LiftTypeSchema.parse(v)).toBe(v);
    }
    expect(LiftTypeSchema.safeParse('gondola').success).toBe(false);

    for (const v of ['green', 'blue', 'red', 'black', 'green-park', 'blue-park']) {
      expect(SlopeDifficultySchema.parse(v)).toBe(v);
    }
    expect(SlopeDifficultySchema.safeParse('yellow').success).toBe(false);
    expect(SlopeDifficultySchema.safeParse('orange-park').success).toBe(false);

    for (const v of ['none', 'green', 'orange', 'red']) {
      expect(QueueLevelSchema.parse(v)).toBe(v);
    }
    expect(QueueLevelSchema.safeParse('high').success).toBe(false);

    for (const v of ['open', 'closed', 'closed-for-the-season', 'info']) {
      expect(StatusKeySchema.parse(v)).toBe(v);
    }
    expect(StatusKeySchema.safeParse('unknown').success).toBe(false);
  });

  it('validates ISO 8601 timestamps strictly including calendar date bounds', () => {
    expect(IsoTimestampSchema.safeParse('2026-12-23T12:45:00Z').success).toBe(true);
    expect(IsoTimestampSchema.safeParse('2026-12-23T12:45:00.123Z').success).toBe(true);
    expect(IsoTimestampSchema.safeParse('2026-12-23T13:45:00+01:00').success).toBe(true);
    expect(IsoTimestampSchema.safeParse('2024-02-29T12:00:00Z').success).toBe(true);

    expect(IsoTimestampSchema.safeParse('2026-12-23T12:45:00').success).toBe(false);
    expect(IsoTimestampSchema.safeParse('not-a-date').success).toBe(false);
    expect(IsoTimestampSchema.safeParse('2026-02-31T00:00:00Z').success).toBe(false);
    expect(IsoTimestampSchema.safeParse('2026-13-01T00:00:00Z').success).toBe(false);
    expect(IsoTimestampSchema.safeParse('2026-12-23T25:00:00Z').success).toBe(false);
  });

  it('validates HttpUrlSchema strictly using WHATWG URL parsing', () => {
    const validUrls = [
      'https://a',
      'http://localhost:3001/api/hemsedal/status',
      'https://www.skistar.com/LpvImageService/SvgWeatherIcon/2775015',
      'https://www.skistar.com/globalassets/myskistarapp/pistemaps/hemsedal/2627/2627_hemsedal-2387x1440.jpg?maxwidth=2880&quality=90',
      'https://[::1]:8443/piste',
    ];
    for (const url of validUrls) {
      expect(HttpUrlSchema.safeParse(url).success, `expected valid URL: ${url}`).toBe(true);
    }

    const invalidUrls = [
      '',
      'https://[invalid',
      'https://foo:bar:baz',
      'javascript:alert(1)',
      'ftp://example.com',
      'data:image/svg+xml,<svg/>',
      'https://',
      'https:///path',
      'https://example.com/with space',
      ' https://example.com',
      'https://example.com\n',
      '/api/hemsedal/piste-map-image',
      '//evil.example/img.jpg',
    ];
    for (const url of invalidUrls) {
      expect(HttpUrlSchema.safeParse(url).success, `expected invalid URL: ${url}`).toBe(false);
    }
  });

  it('validates SafeAssetUrlSchema accepting safe http(s) URLs and single-slash root-relative paths', () => {
    const validAssets = [
      '/api/hemsedal/piste-map-image',
      '/icons/weather.svg',
      'https://www.skistar.com/LpvImageService/SvgWeatherIcon/2775015',
      'http://127.0.0.1:3001/api/hemsedal/piste-map-image',
    ];
    for (const asset of validAssets) {
      expect(SafeAssetUrlSchema.safeParse(asset).success, `expected valid asset: ${asset}`).toBe(
        true,
      );
    }

    const invalidAssets = [
      '',
      '   ',
      'javascript:alert(1)',
      '//evil.example/img.jpg',
      '/\\evil.example/img.jpg',
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
      'not-a-url',
      'relative/path.png',
      '/api/has space.jpg',
      'https://[invalid',
      'ftp://example.com/map.jpg',
    ];
    for (const asset of invalidAssets) {
      expect(
        SafeAssetUrlSchema.safeParse(asset).success,
        `expected invalid asset: ${asset}`,
      ).toBe(false);
    }
  });

  it('rejects empty and whitespace-only strings in NonEmptyStringSchema without mutating valid values', () => {
    expect(NonEmptyStringSchema.parse('Hollvin Express')).toBe('Hollvin Express');
    expect(NonEmptyStringSchema.parse(' padded ')).toBe(' padded ');

    for (const bad of ['', ' ', '   ', '\t\n']) {
      expect(NonEmptyStringSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('shared/types.ts — GeoLineGeometrySchema', () => {
  it('accepts valid LineString and MultiLineString geometries', () => {
    const line2 = {
      type: 'LineString',
      coordinates: [
        [8.51, 60.85],
        [8.52, 60.86],
      ],
    };
    expect(GeoLineGeometrySchema.safeParse(line2).success).toBe(true);

    const line15 = {
      type: 'LineString',
      coordinates: Array.from({ length: 15 }, (_, i) => [8.5 + i * 0.001, 60.84 + i * 0.001]),
    };
    expect(GeoLineGeometrySchema.safeParse(line15).success).toBe(true);

    const multi = {
      type: 'MultiLineString',
      coordinates: [
        [
          [8.51, 60.85],
          [8.515, 60.855],
        ],
        [
          [8.52, 60.85],
          [8.525, 60.855],
          [8.53, 60.86],
        ],
      ],
    };
    expect(GeoLineGeometrySchema.safeParse(multi).success).toBe(true);
  });

  it('rejects degenerate lines, mismatched nesting, invalid WGS84 values, and unsupported types', () => {
    expect(GeoLineGeometrySchema.safeParse({ type: 'LineString', coordinates: [] }).success).toBe(
      false,
    );
    expect(
      GeoLineGeometrySchema.safeParse({ type: 'LineString', coordinates: [[8.51, 60.85]] }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({ type: 'MultiLineString', coordinates: [] }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'MultiLineString',
        coordinates: [[[8.51, 60.85]]],
      }).success,
    ).toBe(false);

    // Mismatched nesting
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [
          [
            [8.51, 60.85],
            [8.52, 60.86],
          ],
        ],
      }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'MultiLineString',
        coordinates: [
          [8.51, 60.85],
          [8.52, 60.86],
        ],
      }).success,
    ).toBe(false);

    // Non-finite, out-of-range, and wrong tuple lengths
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [
          [Number.NaN, 60.85],
          [8.52, 60.86],
        ],
      }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [
          [Number.POSITIVE_INFINITY, 60.85],
          [8.52, 60.86],
        ],
      }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [
          [185, 60.85],
          [8.52, 60.86],
        ],
      }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [
          [8.51, -95],
          [8.52, 60.86],
        ],
      }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [[8.51], [8.52, 60.86]],
      }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'LineString',
        coordinates: [
          [8.51, 60.85, 700],
          [8.52, 60.86],
        ],
      }).success,
    ).toBe(false);

    // Unsupported types
    expect(
      GeoLineGeometrySchema.safeParse({ type: 'Point', coordinates: [8.51, 60.85] }).success,
    ).toBe(false);
    expect(
      GeoLineGeometrySchema.safeParse({
        type: 'Polygon',
        coordinates: [
          [
            [8.51, 60.85],
            [8.52, 60.85],
            [8.52, 60.86],
            [8.51, 60.85],
          ],
        ],
      }).success,
    ).toBe(false);
  });
});

describe('shared/types.ts — LiftItemSchema, SlopeItemSchema & ResortItemSchema', () => {
  it('validates lifts with optional fields and rejects malformed lifts', () => {
    const valid = makeValidLift();
    expect(LiftItemSchema.safeParse(valid).success).toBe(true);

    const withoutSubType = makeValidLift({
      liftSubType: undefined,
      detailedAlert: { text: 'Vindutsatt', timestamp: '09:15' },
    });
    expect(LiftItemSchema.safeParse(withoutSubType).success).toBe(true);

    expect(LiftItemSchema.safeParse(makeValidLift({ id: 's-234' })).success).toBe(false);
    expect(LiftItemSchema.safeParse(makeValidLift({ id: 'l-abc' })).success).toBe(false);
    expect(
      LiftItemSchema.safeParse({ ...valid, category: 'slope' }).success,
    ).toBe(false);
    expect(
      LiftItemSchema.safeParse(
        makeValidLift({ pistePin: { x: -1, y: 100, offsetX: 0, offsetY: 0 } }),
      ).success,
    ).toBe(false);
    expect(
      LiftItemSchema.safeParse({ ...valid, geometrySource: 'manual' }).success,
    ).toBe(false);
  });

  it('validates slopes (including MultiLineString and parks) and discriminates ResortItemSchema', () => {
    const multiSlope = makeValidSlope({
      id: 's-256',
      number: '24',
      name: 'Hamarløypa',
      difficulty: 'blue-park',
      isLit: false,
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          [
            [8.51, 60.85],
            [8.52, 60.86],
          ],
          [
            [8.515, 60.85],
            [8.525, 60.86],
          ],
        ],
      },
    });
    expect(SlopeItemSchema.safeParse(multiSlope).success).toBe(true);
    expect(ResortItemSchema.parse(multiSlope).category).toBe('slope');
    expect(ResortItemSchema.parse(makeValidLift()).category).toBe('lift');

    expect(SlopeItemSchema.safeParse(makeValidSlope({ id: 'l-178' })).success).toBe(false);
    expect(SlopeItemSchema.safeParse(makeValidSlope({ number: 'E' })).success).toBe(false);
    expect(
      SlopeItemSchema.safeParse({ ...makeValidSlope(), category: 'lift' }).success,
    ).toBe(false);
    expect(
      SlopeItemSchema.safeParse({ ...makeValidSlope(), geometrySource: 'osm-patch' }).success,
    ).toBe(false);
  });

  it('enforces isOpen vs statusKey consistency across LiftItemSchema, SlopeItemSchema, and ResortItemSchema', () => {
    // Valid consistent combinations
    const validLiftCases: Array<Pick<LiftItem, 'isOpen' | 'statusKey'>> = [
      { isOpen: true, statusKey: 'open' },
      { isOpen: false, statusKey: 'closed' },
      { isOpen: false, statusKey: 'closed-for-the-season' },
      { isOpen: true, statusKey: 'info' },
      { isOpen: false, statusKey: 'info' },
    ];
    for (const c of validLiftCases) {
      const lift = makeValidLift(c);
      expect(LiftItemSchema.safeParse(lift).success).toBe(true);
      expect(ResortItemSchema.safeParse(lift).success).toBe(true);
    }

    const validSlopeCases: Array<Pick<SlopeItem, 'isOpen' | 'statusKey'>> = [
      { isOpen: true, statusKey: 'open' },
      { isOpen: false, statusKey: 'closed' },
      { isOpen: false, statusKey: 'closed-for-the-season' },
      { isOpen: true, statusKey: 'info' },
      { isOpen: false, statusKey: 'info' },
    ];
    for (const c of validSlopeCases) {
      const slope = makeValidSlope(c);
      expect(SlopeItemSchema.safeParse(slope).success).toBe(true);
      expect(ResortItemSchema.safeParse(slope).success).toBe(true);
    }

    // Contradictory combinations must be rejected
    const invalidCases: Array<Pick<LiftItem, 'isOpen' | 'statusKey'>> = [
      { isOpen: true, statusKey: 'closed' },
      { isOpen: true, statusKey: 'closed-for-the-season' },
      { isOpen: false, statusKey: 'open' },
    ];
    for (const c of invalidCases) {
      const liftRes = LiftItemSchema.safeParse(makeValidLift(c));
      expect(liftRes.success).toBe(false);
      if (!liftRes.success) {
        expect(liftRes.error.issues.some((i) => i.path.includes('isOpen'))).toBe(true);
      }
      expect(ResortItemSchema.safeParse(makeValidLift(c)).success).toBe(false);

      const slopeRes = SlopeItemSchema.safeParse(makeValidSlope(c));
      expect(slopeRes.success).toBe(false);
      if (!slopeRes.success) {
        expect(slopeRes.error.issues.some((i) => i.path.includes('isOpen'))).toBe(true);
      }
      expect(ResortItemSchema.safeParse(makeValidSlope(c)).success).toBe(false);
    }
  });

  it('rejects whitespace-only human-readable text fields on lifts and slopes', () => {
    expect(LiftItemSchema.safeParse(makeValidLift({ name: '   ' })).success).toBe(false);
    expect(LiftItemSchema.safeParse(makeValidLift({ code: '\t' })).success).toBe(false);
    expect(LiftItemSchema.safeParse(makeValidLift({ liftSubType: '  ' })).success).toBe(false);
    expect(LiftItemSchema.safeParse(makeValidLift({ openingHours: '   ' })).success).toBe(false);
    expect(LiftItemSchema.safeParse(makeValidLift({ queueTextNo: ' \n ' })).success).toBe(false);
    expect(
      LiftItemSchema.safeParse(makeValidLift({ detailedAlert: { text: '   ' } })).success,
    ).toBe(false);
    expect(
      LiftItemSchema.safeParse(
        makeValidLift({ detailedAlert: { text: 'Vind', timestamp: '   ' } }),
      ).success,
    ).toBe(false);

    expect(SlopeItemSchema.safeParse(makeValidSlope({ name: '   ' })).success).toBe(false);
  });
});

describe('shared/types.ts — ResortStatusResponseSchema & HealthResponseSchema', () => {
  it('validates HealthResponseSchema', () => {
    expect(
      HealthResponseSchema.safeParse({
        status: 'ok',
        timestamp: '2026-12-23T12:45:00Z',
        cacheAgeMs: 1234,
      }).success,
    ).toBe(true);
    expect(
      HealthResponseSchema.safeParse({
        status: 'ok',
        timestamp: '2026-12-23T12:45:00Z',
        cacheAgeMs: null,
      }).success,
    ).toBe(true);
    expect(
      HealthResponseSchema.safeParse({
        status: 'error',
        timestamp: '2026-12-23T12:45:00Z',
        cacheAgeMs: null,
      }).success,
    ).toBe(false);
    expect(
      HealthResponseSchema.safeParse({
        status: 'ok',
        timestamp: '2026-12-23T12:45:00Z',
        cacheAgeMs: -1,
      }).success,
    ).toBe(false);
  });

  it('validates ResortStatusResponseSchema and enforces all cross-field invariants', () => {
    const valid = makeValidStatusResponse();
    expect(ResortStatusResponseSchema.safeParse(valid).success).toBe(true);

    // Wrong resort, invalid timestamp, non-HTTP URL
    expect(ResortStatusResponseSchema.safeParse({ ...valid, resort: 'are' }).success).toBe(false);
    expect(ResortStatusResponseSchema.safeParse({ ...valid, fetchedAt: 'today' }).success).toBe(
      false,
    );
    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        pisteMap: { ...valid.pisteMap, upstreamUrl: 'ftp://example.com/map.jpg' },
      }).success,
    ).toBe(false);

    // Mismatched summary counts
    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        summary: { ...valid.summary, liftsOpen: 0 },
      }).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        summary: { ...valid.summary, slopesOpen: 0 },
      }).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        summary: { ...valid.summary, liftsTotal: 22 },
      }).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        summary: { ...valid.summary, slopesTotal: 47 },
      }).success,
    ).toBe(false);

    // Duplicate IDs
    const dupLiftResp = makeValidStatusResponse({
      lifts: [makeValidLift({ id: 'l-178' }), makeValidLift({ id: 'l-178' })],
    });
    expect(ResortStatusResponseSchema.safeParse(dupLiftResp).success).toBe(false);

    const dupSlopeResp = makeValidStatusResponse({
      slopes: [makeValidSlope({ id: 's-234' }), makeValidSlope({ id: 's-234' })],
    });
    expect(ResortStatusResponseSchema.safeParse(dupSlopeResp).success).toBe(false);

    // Out-of-bounds pistePin
    const oobLift = makeValidStatusResponse({
      lifts: [makeValidLift({ pistePin: { x: 2400, y: 500, offsetX: 0, offsetY: 0 } })],
    });
    expect(ResortStatusResponseSchema.safeParse(oobLift).success).toBe(false);

    const oobSlope = makeValidStatusResponse({
      slopes: [makeValidSlope({ pistePin: { x: 500, y: 1500, offsetX: 0, offsetY: 0 } })],
    });
    expect(ResortStatusResponseSchema.safeParse(oobSlope).success).toBe(false);
  });

  it('enforces effective pistePin (x + offsetX, y + offsetY) bounds on lifts and slopes', () => {
    // Valid offsets staying inside [0, 2387] x [0, 1440] (including exact edges)
    const validOffsets = makeValidStatusResponse({
      lifts: [
        makeValidLift({ id: 'l-175', pistePin: { x: 14, y: 14, offsetX: -14, offsetY: -14 } }),
        makeValidLift({ id: 'l-176', pistePin: { x: 2373, y: 1426, offsetX: 14, offsetY: 14 } }),
      ],
      slopes: [
        makeValidSlope({ id: 's-234', pistePin: { x: 20, y: 1420, offsetX: -20, offsetY: 20 } }),
      ],
    });
    expect(ResortStatusResponseSchema.safeParse(validOffsets).success).toBe(true);

    // Out-of-bounds effective positions on lifts
    const liftNegEffX = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        lifts: [makeValidLift({ pistePin: { x: 10, y: 100, offsetX: -50, offsetY: 0 } })],
      }),
    );
    expect(liftNegEffX.success).toBe(false);
    if (!liftNegEffX.success) {
      expect(
        liftNegEffX.error.issues.some((i) => i.path.join('.') === 'lifts.0.pistePin.offsetX'),
      ).toBe(true);
    }

    const liftOverEffX = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        lifts: [makeValidLift({ pistePin: { x: 2380, y: 100, offsetX: 50, offsetY: 0 } })],
      }),
    );
    expect(liftOverEffX.success).toBe(false);
    if (!liftOverEffX.success) {
      expect(
        liftOverEffX.error.issues.some((i) => i.path.join('.') === 'lifts.0.pistePin.offsetX'),
      ).toBe(true);
    }

    const liftNegEffY = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        lifts: [makeValidLift({ pistePin: { x: 100, y: 5, offsetX: 0, offsetY: -20 } })],
      }),
    );
    expect(liftNegEffY.success).toBe(false);
    if (!liftNegEffY.success) {
      expect(
        liftNegEffY.error.issues.some((i) => i.path.join('.') === 'lifts.0.pistePin.offsetY'),
      ).toBe(true);
    }

    const liftOverEffY = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        lifts: [makeValidLift({ pistePin: { x: 100, y: 1435, offsetX: 0, offsetY: 20 } })],
      }),
    );
    expect(liftOverEffY.success).toBe(false);
    if (!liftOverEffY.success) {
      expect(
        liftOverEffY.error.issues.some((i) => i.path.join('.') === 'lifts.0.pistePin.offsetY'),
      ).toBe(true);
    }

    // Out-of-bounds effective positions on slopes
    const slopeNegEffX = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        slopes: [makeValidSlope({ pistePin: { x: 10, y: 100, offsetX: -50, offsetY: 0 } })],
      }),
    );
    expect(slopeNegEffX.success).toBe(false);
    if (!slopeNegEffX.success) {
      expect(
        slopeNegEffX.error.issues.some((i) => i.path.join('.') === 'slopes.0.pistePin.offsetX'),
      ).toBe(true);
    }

    const slopeOverEffX = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        slopes: [makeValidSlope({ pistePin: { x: 2380, y: 100, offsetX: 50, offsetY: 0 } })],
      }),
    );
    expect(slopeOverEffX.success).toBe(false);
    if (!slopeOverEffX.success) {
      expect(
        slopeOverEffX.error.issues.some((i) => i.path.join('.') === 'slopes.0.pistePin.offsetX'),
      ).toBe(true);
    }

    const slopeNegEffY = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        slopes: [makeValidSlope({ pistePin: { x: 100, y: 5, offsetX: 0, offsetY: -20 } })],
      }),
    );
    expect(slopeNegEffY.success).toBe(false);
    if (!slopeNegEffY.success) {
      expect(
        slopeNegEffY.error.issues.some((i) => i.path.join('.') === 'slopes.0.pistePin.offsetY'),
      ).toBe(true);
    }

    const slopeOverEffY = ResortStatusResponseSchema.safeParse(
      makeValidStatusResponse({
        slopes: [makeValidSlope({ pistePin: { x: 100, y: 1435, offsetX: 0, offsetY: 20 } })],
      }),
    );
    expect(slopeOverEffY.success).toBe(false);
    if (!slopeOverEffY.success) {
      expect(
        slopeOverEffY.error.issues.some((i) => i.path.join('.') === 'slopes.0.pistePin.offsetY'),
      ).toBe(true);
    }
  });

  it('rejects contradictory isOpen/statusKey, unsafe asset URLs, and whitespace-only strings in ResortStatusResponseSchema', () => {
    const valid = makeValidStatusResponse();

    // Contradictory isOpen vs statusKey in response
    expect(
      ResortStatusResponseSchema.safeParse(
        makeValidStatusResponse({
          lifts: [makeValidLift({ isOpen: true, statusKey: 'closed' })],
        }),
      ).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse(
        makeValidStatusResponse({
          lifts: [makeValidLift({ isOpen: true, statusKey: 'closed-for-the-season' })],
        }),
      ).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse(
        makeValidStatusResponse({
          slopes: [makeValidSlope({ isOpen: false, statusKey: 'open' })],
        }),
      ).success,
    ).toBe(false);

    // Info status allowed with both isOpen true and false
    expect(
      ResortStatusResponseSchema.safeParse(
        makeValidStatusResponse({
          lifts: [makeValidLift({ isOpen: true, statusKey: 'info' })],
          slopes: [makeValidSlope({ isOpen: false, statusKey: 'info' })],
        }),
      ).success,
    ).toBe(true);

    // Unsafe weather.iconUrl and pisteMap.imageUrl rejected; safe URLs/paths accepted
    const unsafeUrls = [
      'javascript:alert(1)',
      '//evil.example/img.jpg',
      'data:image/svg+xml,<svg/>',
      'not-a-url',
      'https://[invalid',
    ];
    for (const bad of unsafeUrls) {
      expect(
        ResortStatusResponseSchema.safeParse({
          ...valid,
          weather: { ...valid.weather, iconUrl: bad },
        }).success,
        `expected weather.iconUrl to reject ${bad}`,
      ).toBe(false);

      expect(
        ResortStatusResponseSchema.safeParse({
          ...valid,
          pisteMap: { ...valid.pisteMap, imageUrl: bad },
        }).success,
        `expected pisteMap.imageUrl to reject ${bad}`,
      ).toBe(false);
    }

    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        weather: { ...valid.weather, iconUrl: null },
        pisteMap: {
          ...valid.pisteMap,
          imageUrl: 'https://www.skistar.com/LpvImageService/SvgWeatherIcon/2775015',
        },
      }).success,
    ).toBe(true);

    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        weather: { ...valid.weather, iconUrl: '/api/hemsedal/piste-map-image' },
      }).success,
    ).toBe(true);

    // Whitespace-only top-level/weather strings rejected
    expect(
      ResortStatusResponseSchema.safeParse({ ...valid, skistarUpdatedText: '   ' }).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse({ ...valid, dailyMessage: '\t\n' }).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse({
        ...valid,
        weather: { ...valid.weather, condition: '   ' },
      }).success,
    ).toBe(false);
    expect(
      ResortStatusResponseSchema.safeParse({ ...valid, warnings: ['   '] }).success,
    ).toBe(false);
  });
});

describe('shared/types.ts — Static File Schemas (OsmPatch & FallbackGeometries)', () => {
  const validPatch: OsmPatch = {
    generatedAt: '2026-12-23T12:45:00Z',
    source: 'OpenStreetMap',
    osmTimestamp: '2026-12-23T12:39:09Z',
    lifts: {
      'l-512': {
        id: 'l-512',
        code: 'S',
        name: 'Fjellnest 1',
        liftType: 'conveyor',
        liftSubType: 'conveyorbelt',
        osmId: 'way/1418376808',
        osmName: 'Transportheis 1',
        osmNodes: [13034347204, 13034347205],
        geometry: {
          type: 'LineString',
          coordinates: [
            [8.5258668, 60.8641504],
            [8.5257891, 60.8634907],
          ],
        },
        markerCoord: [8.525828, 60.863821],
      },
    },
    litSlopes: [{ id: 's-234', number: '1', name: 'Trolløypa', osmWayIds: ['way/54135164'] }],
    litSlopeIds: ['s-234'],
    litSlopeNumbers: ['1'],
  };

  it('validates OsmPatchSchema and enforces key/id and 1-to-1 litSlope invariants', () => {
    expect(OsmPatchSchema.safeParse(validPatch).success).toBe(true);

    // Key/id mismatch
    expect(
      OsmPatchSchema.safeParse({
        ...validPatch,
        lifts: {
          'l-512': { ...validPatch.lifts['l-512'], id: 'l-513' },
        },
      }).success,
    ).toBe(false);

    // Duplicate litSlopeIds
    expect(
      OsmPatchSchema.safeParse({
        ...validPatch,
        litSlopes: [validPatch.litSlopes[0], validPatch.litSlopes[0]],
        litSlopeIds: ['s-234', 's-234'],
        litSlopeNumbers: ['1', '1'],
      }).success,
    ).toBe(false);

    // Length mismatch
    expect(
      OsmPatchSchema.safeParse({
        ...validPatch,
        litSlopeNumbers: ['1', '2'],
      }).success,
    ).toBe(false);

    // 1-to-1 id mismatch
    expect(
      OsmPatchSchema.safeParse({
        ...validPatch,
        litSlopeIds: ['s-235'],
      }).success,
    ).toBe(false);

    // 1-to-1 number mismatch
    expect(
      OsmPatchSchema.safeParse({
        ...validPatch,
        litSlopeNumbers: ['2'],
      }).success,
    ).toBe(false);

    // Empty lifts object rejected
    const emptyLiftsRes = OsmPatchSchema.safeParse({
      ...validPatch,
      lifts: {},
    });
    expect(emptyLiftsRes.success).toBe(false);
    if (!emptyLiftsRes.success) {
      expect(emptyLiftsRes.error.issues.some((i) => i.path.join('.') === 'lifts')).toBe(true);
    }

    // Duplicate osmWayIds inside litSlopes[i] rejected
    const dupOsmWaysEntry = {
      ...validPatch.litSlopes[0],
      osmWayIds: ['way/54135164', 'way/54135164'],
    };
    expect(OsmLitSlopeEntrySchema.safeParse(dupOsmWaysEntry).success).toBe(false);
    const dupOsmWaysRes = OsmPatchSchema.safeParse({
      ...validPatch,
      litSlopes: [dupOsmWaysEntry],
    });
    expect(dupOsmWaysRes.success).toBe(false);
    if (!dupOsmWaysRes.success) {
      expect(
        dupOsmWaysRes.error.issues.some((i) => i.path.join('.') === 'litSlopes.0.osmWayIds'),
      ).toBe(true);
    }

    // Whitespace-only strings in OsmPatch rejected
    expect(OsmPatchSchema.safeParse({ ...validPatch, source: '   ' }).success).toBe(false);
    expect(
      OsmPatchSchema.safeParse({
        ...validPatch,
        lifts: {
          'l-512': { ...validPatch.lifts['l-512'], osmName: '   ' },
        },
      }).success,
    ).toBe(false);
  });

  it('validates FallbackGeometriesFeatureCollectionSchema invariants', () => {
    const validFc: FallbackGeometriesFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'l-178',
          properties: {
            id: 'l-178',
            category: 'lift',
            code: 'E',
            name: 'Hollvin Express',
            liftType: 'chairlift',
            markerCoord: [8.513, 60.861],
            geometrySource: 'skistar',
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [8.513, 60.861],
              [8.514, 60.855],
            ],
          },
        },
      ],
    };
    expect(FallbackGeometriesFeatureCollectionSchema.safeParse(validFc).success).toBe(true);

    // Mismatched feature.id vs properties.id
    expect(
      FallbackGeometriesFeatureCollectionSchema.safeParse({
        ...validFc,
        features: [{ ...validFc.features[0], id: 'l-999' }],
      }).success,
    ).toBe(false);

    // Duplicate feature IDs
    expect(
      FallbackGeometriesFeatureCollectionSchema.safeParse({
        ...validFc,
        features: [validFc.features[0], validFc.features[0]],
      }).success,
    ).toBe(false);
  });
});

describe('shared/types.ts — TypeScript Type Alignment', () => {
  it('matches inferred Zod types with exported TypeScript interfaces', () => {
    expectTypeOf<z.infer<typeof LiftItemSchema>>().toEqualTypeOf<LiftItem>();
    expectTypeOf<z.infer<typeof SlopeItemSchema>>().toEqualTypeOf<SlopeItem>();
    expectTypeOf<z.infer<typeof ResortItemSchema>>().toEqualTypeOf<ResortItem>();
    expectTypeOf<z.infer<typeof ResortStatusResponseSchema>>().toEqualTypeOf<ResortStatusResponse>();
    expectTypeOf<z.infer<typeof HealthResponseSchema>>().toEqualTypeOf<HealthResponse>();
    expectTypeOf<z.infer<typeof OsmPatchSchema>>().toEqualTypeOf<OsmPatch>();
    expectTypeOf<
      z.infer<typeof FallbackGeometriesFeatureCollectionSchema>
    >().toEqualTypeOf<FallbackGeometriesFeatureCollection>();
  });
});
