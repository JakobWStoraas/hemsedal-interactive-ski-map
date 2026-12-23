import { z } from 'zod';

// ============================================================================
// Primitive Enum Unions & Schemas
// ============================================================================

export const DataSourceSchema = z.enum(['live', 'cache', 'fallback']);
export type DataSource = z.infer<typeof DataSourceSchema>;

export const ItemCategorySchema = z.enum(['lift', 'slope']);
export type ItemCategory = z.infer<typeof ItemCategorySchema>;

export const LiftTypeSchema = z.enum(['chairlift', 't-bar', 'button', 'conveyor']);
export type LiftType = z.infer<typeof LiftTypeSchema>;

export const SlopeDifficultySchema = z.enum([
  'green',
  'blue',
  'red',
  'black',
  'green-park',
  'blue-park',
]);
export type SlopeDifficulty = z.infer<typeof SlopeDifficultySchema>;

export const QueueLevelSchema = z.enum(['none', 'green', 'orange', 'red']);
export type QueueLevel = z.infer<typeof QueueLevelSchema>;

export const StatusKeySchema = z.enum([
  'open',
  'closed',
  'closed-for-the-season',
  'info',
]);
export type StatusKey = z.infer<typeof StatusKeySchema>;

export const LiftGeometrySourceSchema = z.enum(['skistar', 'osm-patch', 'fallback']);
export type LiftGeometrySource = z.infer<typeof LiftGeometrySourceSchema>;

export const SlopeGeometrySourceSchema = z.enum(['skistar', 'fallback']);
export type SlopeGeometrySource = z.infer<typeof SlopeGeometrySourceSchema>;

// ============================================================================
// Reusable Scalar & Geometry Schemas (Zod v3 & v4 Compatible)
// ============================================================================

const ISO_8601_WITH_TZ_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(Z|[+-](\d{2}):(\d{2}))$/;

function isValidIsoTimestamp(val: string): boolean {
  const match = ISO_8601_WITH_TZ_REGEX.exec(val);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  if (month < 1 || month > 12) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (match[7] !== 'Z') {
    const tzHour = Number(match[8]);
    const tzMin = Number(match[9]);
    if (tzHour > 23 || tzMin > 59) return false;
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day < 1 || day > daysInMonth) return false;
  return !Number.isNaN(Date.parse(val));
}

export const IsoTimestampSchema = z
  .string()
  .regex(ISO_8601_WITH_TZ_REGEX, 'Must be a valid ISO 8601 timestamp with timezone')
  .refine(isValidIsoTimestamp, 'Timestamp must represent a valid calendar date and time');

export const NonEmptyStringSchema = z
  .string()
  .refine((s) => s.trim().length > 0, 'Must not be empty or whitespace-only');

function isValidHttpUrl(val: string): boolean {
  if (val.length === 0 || /[\s\u0000-\u001f\u007f]/.test(val)) {
    return false;
  }
  if (!/^https?:\/\/[^/?#]/i.test(val)) {
    return false;
  }
  try {
    const url = new URL(val);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

export const HttpUrlSchema = z
  .string()
  .refine(isValidHttpUrl, 'Must be a valid http(s) URL');

const SAFE_ROOT_RELATIVE_PATH_REGEX = /^\/(?![/\\])[^\s\u0000-\u001f\u007f]*$/;

export const SafeAssetUrlSchema = z
  .string()
  .refine(
    (val) => isValidHttpUrl(val) || SAFE_ROOT_RELATIVE_PATH_REGEX.test(val),
    'Must be a valid http(s) URL or root-relative path starting with a single "/"',
  );

export const LiftIdSchema = z
  .string()
  .regex(/^l-\d+$/, 'Lift ID must match /^l-\\d+$/');

export const SlopeIdSchema = z
  .string()
  .regex(/^s-\d+$/, 'Slope ID must match /^s-\\d+$/');

export const OsmWayIdSchema = z
  .string()
  .regex(/^way\/\d+$/, 'OSM way ID must match /^way\\/\\d+$/');

/** WGS84 [longitude, latitude] position */
export type GeoPosition = [number, number];

export const GeoPositionSchema = z.tuple([
  z.number().finite().min(-180).max(180),
  z.number().finite().min(-90).max(90),
]);

export interface GeoLineStringGeometry {
  type: 'LineString';
  coordinates: GeoPosition[];
}

export interface GeoMultiLineStringGeometry {
  type: 'MultiLineString';
  coordinates: GeoPosition[][];
}

export type GeoLineGeometry = GeoLineStringGeometry | GeoMultiLineStringGeometry;

export const GeoLineStringGeometrySchema = z.object({
  type: z.literal('LineString'),
  coordinates: z.array(GeoPositionSchema).min(2, 'LineString requires at least 2 positions'),
});

export const GeoMultiLineStringGeometrySchema = z.object({
  type: z.literal('MultiLineString'),
  coordinates: z
    .array(
      z.array(GeoPositionSchema).min(2, 'Each line in MultiLineString requires at least 2 positions'),
    )
    .min(1, 'MultiLineString requires at least 1 line'),
});

/**
 * Discriminated union rejects mismatched `type` vs `coordinates` nesting
 * (e.g. LineString with 3D array or MultiLineString with 2D array).
 */
export const GeoLineGeometrySchema = z.discriminatedUnion('type', [
  GeoLineStringGeometrySchema,
  GeoMultiLineStringGeometrySchema,
]);

// ============================================================================
// Piste Map Pin & Alert Contracts
// ============================================================================

export interface PisteMapPin {
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
}

export const PisteMapPinSchema = z.object({
  x: z.number().finite().min(0),
  y: z.number().finite().min(0),
  offsetX: z.number().finite(),
  offsetY: z.number().finite(),
});

export interface DetailedAlert {
  text: string;
  timestamp?: string;
}

export const DetailedAlertSchema = z.object({
  text: NonEmptyStringSchema,
  timestamp: NonEmptyStringSchema.optional(),
});

// ============================================================================
// Lift & Slope Domain Contracts
// ============================================================================

function refineOpenStatusConsistency(
  item: { isOpen: boolean; statusKey: StatusKey },
  ctx: z.RefinementCtx,
): void {
  if (item.statusKey === 'open' && item.isOpen !== true) {
    ctx.addIssue({
      code: 'custom',
      message: 'isOpen must be true when statusKey is "open"',
      path: ['isOpen'],
    });
  } else if (
    (item.statusKey === 'closed' || item.statusKey === 'closed-for-the-season') &&
    item.isOpen !== false
  ) {
    ctx.addIssue({
      code: 'custom',
      message: `isOpen must be false when statusKey is "${item.statusKey}"`,
      path: ['isOpen'],
    });
  }
}

export interface LiftItem {
  id: string;
  category: 'lift';
  code: string;
  name: string;
  liftType: LiftType;
  liftSubType?: string;
  isOpen: boolean;
  statusKey: StatusKey;
  openingHours: string | null;
  queueLevel: QueueLevel;
  queueTextNo: string | null;
  detailedAlert: DetailedAlert | null;
  geometry: GeoLineGeometry;
  markerCoord: [number, number];
  pistePin: PisteMapPin;
  geometrySource: LiftGeometrySource;
}

export const LiftItemSchema = z
  .object({
    id: LiftIdSchema,
    category: z.literal('lift'),
    code: NonEmptyStringSchema,
    name: NonEmptyStringSchema,
    liftType: LiftTypeSchema,
    liftSubType: NonEmptyStringSchema.optional(),
    isOpen: z.boolean(),
    statusKey: StatusKeySchema,
    openingHours: NonEmptyStringSchema.nullable(),
    queueLevel: QueueLevelSchema,
    queueTextNo: NonEmptyStringSchema.nullable(),
    detailedAlert: DetailedAlertSchema.nullable(),
    geometry: GeoLineGeometrySchema,
    markerCoord: GeoPositionSchema,
    pistePin: PisteMapPinSchema,
    geometrySource: LiftGeometrySourceSchema,
  })
  .superRefine(refineOpenStatusConsistency);

export interface SlopeItem {
  id: string;
  category: 'slope';
  number: string;
  name: string;
  difficulty: SlopeDifficulty;
  isOpen: boolean;
  statusKey: StatusKey;
  isLit: boolean;
  detailedAlert: DetailedAlert | null;
  geometry: GeoLineGeometry;
  markerCoord: [number, number];
  pistePin: PisteMapPin;
  geometrySource: SlopeGeometrySource;
}

export const SlopeItemSchema = z
  .object({
    id: SlopeIdSchema,
    category: z.literal('slope'),
    number: z.string().regex(/^\d+$/, 'Slope number must contain digits only'),
    name: NonEmptyStringSchema,
    difficulty: SlopeDifficultySchema,
    isOpen: z.boolean(),
    statusKey: StatusKeySchema,
    isLit: z.boolean(),
    detailedAlert: DetailedAlertSchema.nullable(),
    geometry: GeoLineGeometrySchema,
    markerCoord: GeoPositionSchema,
    pistePin: PisteMapPinSchema,
    geometrySource: SlopeGeometrySourceSchema,
  })
  .superRefine(refineOpenStatusConsistency);

export type ResortItem = LiftItem | SlopeItem;

export const ResortItemSchema = z.union([LiftItemSchema, SlopeItemSchema]);

// ============================================================================
// HTTP API Response Contracts (/api/hemsedal/status & /api/health)
// ============================================================================

export interface ResortSummary {
  liftsOpen: number;
  liftsTotal: number;
  slopesOpen: number;
  slopesTotal: number;
}

export const ResortSummarySchema = z.object({
  liftsOpen: z.number().int().nonnegative(),
  liftsTotal: z.number().int().nonnegative(),
  slopesOpen: z.number().int().nonnegative(),
  slopesTotal: z.number().int().nonnegative(),
});

export interface ResortWeather {
  condition: string | null;
  iconUrl: string | null;
  peakTempC: number | null;
  peakWindMs: number | null;
  peakWindGustMs: number | null;
  valleyTempC: number | null;
  valleyWindMs: number | null;
  valleyWindGustMs: number | null;
}

export const ResortWeatherSchema = z.object({
  condition: NonEmptyStringSchema.nullable(),
  iconUrl: SafeAssetUrlSchema.nullable(),
  peakTempC: z.number().finite().nullable(),
  peakWindMs: z.number().finite().nonnegative().nullable(),
  peakWindGustMs: z.number().finite().nonnegative().nullable(),
  valleyTempC: z.number().finite().nullable(),
  valleyWindMs: z.number().finite().nonnegative().nullable(),
  valleyWindGustMs: z.number().finite().nonnegative().nullable(),
});

export interface ResortSnow {
  terrainCm: number | null;
  pisteCm: number | null;
  last24hCm: number | null;
  last72hCm: number | null;
}

export const ResortSnowSchema = z.object({
  terrainCm: z.number().finite().nonnegative().nullable(),
  pisteCm: z.number().finite().nonnegative().nullable(),
  last24hCm: z.number().finite().nonnegative().nullable(),
  last72hCm: z.number().finite().nonnegative().nullable(),
});

export interface PisteMapInfo {
  imageUrl: string;
  upstreamUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export const PisteMapInfoSchema = z.object({
  imageUrl: SafeAssetUrlSchema,
  upstreamUrl: HttpUrlSchema,
  naturalWidth: z.number().int().positive(),
  naturalHeight: z.number().int().positive(),
});

export interface ResortStatusResponse {
  resort: 'hemsedal';
  source: DataSource;
  fetchedAt: string;
  skistarUpdatedText: string | null;
  dailyMessage: string | null;
  summary: ResortSummary;
  weather: ResortWeather;
  snow: ResortSnow;
  pisteMap: PisteMapInfo;
  lifts: LiftItem[];
  slopes: SlopeItem[];
  warnings: string[];
}

export const ResortStatusResponseSchema = z
  .object({
    resort: z.literal('hemsedal'),
    source: DataSourceSchema,
    fetchedAt: IsoTimestampSchema,
    skistarUpdatedText: NonEmptyStringSchema.nullable(),
    dailyMessage: NonEmptyStringSchema.nullable(),
    summary: ResortSummarySchema,
    weather: ResortWeatherSchema,
    snow: ResortSnowSchema,
    pisteMap: PisteMapInfoSchema,
    lifts: z.array(LiftItemSchema),
    slopes: z.array(SlopeItemSchema),
    warnings: z.array(NonEmptyStringSchema),
  })
  .superRefine((data, ctx) => {
    // 1. Live summary totals must match individual item arrays strictly
    const actualLiftsOpen = data.lifts.filter((l) => l.isOpen).length;
    const actualSlopesOpen = data.slopes.filter((s) => s.isOpen).length;

    if (data.summary.liftsTotal !== data.lifts.length) {
      ctx.addIssue({
        code: 'custom',
        message: `summary.liftsTotal (${data.summary.liftsTotal}) must equal lifts.length (${data.lifts.length})`,
        path: ['summary', 'liftsTotal'],
      });
    }
    if (data.summary.liftsOpen !== actualLiftsOpen) {
      ctx.addIssue({
        code: 'custom',
        message: `summary.liftsOpen (${data.summary.liftsOpen}) must equal open lifts count (${actualLiftsOpen})`,
        path: ['summary', 'liftsOpen'],
      });
    }
    if (data.summary.slopesTotal !== data.slopes.length) {
      ctx.addIssue({
        code: 'custom',
        message: `summary.slopesTotal (${data.summary.slopesTotal}) must equal slopes.length (${data.slopes.length})`,
        path: ['summary', 'slopesTotal'],
      });
    }
    if (data.summary.slopesOpen !== actualSlopesOpen) {
      ctx.addIssue({
        code: 'custom',
        message: `summary.slopesOpen (${data.summary.slopesOpen}) must equal open slopes count (${actualSlopesOpen})`,
        path: ['summary', 'slopesOpen'],
      });
    }

    // 2. No duplicate lift IDs or slope IDs, and every pistePin stays inside naturalWidth x naturalHeight
    const seenLiftIds = new Set<string>();
    data.lifts.forEach((lift, idx) => {
      if (seenLiftIds.has(lift.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `Duplicate lift id: ${lift.id}`,
          path: ['lifts', idx, 'id'],
        });
      }
      seenLiftIds.add(lift.id);

      if (lift.pistePin.x > data.pisteMap.naturalWidth) {
        ctx.addIssue({
          code: 'custom',
          message: `Lift ${lift.id} pistePin.x (${lift.pistePin.x}) exceeds naturalWidth (${data.pisteMap.naturalWidth})`,
          path: ['lifts', idx, 'pistePin', 'x'],
        });
      }
      if (lift.pistePin.y > data.pisteMap.naturalHeight) {
        ctx.addIssue({
          code: 'custom',
          message: `Lift ${lift.id} pistePin.y (${lift.pistePin.y}) exceeds naturalHeight (${data.pisteMap.naturalHeight})`,
          path: ['lifts', idx, 'pistePin', 'y'],
        });
      }

      const effX = lift.pistePin.x + lift.pistePin.offsetX;
      const effY = lift.pistePin.y + lift.pistePin.offsetY;
      if (effX < 0 || effX > data.pisteMap.naturalWidth) {
        ctx.addIssue({
          code: 'custom',
          message: `Lift ${lift.id} effective pistePin x + offsetX (${effX}) must be within [0, ${data.pisteMap.naturalWidth}]`,
          path: ['lifts', idx, 'pistePin', 'offsetX'],
        });
      }
      if (effY < 0 || effY > data.pisteMap.naturalHeight) {
        ctx.addIssue({
          code: 'custom',
          message: `Lift ${lift.id} effective pistePin y + offsetY (${effY}) must be within [0, ${data.pisteMap.naturalHeight}]`,
          path: ['lifts', idx, 'pistePin', 'offsetY'],
        });
      }
    });

    const seenSlopeIds = new Set<string>();
    data.slopes.forEach((slope, idx) => {
      if (seenSlopeIds.has(slope.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `Duplicate slope id: ${slope.id}`,
          path: ['slopes', idx, 'id'],
        });
      }
      seenSlopeIds.add(slope.id);

      if (slope.pistePin.x > data.pisteMap.naturalWidth) {
        ctx.addIssue({
          code: 'custom',
          message: `Slope ${slope.id} pistePin.x (${slope.pistePin.x}) exceeds naturalWidth (${data.pisteMap.naturalWidth})`,
          path: ['slopes', idx, 'pistePin', 'x'],
        });
      }
      if (slope.pistePin.y > data.pisteMap.naturalHeight) {
        ctx.addIssue({
          code: 'custom',
          message: `Slope ${slope.id} pistePin.y (${slope.pistePin.y}) exceeds naturalHeight (${data.pisteMap.naturalHeight})`,
          path: ['slopes', idx, 'pistePin', 'y'],
        });
      }

      const effX = slope.pistePin.x + slope.pistePin.offsetX;
      const effY = slope.pistePin.y + slope.pistePin.offsetY;
      if (effX < 0 || effX > data.pisteMap.naturalWidth) {
        ctx.addIssue({
          code: 'custom',
          message: `Slope ${slope.id} effective pistePin x + offsetX (${effX}) must be within [0, ${data.pisteMap.naturalWidth}]`,
          path: ['slopes', idx, 'pistePin', 'offsetX'],
        });
      }
      if (effY < 0 || effY > data.pisteMap.naturalHeight) {
        ctx.addIssue({
          code: 'custom',
          message: `Slope ${slope.id} effective pistePin y + offsetY (${effY}) must be within [0, ${data.pisteMap.naturalHeight}]`,
          path: ['slopes', idx, 'pistePin', 'offsetY'],
        });
      }
    });
  });

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
  cacheAgeMs: number | null;
}

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: IsoTimestampSchema,
  cacheAgeMs: z.number().finite().nonnegative().nullable(),
});

// ============================================================================
// Static Data File Schemas (data/hemsedal-osm-patch.json & fallback GeoJSON)
// ============================================================================

export interface OsmLiftPatch {
  id: string;
  code: string;
  name: string;
  liftType: LiftType;
  liftSubType?: string;
  osmId: string;
  osmName?: string;
  osmNodes?: number[];
  geometry: GeoLineGeometry;
  markerCoord: [number, number];
}

export const OsmLiftPatchSchema = z.object({
  id: LiftIdSchema,
  code: NonEmptyStringSchema,
  name: NonEmptyStringSchema,
  liftType: LiftTypeSchema,
  liftSubType: NonEmptyStringSchema.optional(),
  osmId: OsmWayIdSchema,
  osmName: NonEmptyStringSchema.optional(),
  osmNodes: z.array(z.number().int().positive()).min(2).optional(),
  geometry: GeoLineGeometrySchema,
  markerCoord: GeoPositionSchema,
});

export interface OsmLitSlopeEntry {
  id: string;
  number: string;
  name: string;
  osmWayIds: string[];
}

export const OsmLitSlopeEntrySchema = z.object({
  id: SlopeIdSchema,
  number: z.string().regex(/^\d+$/, 'Slope number must contain digits only'),
  name: NonEmptyStringSchema,
  osmWayIds: z
    .array(OsmWayIdSchema)
    .min(1)
    .refine((ids) => new Set(ids).size === ids.length, 'osmWayIds must not contain duplicates'),
});

export interface OsmPatch {
  generatedAt: string;
  source: string;
  osmTimestamp?: string;
  notes?: string;
  lifts: Record<string, OsmLiftPatch>;
  litSlopes: OsmLitSlopeEntry[];
  litSlopeIds: string[];
  litSlopeNumbers: string[];
}

export const OsmPatchSchema = z
  .object({
    generatedAt: IsoTimestampSchema,
    source: NonEmptyStringSchema,
    osmTimestamp: IsoTimestampSchema.optional(),
    notes: NonEmptyStringSchema.optional(),
    lifts: z.record(LiftIdSchema, OsmLiftPatchSchema),
    litSlopes: z.array(OsmLitSlopeEntrySchema).min(1),
    litSlopeIds: z.array(SlopeIdSchema).min(1),
    litSlopeNumbers: z.array(z.string().regex(/^\d+$/)).min(1),
  })
  .superRefine((patch, ctx) => {
    const liftEntries = Object.entries(patch.lifts);
    if (liftEntries.length === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'lifts must contain at least one lift patch entry',
        path: ['lifts'],
      });
    }
    for (const [key, lift] of liftEntries) {
      if (key !== lift.id) {
        ctx.addIssue({
          code: 'custom',
          message: `Patch lifts key "${key}" must match lift.id "${lift.id}"`,
          path: ['lifts', key, 'id'],
        });
      }
    }

    if (new Set(patch.litSlopeIds).size !== patch.litSlopeIds.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'litSlopeIds must not contain duplicates',
        path: ['litSlopeIds'],
      });
    }
    if (new Set(patch.litSlopeNumbers).size !== patch.litSlopeNumbers.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'litSlopeNumbers must not contain duplicates',
        path: ['litSlopeNumbers'],
      });
    }
    if (new Set(patch.litSlopes.map((s) => s.id)).size !== patch.litSlopes.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'litSlopes must not contain duplicate slope IDs',
        path: ['litSlopes'],
      });
    }
    if (new Set(patch.litSlopes.map((s) => s.number)).size !== patch.litSlopes.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'litSlopes must not contain duplicate slope numbers',
        path: ['litSlopes'],
      });
    }

    if (patch.litSlopes.length !== patch.litSlopeIds.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'litSlopes and litSlopeIds must have identical length',
        path: ['litSlopeIds'],
      });
    }
    if (patch.litSlopes.length !== patch.litSlopeNumbers.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'litSlopes and litSlopeNumbers must have identical length',
        path: ['litSlopeNumbers'],
      });
    }

    const commonLength = Math.min(
      patch.litSlopes.length,
      patch.litSlopeIds.length,
      patch.litSlopeNumbers.length,
    );
    for (let i = 0; i < commonLength; i += 1) {
      if (patch.litSlopes[i].id !== patch.litSlopeIds[i]) {
        ctx.addIssue({
          code: 'custom',
          message: `litSlopes[${i}].id ("${patch.litSlopes[i].id}") must equal litSlopeIds[${i}] ("${patch.litSlopeIds[i]}")`,
          path: ['litSlopeIds', i],
        });
      }
      if (patch.litSlopes[i].number !== patch.litSlopeNumbers[i]) {
        ctx.addIssue({
          code: 'custom',
          message: `litSlopes[${i}].number ("${patch.litSlopes[i].number}") must equal litSlopeNumbers[${i}] ("${patch.litSlopeNumbers[i]}")`,
          path: ['litSlopeNumbers', i],
        });
      }
    }
  });

export interface FallbackLiftFeatureProperties {
  id: string;
  category: 'lift';
  code: string;
  name: string;
  liftType: LiftType;
  liftSubType?: string;
  markerCoord: [number, number];
  geometrySource: LiftGeometrySource;
  osmId?: string;
}

export const FallbackLiftFeaturePropertiesSchema = z.object({
  id: LiftIdSchema,
  category: z.literal('lift'),
  code: NonEmptyStringSchema,
  name: NonEmptyStringSchema,
  liftType: LiftTypeSchema,
  liftSubType: NonEmptyStringSchema.optional(),
  markerCoord: GeoPositionSchema,
  geometrySource: LiftGeometrySourceSchema,
  osmId: OsmWayIdSchema.optional(),
});

export interface FallbackSlopeFeatureProperties {
  id: string;
  category: 'slope';
  number: string;
  name: string;
  difficulty: SlopeDifficulty;
  isLit: boolean;
  markerCoord: [number, number];
  geometrySource: SlopeGeometrySource;
}

export const FallbackSlopeFeaturePropertiesSchema = z.object({
  id: SlopeIdSchema,
  category: z.literal('slope'),
  number: z.string().regex(/^\d+$/),
  name: NonEmptyStringSchema,
  difficulty: SlopeDifficultySchema,
  isLit: z.boolean(),
  markerCoord: GeoPositionSchema,
  geometrySource: SlopeGeometrySourceSchema,
});

export interface FallbackGeometryFeature {
  type: 'Feature';
  id?: string;
  properties: FallbackLiftFeatureProperties | FallbackSlopeFeatureProperties;
  geometry: GeoLineGeometry;
}

export const FallbackGeometryFeatureSchema = z.object({
  type: z.literal('Feature'),
  id: z.string().regex(/^[ls]-\d+$/).optional(),
  properties: z.discriminatedUnion('category', [
    FallbackLiftFeaturePropertiesSchema,
    FallbackSlopeFeaturePropertiesSchema,
  ]),
  geometry: GeoLineGeometrySchema,
});

export interface FallbackGeometriesFeatureCollection {
  type: 'FeatureCollection';
  features: FallbackGeometryFeature[];
}

export const FallbackGeometriesFeatureCollectionSchema = z
  .object({
    type: z.literal('FeatureCollection'),
    features: z.array(FallbackGeometryFeatureSchema).min(1),
  })
  .superRefine((fc, ctx) => {
    const seenIds = new Set<string>();
    fc.features.forEach((feature, idx) => {
      const propId = feature.properties.id;
      if (feature.id !== undefined && feature.id !== propId) {
        ctx.addIssue({
          code: 'custom',
          message: `Feature.id "${feature.id}" must match properties.id "${propId}"`,
          path: ['features', idx, 'id'],
        });
      }
      if (seenIds.has(propId)) {
        ctx.addIssue({
          code: 'custom',
          message: `Duplicate feature properties.id "${propId}"`,
          path: ['features', idx, 'properties', 'id'],
        });
      }
      seenIds.add(propId);
    });
  });
