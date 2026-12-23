import { SKISTAR_URLS } from '../../shared/constants.js';

export interface SkistarRawBundle {
  liftsGeoJson: unknown | null;
  slopesGeoJson: unknown | null;
  pistMapHtml: string | null;
  weatherPageHtml: string | null;
  warnings: string[];
}

export interface SkistarClient {
  fetchAll(): Promise<SkistarRawBundle>;
  fetchImage(url: string): Promise<{ buffer: Buffer; contentType: string }>;
}

const DEFAULT_TIMEOUT_MS = 10_000;

async function fetchWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: {
        'Accept-Language': 'no,nb;q=0.9,en;q=0.8',
        'User-Agent': 'HemsedalInteractiveSkiMap/1.0 (+https://www.skistar.com)',
        ...headers,
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function createSkistarClient(timeoutMs = DEFAULT_TIMEOUT_MS): SkistarClient {
  return {
    async fetchAll(): Promise<SkistarRawBundle> {
      const warnings: string[] = [];

      const [liftsRes, slopesRes, pistRes, weatherRes] = await Promise.allSettled([
        fetchWithTimeout(
          SKISTAR_URLS.liftsGeoJson,
          { Accept: 'application/geo+json, application/json' },
          timeoutMs,
        ),
        fetchWithTimeout(
          SKISTAR_URLS.slopesGeoJson,
          { Accept: 'application/geo+json, application/json' },
          timeoutMs,
        ),
        fetchWithTimeout(SKISTAR_URLS.pistMapHtml, { Accept: 'text/html' }, timeoutMs),
        fetchWithTimeout(SKISTAR_URLS.weatherAndSlopesPage, { Accept: 'text/html' }, timeoutMs),
      ]);

      let liftsGeoJson: unknown | null = null;
      if (liftsRes.status === 'fulfilled' && liftsRes.value.ok) {
        try {
          liftsGeoJson = await liftsRes.value.json();
        } catch {
          warnings.push('Failed to parse SkiStar lifts GeoJSON response');
        }
      } else {
        warnings.push('SkiStar lifts GeoJSON endpoint unavailable');
      }

      let slopesGeoJson: unknown | null = null;
      if (slopesRes.status === 'fulfilled' && slopesRes.value.ok) {
        try {
          slopesGeoJson = await slopesRes.value.json();
        } catch {
          warnings.push('Failed to parse SkiStar slopes GeoJSON response');
        }
      } else {
        warnings.push('SkiStar slopes GeoJSON endpoint unavailable');
      }

      let pistMapHtml: string | null = null;
      if (pistRes.status === 'fulfilled' && pistRes.value.ok) {
        pistMapHtml = await pistRes.value.text();
      } else {
        warnings.push('SkiStar PistMap endpoint unavailable');
      }

      let weatherPageHtml: string | null = null;
      if (weatherRes.status === 'fulfilled' && weatherRes.value.ok) {
        weatherPageHtml = await weatherRes.value.text();
      } else {
        warnings.push('SkiStar weather and snow page unavailable');
      }

      return {
        liftsGeoJson,
        slopesGeoJson,
        pistMapHtml,
        weatherPageHtml,
        warnings,
      };
    },

    async fetchImage(url: string): Promise<{ buffer: Buffer; contentType: string }> {
      const res = await fetchWithTimeout(url, { Accept: 'image/jpeg,image/*' }, timeoutMs);
      if (!res.ok) {
        throw new Error(`Image fetch failed with HTTP ${res.status}`);
      }
      const arrayBuf = await res.arrayBuffer();
      const contentType = res.headers.get('content-type') || 'image/jpeg';
      return {
        buffer: Buffer.from(arrayBuf),
        contentType,
      };
    },
  };
}
