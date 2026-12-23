import fs from 'node:fs';
import path from 'node:path';
import { createSkistarClient } from '../server/services/skistarClient.js';
import {
  buildFallbackResponse,
  loadStaticDatasets,
  mergeSkistarBundle,
} from '../server/services/merger.js';

async function main() {
  const basePath = (process.env.VITE_BASE_PATH || '/').replace(/\/+$/, '');
  const outDir = path.resolve(process.cwd(), 'public/api/hemsedal');
  fs.mkdirSync(outDir, { recursive: true });

  const datasets = loadStaticDatasets();
  const client = createSkistarClient(12_000);

  let status;
  try {
    const bundle = await client.fetchAll();
    status = mergeSkistarBundle(bundle, datasets, new Date());
  } catch (err) {
    console.warn('Live SkiStar fetch failed, using bundled fallback:', err);
    status = buildFallbackResponse(datasets, ['Live fetch failed during build; using snapshot']);
  }

  // Point pisteMap.imageUrl to the static asset under the configured base path
  const staticImageUrl = `${basePath}/api/hemsedal/piste-map-image.jpg`;
  const staticPayload = {
    ...status,
    pisteMap: {
      ...status.pisteMap,
      imageUrl: staticImageUrl,
    },
  };

  fs.writeFileSync(
    path.join(outDir, 'status.json'),
    JSON.stringify(staticPayload, null, 2),
    'utf8',
  );

  // Fetch latest piste map JPEG or fall back to bundled copy
  const imageOutPath = path.join(outDir, 'piste-map-image.jpg');
  try {
    const { buffer } = await client.fetchImage(status.pisteMap.upstreamUrl);
    fs.writeFileSync(imageOutPath, buffer);
    console.log(`Downloaded live piste map image (${buffer.length} bytes)`);
  } catch {
    fs.copyFileSync(datasets.fallbackImagePath, imageOutPath);
    console.log('Copied bundled fallback piste map image');
  }

  console.log(
    `Wrote static Hemsedal status (${staticPayload.source}): ${staticPayload.summary.liftsOpen}/${staticPayload.summary.liftsTotal} lifts open, ${staticPayload.summary.slopesOpen}/${staticPayload.summary.slopesTotal} slopes open`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
