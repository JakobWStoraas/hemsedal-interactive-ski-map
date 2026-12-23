import { load } from 'cheerio';
import {
  DEFAULT_PISTE_MAP_UPSTREAM_URL,
  SKISTAR_BASE_URL,
} from '../../shared/constants.js';
import type {
  DetailedAlert,
  GeoLineGeometry,
  GeoPosition,
  LiftType,
  QueueLevel,
  ResortSnow,
  ResortWeather,
  SlopeDifficulty,
  StatusKey,
} from '../../shared/types.js';

export interface ParsedPistMapItem {
  id: string;
  category: 'lift' | 'slope';
  codeOrNumber: string;
  name: string;
  isOpen: boolean;
  statusKey: StatusKey;
  openingHours: string | null;
  queueLevel: QueueLevel;
  queueTextNo: string | null;
  difficulty?: SlopeDifficulty;
  detailedAlert: DetailedAlert | null;
  x: number;
  y: number;
}

export interface ParsedPistMap {
  items: Map<string, ParsedPistMapItem>;
  pisteMapUpstreamUrl: string;
}

export interface ParsedWeatherAndReport {
  weather: ResortWeather;
  snow: ResortSnow;
  dailyMessage: string | null;
  skistarUpdatedText: string | null;
}

export interface ParsedGeoFeature {
  id: string;
  name: string;
  shortName: string;
  isOpen: boolean;
  statusKey: StatusKey;
  liftType?: LiftType;
  liftSubType?: string;
  difficulty?: SlopeDifficulty;
  openingHours: string | null;
  geometry: GeoLineGeometry;
  markerCoord: GeoPosition;
}

function normalizeWhitespace(input: string): string {
  return input.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseNumber(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/\u2212|−/g, '-').replace(',', '.');
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

function normalizeUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${SKISTAR_BASE_URL}${trimmed}`;
  return null;
}

export function mapLiftType(rawType?: string, subType?: string): LiftType {
  const combined = `${rawType ?? ''} ${subType ?? ''}`.toLowerCase();
  if (combined.includes('chair') || combined.includes('stol') || combined.includes('express')) {
    return 'chairlift';
  }
  if (combined.includes('conveyor') || combined.includes('carpet') || combined.includes('bånd') || combined.includes('band')) {
    return 'conveyor';
  }
  if (combined.includes('button') || combined.includes('tallerken') || combined.includes('platter')) {
    return 'button';
  }
  return 't-bar';
}

export function mapSlopeDifficulty(raw?: string): SlopeDifficulty {
  const norm = (raw ?? '').toLowerCase().trim();
  if (norm.includes('green') && norm.includes('park')) return 'green-park';
  if (norm.includes('blue') && norm.includes('park')) return 'blue-park';
  if (norm.includes('black') || norm.includes('svart')) return 'black';
  if (norm.includes('red') || norm.includes('rød') || norm.includes('rod')) return 'red';
  if (norm.includes('blue') || norm.includes('blå') || norm.includes('bla')) return 'blue';
  return 'green';
}

export function mapStatusKey(rawStatus?: string, isOpen?: boolean): StatusKey {
  const norm = (rawStatus ?? '').toLowerCase().trim();
  if (norm === 'open' || norm.includes('åpen') || norm.includes('apen')) return 'open';
  if (norm === 'closed-for-the-season' || norm.includes('sesong')) return 'closed-for-the-season';
  if (norm === 'info') return 'info';
  if (isOpen === true) return 'open';
  return 'closed';
}

function formatOpeningHoursFromGeoJson(openingHours: unknown): string | null {
  if (!Array.isArray(openingHours) || openingHours.length === 0) return null;
  const first = openingHours[0] as { opens?: string; closes?: string } | undefined;
  if (!first?.opens || !first?.closes) return null;
  const openMatch = first.opens.match(/T(\d{2}:\d{2})/);
  const closeMatch = first.closes.match(/T(\d{2}:\d{2})/);
  if (!openMatch || !closeMatch) return null;
  const start = openMatch[1].replace(/^0/, '');
  const end = closeMatch[1].replace(/^0/, '');
  return `${start} – ${end}`;
}

function isValidGeoPosition(coord: unknown): coord is GeoPosition {
  return (
    Array.isArray(coord) &&
    coord.length >= 2 &&
    typeof coord[0] === 'number' &&
    typeof coord[1] === 'number' &&
    Number.isFinite(coord[0]) &&
    Number.isFinite(coord[1])
  );
}

function extractLineGeometry(rawGeom: unknown): GeoLineGeometry | null {
  if (!rawGeom || typeof rawGeom !== 'object') return null;
  const g = rawGeom as { type?: string; coordinates?: unknown };
  if (g.type === 'LineString' && Array.isArray(g.coordinates)) {
    const coords = g.coordinates
      .filter(isValidGeoPosition)
      .map((c): GeoPosition => [c[0], c[1]]);
    if (coords.length >= 2) {
      return { type: 'LineString', coordinates: coords };
    }
  }
  if (g.type === 'MultiLineString' && Array.isArray(g.coordinates)) {
    const lines = g.coordinates
      .filter(Array.isArray)
      .map((line) => line.filter(isValidGeoPosition).map((c): GeoPosition => [c[0], c[1]]))
      .filter((line) => line.length >= 2);
    if (lines.length >= 1) {
      return { type: 'MultiLineString', coordinates: lines };
    }
  }
  return null;
}

export function parseGeoJsonFeatures(
  raw: unknown,
  category: 'lift' | 'slope',
): Map<string, ParsedGeoFeature> {
  const result = new Map<string, ParsedGeoFeature>();
  if (!raw || typeof raw !== 'object') return result;
  const features = (raw as { features?: unknown }).features;
  if (!Array.isArray(features)) return result;

  for (const feat of features) {
    if (!feat || typeof feat !== 'object') continue;
    const props = (feat as { properties?: Record<string, unknown> }).properties;
    const geometry = extractLineGeometry((feat as { geometry?: unknown }).geometry);
    if (!props || !geometry) continue;

    const id = typeof props.id === 'string' ? props.id.trim() : '';
    if (!id || (category === 'lift' && !/^l-\d+$/.test(id)) || (category === 'slope' && !/^s-\d+$/.test(id))) {
      continue;
    }

    const name = typeof props.name === 'string' ? normalizeWhitespace(props.name) : id;
    const shortName =
      typeof props.shortName === 'string' && props.shortName.trim().length > 0
        ? props.shortName.trim()
        : '';

    const rawMarker = props.marker_coordinates ?? props.icon_coordinate;
    let markerCoord: GeoPosition;
    if (isValidGeoPosition(rawMarker)) {
      markerCoord = [rawMarker[0], rawMarker[1]];
    } else if (geometry.type === 'LineString') {
      markerCoord = geometry.coordinates[0];
    } else {
      markerCoord = geometry.coordinates[0][0];
    }

    const isOpen = props.isOpen === true;
    const statusKey = mapStatusKey(
      typeof props.statusKey === 'string' ? props.statusKey : undefined,
      isOpen,
    );

    const parsed: ParsedGeoFeature = {
      id,
      name,
      shortName,
      isOpen: statusKey === 'open' ? true : statusKey === 'info' ? isOpen : false,
      statusKey,
      openingHours: formatOpeningHoursFromGeoJson(props.openingHours),
      geometry,
      markerCoord,
    };

    if (category === 'lift') {
      const subType =
        typeof props.marker_sub_type === 'string' && props.marker_sub_type.trim()
          ? props.marker_sub_type.trim()
          : undefined;
      parsed.liftType = mapLiftType(
        typeof props.type === 'string' ? props.type : undefined,
        subType,
      );
      parsed.liftSubType = subType;
    } else {
      parsed.difficulty = mapSlopeDifficulty(
        typeof props.marker_sub_type === 'string'
          ? props.marker_sub_type
          : typeof props.typeCssClass === 'string'
            ? props.typeCssClass
            : typeof props.type === 'string'
              ? props.type
              : undefined,
      );
    }

    result.set(id, parsed);
  }

  return result;
}

export function parsePistMapHtml(html: string): ParsedPistMap {
  const $ = load(html);
  const items = new Map<string, ParsedPistMapItem>();

  const imgEl = $('.c-lpv-interactive-map__image, img[data-src*="pistemaps"]').first();
  const rawImgUrl = imgEl.attr('data-src') || imgEl.attr('src');
  const pisteMapUpstreamUrl = normalizeUrl(rawImgUrl) ?? DEFAULT_PISTE_MAP_UPSTREAM_URL;

  // 1. Collect (x, y) pixel coordinates from image pins
  const coordsById = new Map<string, { x: number; y: number; name?: string; code?: string }>();
  $('.c-lpv-interactive-map__image-item-holder[data-item-id]').each((_, el) => {
    const $el = $(el);
    const id = ($el.attr('data-item-id') || '').trim();
    const x = Number($el.attr('data-coords-x'));
    const y = Number($el.attr('data-coords-y'));
    if (!id || !Number.isFinite(x) || !Number.isFinite(y)) return;
    coordsById.set(id, {
      x,
      y,
      name: normalizeWhitespace($el.attr('data-item-name') || ''),
      code: normalizeWhitespace($el.find('.c-lpv-interactive-map__image-item-text').text()),
    });
  });

  // 2. Collect live status, hours, queue, difficulty & alerts from list items
  $('.c-lpv-list__item').each((_, el) => {
    const $item = $(el);
    const trigger = $item.find('[data-item-id]').first();
    const id = (trigger.attr('data-item-id') || $item.attr('data-item-id') || '').trim();
    if (!id || !/^[ls]-\d+$/.test(id)) return;

    const category: 'lift' | 'slope' = id.startsWith('l-') ? 'lift' : 'slope';
    const pin = coordsById.get(id);
    const codeOrNumber =
      normalizeWhitespace($item.find('.c-lpv-list__item-icon-text').first().text()) ||
      pin?.code ||
      '';
    const name =
      normalizeWhitespace($item.find('.c-lpv-list__item-name').first().text()) ||
      pin?.name ||
      id;

    const $status = $item.find('.c-lpv-list__item-status').first();
    const statusCls = $status.attr('class') || '';
    const statusSpans = $status
      .find('span')
      .map((__, s) => normalizeWhitespace($(s).text()))
      .get()
      .filter(Boolean);
    const fullStatusText = normalizeWhitespace($status.text());

    let isOpen = statusCls.includes('--is-open');
    let statusKey: StatusKey = 'closed';
    if (isOpen) {
      statusKey = 'open';
    } else if (
      statusCls.includes('season') ||
      fullStatusText.toLowerCase().includes('sesong')
    ) {
      statusKey = 'closed-for-the-season';
      isOpen = false;
    } else if (statusCls.includes('--is-info')) {
      statusKey = 'info';
    } else {
      statusKey = 'closed';
      isOpen = false;
    }

    let openingHours: string | null = null;
    const hoursMatch =
      statusSpans.find((s) => /\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}/.test(s)) ||
      fullStatusText.match(/\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}/)?.[0] ||
      null;
    if (hoursMatch) {
      openingHours = hoursMatch.replace(/\s*-\s*/, ' – ');
    }

    // Queue level
    let queueLevel: QueueLevel = 'none';
    let queueTextNo: string | null = null;
    const $queue = $item.find('.c-lpv-list__item-queue-status').first();
    if ($queue.length > 0) {
      const qCls = $queue.attr('class') || '';
      const qText = normalizeWhitespace($queue.text());
      if (qText) queueTextNo = qText;
      if (qCls.includes('--green')) queueLevel = 'green';
      else if (qCls.includes('--orange') || qCls.includes('--yellow')) queueLevel = 'orange';
      else if (qCls.includes('--red')) queueLevel = 'red';
    }

    // Slope difficulty from icon class
    let difficulty: SlopeDifficulty | undefined;
    if (category === 'slope') {
      const iconCls = $item.find('.c-lpv__slope-icon').attr('class') || '';
      const diffMatch = iconCls.match(/c-lpv__slope-icon--([a-z-]+)/);
      if (diffMatch) {
        difficulty = mapSlopeDifficulty(diffMatch[1]);
      }
    }

    // Optional detailed alert
    let detailedAlert: DetailedAlert | null = null;
    const alertText = normalizeWhitespace(
      $item.find('.c-lpv-list__item-alert, .c-lpv-list__item-message').first().text(),
    );
    if (alertText) {
      detailedAlert = { text: alertText };
    }

    items.set(id, {
      id,
      category,
      codeOrNumber,
      name,
      isOpen,
      statusKey,
      openingHours,
      queueLevel,
      queueTextNo,
      difficulty,
      detailedAlert,
      x: pin?.x ?? 0,
      y: pin?.y ?? 0,
    });
  });

  return { items, pisteMapUpstreamUrl };
}

export function parseWeatherAndReportHtml(html: string): ParsedWeatherAndReport {
  const $ = load(html);

  // Weather
  const $weather = $('.c-lpv-currentweather').first();
  const condition =
    normalizeWhitespace($weather.find('.c-lpv-info-weather__text').first().text()) || null;
  const iconUrl = normalizeUrl($weather.find('.c-lpv-info-weather__image').first().attr('src'));

  let peakTempC: number | null = null;
  let peakWindMs: number | null = null;
  let peakWindGustMs: number | null = null;
  let valleyTempC: number | null = null;
  let valleyWindMs: number | null = null;
  let valleyWindGustMs: number | null = null;

  $weather.find('.c-lpv-currentweather__info-box').each((_, box) => {
    const $box = $(box);
    const heading = normalizeWhitespace($box.find('.c-lpv-info-box__heading').text()).toLowerCase();
    const boxText = normalizeWhitespace($box.text());

    const tempMatch = boxText.match(/([−-]?\d+(?:[.,]\d+)?)\s*°\s*C/i);
    const gustMatch = boxText.match(/Vindkast\s+(\d+(?:[.,]\d+)?)\s*m\/s/i);
    const windWithoutGust = boxText.replace(/Vindkast\s+\d+(?:[.,]\d+)?\s*m\/s/i, '');
    const windMatch = windWithoutGust.match(/(\d+(?:[.,]\d+)?)\s*m\/s/i);

    const temp = parseNumber(tempMatch?.[1]);
    const wind = parseNumber(windMatch?.[1]);
    const gust = parseNumber(gustMatch?.[1]);

    if (heading.includes('topp') || heading.includes('peak')) {
      peakTempC = temp;
      peakWindMs = wind;
      peakWindGustMs = gust;
    } else if (heading.includes('dal') || heading.includes('valley')) {
      valleyTempC = temp;
      valleyWindMs = wind;
      valleyWindGustMs = gust;
    }
  });

  // Snow depth
  const $snow = $('.c-lpv-snow').first();
  let terrainCm: number | null = null;
  let pisteCm: number | null = null;
  let last24hCm: number | null = null;
  let last72hCm: number | null = null;

  $snow.find('.c-lpv-info-list__item--snow, .c-lpv-snow__info-box li, .c-lpv-info-list__item').each((_, li) => {
    const text = normalizeWhitespace($(li).text());
    const lower = text.toLowerCase();
    const valMatch = text.match(/(\d+(?:[.,]\d+)?)\s*cm/i);
    const val = parseNumber(valMatch?.[1]);
    if (val === null) return;

    if (lower.includes('terreng')) terrainCm = val;
    else if (lower.includes('løype') || lower.includes('loype') || lower.includes('pist')) pisteCm = val;
    else if (lower.includes('24t') || lower.includes('24 h')) last24hCm = val;
    else if (lower.includes('72t') || lower.includes('72 h')) last72hCm = val;
  });

  // Fallback regex over whole snow block text if list items were structured differently
  const snowText = normalizeWhitespace($snow.text());
  if (terrainCm === null) terrainCm = parseNumber(snowText.match(/Terreng\s+(\d+)\s*cm/i)?.[1]);
  if (pisteCm === null) pisteCm = parseNumber(snowText.match(/Løype\s+(\d+)\s*cm/i)?.[1]);
  if (last24hCm === null) last24hCm = parseNumber(snowText.match(/24t\s+(\d+)\s*cm/i)?.[1]);
  if (last72hCm === null) last72hCm = parseNumber(snowText.match(/72t\s+(\d+)\s*cm/i)?.[1]);

  // Daily message & updated timestamp
  const $overview = $('.c-lpv-overview__main').first();
  const skistarUpdatedText =
    normalizeWhitespace($overview.find('.c-lpv-overview__updated').first().text()) || null;

  // Clone overview and strip buttons, headings, updated timestamp, and toggle labels to isolate daily message
  const $msgClone = $overview.clone();
  $msgClone.find('a, button, label, input, .c-lpv-overview__updated, .c-lpv-overview__cta').remove();
  const rawMessage = normalizeWhitespace($msgClone.text());
  const dailyMessage = rawMessage.length > 0 ? rawMessage : null;

  return {
    weather: {
      condition,
      iconUrl,
      peakTempC,
      peakWindMs,
      peakWindGustMs,
      valleyTempC,
      valleyWindMs,
      valleyWindGustMs,
    },
    snow: {
      terrainCm,
      pisteCm,
      last24hCm,
      last72hCm,
    },
    dailyMessage,
    skistarUpdatedText,
  };
}
