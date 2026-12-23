import fs from 'node:fs';
import { CACHE_TTL_MS, REFRESH_COOLDOWN_MS } from '../../shared/constants.js';
import type { ResortStatusResponse } from '../../shared/types.js';
import {
  buildFallbackResponse,
  loadStaticDatasets,
  mergeSkistarBundle,
  type StaticDatasets,
} from './merger.js';
import type { SkistarClient } from './skistarClient.js';

export interface ResortCacheOptions {
  client: SkistarClient;
  datasets?: StaticDatasets;
  ttlMs?: number;
  refreshCooldownMs?: number;
  forceFallback?: boolean;
  now?: () => number;
}

export interface ResortCacheService {
  getStatus(forceRefresh?: boolean): Promise<ResortStatusResponse>;
  getCacheAgeMs(): number | null;
  getPisteMapImage(): Promise<{ buffer: Buffer; contentType: string }>;
}

export function createResortCacheService(options: ResortCacheOptions): ResortCacheService {
  const datasets = options.datasets ?? loadStaticDatasets();
  const ttlMs = options.ttlMs ?? CACHE_TTL_MS;
  const refreshCooldownMs = options.refreshCooldownMs ?? REFRESH_COOLDOWN_MS;
  const nowFn = options.now ?? (() => Date.now());

  let cachedStatus: ResortStatusResponse | null = null;
  let cachedAtMs: number | null = null;
  let lastFetchAttemptMs: number | null = null;
  let inflightPromise: Promise<ResortStatusResponse> | null = null;

  let cachedImage: { buffer: Buffer; contentType: string; fetchedAtMs: number; url: string } | null =
    null;

  const isForceFallback = () =>
    options.forceFallback === true || process.env.HEMSEDAL_FORCE_FALLBACK === '1';

  async function fetchFreshStatus(): Promise<ResortStatusResponse> {
    const nowMs = nowFn();
    lastFetchAttemptMs = nowMs;

    if (isForceFallback()) {
      const fb = buildFallbackResponse(
        datasets,
        ['Offline fallback mode enabled (HEMSEDAL_FORCE_FALLBACK=1)'],
        new Date(nowMs),
      );
      cachedStatus = fb;
      cachedAtMs = nowMs;
      return fb;
    }

    try {
      const bundle = await options.client.fetchAll();
      const merged = mergeSkistarBundle(bundle, datasets, new Date(nowMs));
      cachedStatus = merged;
      cachedAtMs = nowMs;
      return merged;
    } catch {
      const fb = buildFallbackResponse(
        datasets,
        ['Unexpected upstream error; serving bundled fallback snapshot'],
        new Date(nowMs),
      );
      cachedStatus = fb;
      cachedAtMs = nowMs;
      return fb;
    }
  }

  return {
    async getStatus(forceRefresh = false): Promise<ResortStatusResponse> {
      const nowMs = nowFn();

      if (cachedStatus && cachedAtMs !== null) {
        const ageMs = nowMs - cachedAtMs;
        const withinTtl = ageMs < ttlMs;
        const withinCooldown =
          lastFetchAttemptMs !== null && nowMs - lastFetchAttemptMs < refreshCooldownMs;

        if (!forceRefresh && withinTtl) {
          return {
            ...cachedStatus,
            source: cachedStatus.source === 'fallback' ? 'fallback' : 'cache',
          };
        }

        if (forceRefresh && withinCooldown && !isForceFallback()) {
          return {
            ...cachedStatus,
            source: cachedStatus.source === 'fallback' ? 'fallback' : 'cache',
          };
        }
      }

      if (!inflightPromise) {
        inflightPromise = fetchFreshStatus().finally(() => {
          inflightPromise = null;
        });
      }

      return inflightPromise;
    },

    getCacheAgeMs(): number | null {
      if (cachedAtMs === null) return null;
      return Math.max(0, nowFn() - cachedAtMs);
    },

    async getPisteMapImage(): Promise<{ buffer: Buffer; contentType: string }> {
      const nowMs = nowFn();
      const targetUrl =
        cachedStatus?.pisteMap.upstreamUrl ?? datasets.fallbackStatus.pisteMap.upstreamUrl;

      if (
        cachedImage &&
        cachedImage.url === targetUrl &&
        nowMs - cachedImage.fetchedAtMs < 3_600_000
      ) {
        return { buffer: cachedImage.buffer, contentType: cachedImage.contentType };
      }

      if (!isForceFallback()) {
        try {
          const img = await options.client.fetchImage(targetUrl);
          cachedImage = {
            buffer: img.buffer,
            contentType: img.contentType,
            fetchedAtMs: nowMs,
            url: targetUrl,
          };
          return img;
        } catch {
          // Fall through to bundled JPEG
        }
      }

      const fallbackBuffer = fs.readFileSync(datasets.fallbackImagePath);
      return { buffer: fallbackBuffer, contentType: 'image/jpeg' };
    },
  };
}
