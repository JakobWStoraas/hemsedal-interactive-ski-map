import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PISTE_MAP_UPSTREAM_URL,
  PISTE_MAP_API_IMAGE_URL,
  PISTE_MAP_NATURAL_HEIGHT,
  PISTE_MAP_NATURAL_WIDTH,
  RESORT_ID,
  getTwinLiftOffset,
} from '../../shared/constants.js';
import {
  FallbackGeometriesFeatureCollectionSchema,
  OsmPatchSchema,
  ResortStatusResponseSchema,
  type DataSource,
  type FallbackGeometriesFeatureCollection,
  type LiftItem,
  type OsmPatch,
  type ResortStatusResponse,
  type SlopeItem,
} from '../../shared/types.js';
import {
  parseGeoJsonFeatures,
  parsePistMapHtml,
  parseWeatherAndReportHtml,
} from './parsers.js';
import type { SkistarRawBundle } from './skistarClient.js';

export interface StaticDatasets {
  osmPatch: OsmPatch;
  fallbackGeometries: FallbackGeometriesFeatureCollection;
  fallbackStatus: ResortStatusResponse;
  fallbackImagePath: string;
}

let cachedStaticDatasets: StaticDatasets | null = null;

function resolveDataDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.resolve(import.meta.dirname, '../../data'),
    path.resolve(import.meta.dirname, '../../../data'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'hemsedal-fallback-status.json'))) {
      return dir;
    }
  }
  return candidates[0];
}

export function loadStaticDatasets(): StaticDatasets {
  if (cachedStaticDatasets) return cachedStaticDatasets;

  const dataDir = resolveDataDir();
  const osmPatchRaw = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'hemsedal-osm-patch.json'), 'utf8'),
  );
  const fallbackGeoRaw = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'hemsedal-fallback-geometries.geojson'), 'utf8'),
  );
  const fallbackStatusRaw = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'hemsedal-fallback-status.json'), 'utf8'),
  );

  cachedStaticDatasets = {
    osmPatch: OsmPatchSchema.parse(osmPatchRaw),
    fallbackGeometries: FallbackGeometriesFeatureCollectionSchema.parse(fallbackGeoRaw),
    fallbackStatus: ResortStatusResponseSchema.parse(fallbackStatusRaw),
    fallbackImagePath: path.join(dataDir, 'fallback-piste-map.jpg'),
  };

  return cachedStaticDatasets;
}

export function buildFallbackResponse(
  datasets: StaticDatasets,
  warnings: string[] = [],
  now = new Date(),
): ResortStatusResponse {
  const base = datasets.fallbackStatus;
  return ResortStatusResponseSchema.parse({
    ...base,
    source: 'fallback' satisfies DataSource,
    fetchedAt: now.toISOString(),
    warnings: warnings.length > 0 ? warnings : base.warnings,
  });
}

export function mergeSkistarBundle(
  bundle: SkistarRawBundle,
  datasets: StaticDatasets,
  now = new Date(),
): ResortStatusResponse {
  const warnings = [...bundle.warnings];

  const liveLiftsGeo = bundle.liftsGeoJson
    ? parseGeoJsonFeatures(bundle.liftsGeoJson, 'lift')
    : new Map();
  const liveSlopesGeo = bundle.slopesGeoJson
    ? parseGeoJsonFeatures(bundle.slopesGeoJson, 'slope')
    : new Map();
  const pistMap = bundle.pistMapHtml ? parsePistMapHtml(bundle.pistMapHtml) : null;
  const weatherAndReport = bundle.weatherPageHtml
    ? parseWeatherAndReportHtml(bundle.weatherPageHtml)
    : null;

  // If neither PistMap nor any GeoJSON succeeded, fall back cleanly
  if ((!pistMap || pistMap.items.size === 0) && liveLiftsGeo.size === 0 && liveSlopesGeo.size === 0) {
    return buildFallbackResponse(
      datasets,
      warnings.length > 0 ? warnings : ['All SkiStar upstream endpoints failed; serving bundled snapshot'],
      now,
    );
  }

  const litSlopeSet = new Set(datasets.osmPatch.litSlopeIds);
  const fallbackLiftMap = new Map(datasets.fallbackStatus.lifts.map((l) => [l.id, l]));
  const fallbackSlopeMap = new Map(datasets.fallbackStatus.slopes.map((s) => [s.id, s]));

  // Canonical lift ID list: preserve fallback order + any new live lift IDs
  const liftIdSet = new Set<string>(datasets.fallbackStatus.lifts.map((l) => l.id));
  if (pistMap) {
    for (const item of pistMap.items.values()) {
      if (item.category === 'lift') liftIdSet.add(item.id);
    }
  }
  for (const id of liveLiftsGeo.keys()) liftIdSet.add(id);

  const lifts: LiftItem[] = [];
  for (const id of liftIdSet) {
    const fb = fallbackLiftMap.get(id);
    const geo = liveLiftsGeo.get(id);
    const pist = pistMap?.items.get(id);
    const osmLift = datasets.osmPatch.lifts[id];

    const geometry = geo?.geometry ?? osmLift?.geometry ?? fb?.geometry;
    const markerCoord = geo?.markerCoord ?? osmLift?.markerCoord ?? fb?.markerCoord;
    if (!geometry || !markerCoord) continue;

    const geometrySource = geo ? 'skistar' : osmLift ? 'osm-patch' : 'fallback';
    const isOpen = pist ? pist.isOpen : geo ? geo.isOpen : fb?.isOpen ?? false;
    const statusKey = pist ? pist.statusKey : geo ? geo.statusKey : fb?.statusKey ?? 'closed';
    const rawX = pist && pist.x > 0 ? pist.x : fb?.pistePin.x ?? 0;
    const rawY = pist && pist.y > 0 ? pist.y : fb?.pistePin.y ?? 0;
    const offset = getTwinLiftOffset(id);

    lifts.push({
      id,
      category: 'lift',
      code: pist?.codeOrNumber || geo?.shortName || osmLift?.code || fb?.code || id,
      name: pist?.name || geo?.name || osmLift?.name || fb?.name || id,
      liftType: geo?.liftType ?? osmLift?.liftType ?? fb?.liftType ?? 't-bar',
      liftSubType: geo?.liftSubType ?? osmLift?.liftSubType ?? fb?.liftSubType,
      isOpen: statusKey === 'open' ? true : statusKey === 'info' ? isOpen : false,
      statusKey,
      openingHours: pist?.openingHours ?? geo?.openingHours ?? (isOpen ? fb?.openingHours ?? null : null),
      queueLevel: pist?.queueLevel ?? (isOpen ? 'none' : 'none'),
      queueTextNo: pist?.queueTextNo ?? null,
      detailedAlert: pist?.detailedAlert ?? null,
      geometry,
      markerCoord,
      pistePin: {
        x: Math.min(Math.max(0, rawX), PISTE_MAP_NATURAL_WIDTH),
        y: Math.min(Math.max(0, rawY), PISTE_MAP_NATURAL_HEIGHT),
        offsetX: offset.offsetX,
        offsetY: offset.offsetY,
      },
      geometrySource,
    });
  }

  // Canonical slope ID list
  const slopeIdSet = new Set<string>(datasets.fallbackStatus.slopes.map((s) => s.id));
  if (pistMap) {
    for (const item of pistMap.items.values()) {
      if (item.category === 'slope') slopeIdSet.add(item.id);
    }
  }
  for (const id of liveSlopesGeo.keys()) slopeIdSet.add(id);

  const slopes: SlopeItem[] = [];
  for (const id of slopeIdSet) {
    const fb = fallbackSlopeMap.get(id);
    const geo = liveSlopesGeo.get(id);
    const pist = pistMap?.items.get(id);

    const geometry = geo?.geometry ?? fb?.geometry;
    const markerCoord = geo?.markerCoord ?? fb?.markerCoord;
    if (!geometry || !markerCoord) continue;

    const geometrySource = geo ? 'skistar' : 'fallback';
    const isOpen = pist ? pist.isOpen : geo ? geo.isOpen : fb?.isOpen ?? false;
    const statusKey = pist ? pist.statusKey : geo ? geo.statusKey : fb?.statusKey ?? 'closed';
    const rawX = pist && pist.x > 0 ? pist.x : fb?.pistePin.x ?? 0;
    const rawY = pist && pist.y > 0 ? pist.y : fb?.pistePin.y ?? 0;
    const numberStr = (pist?.codeOrNumber || geo?.shortName || fb?.number || '').replace(/\D+/g, '');
    if (!numberStr) continue;

    slopes.push({
      id,
      category: 'slope',
      number: numberStr,
      name: pist?.name || geo?.name || fb?.name || id,
      difficulty: geo?.difficulty ?? pist?.difficulty ?? fb?.difficulty ?? 'green',
      isOpen: statusKey === 'open' ? true : statusKey === 'info' ? isOpen : false,
      statusKey,
      isLit: litSlopeSet.has(id) || fb?.isLit === true,
      detailedAlert: pist?.detailedAlert ?? null,
      geometry,
      markerCoord,
      pistePin: {
        x: Math.min(Math.max(0, rawX), PISTE_MAP_NATURAL_WIDTH),
        y: Math.min(Math.max(0, rawY), PISTE_MAP_NATURAL_HEIGHT),
        offsetX: 0,
        offsetY: 0,
      },
      geometrySource,
    });
  }

  const fbStatus = datasets.fallbackStatus;
  const weather = weatherAndReport?.weather ?? fbStatus.weather;
  const snow = weatherAndReport?.snow ?? fbStatus.snow;
  const mergedWeather = {
    condition: weather.condition ?? fbStatus.weather.condition,
    iconUrl: weather.iconUrl ?? fbStatus.weather.iconUrl,
    peakTempC: weather.peakTempC ?? fbStatus.weather.peakTempC,
    peakWindMs: weather.peakWindMs ?? fbStatus.weather.peakWindMs,
    peakWindGustMs: weather.peakWindGustMs ?? fbStatus.weather.peakWindGustMs,
    valleyTempC: weather.valleyTempC ?? fbStatus.weather.valleyTempC,
    valleyWindMs: weather.valleyWindMs ?? fbStatus.weather.valleyWindMs,
    valleyWindGustMs: weather.valleyWindGustMs ?? fbStatus.weather.valleyWindGustMs,
  };
  const mergedSnow = {
    terrainCm: snow.terrainCm ?? fbStatus.snow.terrainCm,
    pisteCm: snow.pisteCm ?? fbStatus.snow.pisteCm,
    last24hCm: snow.last24hCm ?? fbStatus.snow.last24hCm,
    last72hCm: snow.last72hCm ?? fbStatus.snow.last72hCm,
  };

  const response: ResortStatusResponse = {
    resort: RESORT_ID,
    source: 'live',
    fetchedAt: now.toISOString(),
    skistarUpdatedText: weatherAndReport?.skistarUpdatedText ?? fbStatus.skistarUpdatedText,
    dailyMessage: weatherAndReport?.dailyMessage ?? fbStatus.dailyMessage,
    summary: {
      liftsOpen: lifts.filter((l) => l.isOpen).length,
      liftsTotal: lifts.length,
      slopesOpen: slopes.filter((s) => s.isOpen).length,
      slopesTotal: slopes.length,
    },
    weather: mergedWeather,
    snow: mergedSnow,
    pisteMap: {
      imageUrl: PISTE_MAP_API_IMAGE_URL,
      upstreamUrl: pistMap?.pisteMapUpstreamUrl ?? DEFAULT_PISTE_MAP_UPSTREAM_URL,
      naturalWidth: PISTE_MAP_NATURAL_WIDTH,
      naturalHeight: PISTE_MAP_NATURAL_HEIGHT,
    },
    lifts,
    slopes,
    warnings,
  };

  const parsed = ResortStatusResponseSchema.safeParse(response);
  if (!parsed.success) {
    return buildFallbackResponse(
      datasets,
      [...warnings, 'Merged SkiStar payload failed schema validation; serving fallback snapshot'],
      now,
    );
  }
  return parsed.data;
}
