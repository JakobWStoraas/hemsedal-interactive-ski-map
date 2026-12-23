import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import { createHemsedalRouter } from './routes/hemsedal.js';
import { createResortCacheService, type ResortCacheOptions } from './services/cache.js';
import { createSkistarClient } from './services/skistarClient.js';

export interface CreateAppOptions {
  cacheOptions?: Partial<ResortCacheOptions>;
  serveStaticDist?: boolean;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const client = options.cacheOptions?.client ?? createSkistarClient();
  const cacheService = createResortCacheService({
    ...options.cacheOptions,
    client,
  });

  app.use('/api', createHemsedalRouter(cacheService));

  if (options.serveStaticDist !== false) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}
