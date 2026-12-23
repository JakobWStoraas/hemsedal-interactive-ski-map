import { Router } from 'express';
import type { HealthResponse } from '../../shared/types.js';
import type { ResortCacheService } from '../services/cache.js';

export function createHemsedalRouter(cacheService: ResortCacheService): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      cacheAgeMs: cacheService.getCacheAgeMs(),
    };
    res.json(payload);
  });

  router.get('/hemsedal/status', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const data = await cacheService.getStatus(forceRefresh);
    res.setHeader('Cache-Control', 'no-store');
    res.json(data);
  });

  router.get('/hemsedal/piste-map-image', async (_req, res) => {
    try {
      const { buffer, contentType } = await cacheService.getPisteMapImage();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buffer);
    } catch {
      res.status(502).json({ error: 'Unable to load piste map image' });
    }
  });

  return router;
}
