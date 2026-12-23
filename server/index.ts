import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp({ serveStaticDist: true });

app.listen(PORT, HOST, () => {
  console.log(`Hemsedal Interactive Ski Map API listening on http://${HOST}:${PORT}`);
});
