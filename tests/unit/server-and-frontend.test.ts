import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../server/app.js';
import { loadStaticDatasets, mergeSkistarBundle } from '../../server/services/merger.js';
import { parsePistMapHtml, parseWeatherAndReportHtml } from '../../server/services/parsers.js';
import { ResortStatusResponseSchema } from '../../shared/types.js';
import { filterResortItems, INITIAL_FILTER_STATE } from '../../src/state/filters.js';

describe('Backend parsers, merger, cache & API routes', () => {
  it('parses PistMap HTML and Weather/Snow HTML accurately', () => {
    const samplePistHtml = `
      <div class="c-lpv-interactive-map">
        <img class="c-lpv-interactive-map__image" data-src="/globalassets/myskistarapp/pistemaps/hemsedal/2627/2627_hemsedal-2387x1440.jpg" />
        <div class="c-lpv-interactive-map__image-item-holder" data-item-id="l-178" data-item-name="Hollvin Express" data-coords-x="1458" data-coords-y="1115">
          <div class="c-lpv-interactive-map__image-item-text">E</div>
        </div>
        <div class="c-lpv-list__item">
          <button data-item-id="l-178"></button>
          <div class="c-lpv-list__item-icon-text">E</div>
          <div class="c-lpv-list__item-name">Hollvin Express</div>
          <div class="c-lpv-list__item-status c-lpv-list__item-status--is-open">
            <span>Åpen</span><span>9:00 – 15:30</span>
          </div>
          <div class="c-lpv-list__item-queue-status c-lpv-list__item-queue-status--green">Ingen kø</div>
        </div>
      </div>
    `;
    const parsed = parsePistMapHtml(samplePistHtml);
    const lift = parsed.items.get('l-178');
    expect(lift).toBeDefined();
    expect(lift?.isOpen).toBe(true);
    expect(lift?.openingHours).toBe('9:00 – 15:30');
    expect(lift?.queueLevel).toBe('green');
    expect(lift?.x).toBe(1458);
    expect(lift?.y).toBe(1115);

    const sampleWeatherHtml = `
      <div class="c-lpv-overview__main">
        God dag i bakken!
        <span class="c-lpv-overview__updated">Oppdatert: I dag 09:00</span>
      </div>
      <div class="c-lpv-currentweather">
        <h5 class="c-lpv-info-weather__text">Lett snø</h5>
        <div class="c-lpv-currentweather__info-box">
          <h5 class="c-lpv-info-box__heading">Topp</h5>
          <span>−6 °C 2 m/s Vindkast 4 m/s</span>
        </div>
        <div class="c-lpv-currentweather__info-box">
          <h5 class="c-lpv-info-box__heading">Dal</h5>
          <span>-1 °C 3 m/s Vindkast 5 m/s</span>
        </div>
      </div>
      <div class="c-lpv-snow">
        <li class="c-lpv-info-list__item--snow">Terreng 25 cm</li>
        <li class="c-lpv-info-list__item--snow">Løype 80 cm</li>
        <li class="c-lpv-info-list__item--snow">Snøfall siste 24t 7 cm</li>
        <li class="c-lpv-info-list__item--snow">Snøfall siste 72t 12 cm</li>
      </div>
    `;
    const report = parseWeatherAndReportHtml(sampleWeatherHtml);
    expect(report.weather.peakTempC).toBe(-6);
    expect(report.weather.valleyTempC).toBe(-1);
    expect(report.snow.pisteCm).toBe(80);
    expect(report.snow.last24hCm).toBe(7);
    expect(report.skistarUpdatedText).toBe('Oppdatert: I dag 09:00');
  });

  it('serves fallback snapshot cleanly when upstream fails and caches responses', async () => {
    let calls = 0;
    const failingClient = {
      async fetchAll() {
        calls += 1;
        return {
          liftsGeoJson: null,
          slopesGeoJson: null,
          pistMapHtml: null,
          weatherPageHtml: null,
          warnings: ['Simulated upstream outage'],
        };
      },
      async fetchImage() {
        throw new Error('Upstream image offline');
      },
    };

    const app = createApp({
      serveStaticDist: false,
      cacheOptions: { client: failingClient },
    });

    const health = await request(app).get('/api/health').expect(200);
    expect(health.body.status).toBe('ok');

    const res1 = await request(app).get('/api/hemsedal/status').expect(200);
    const parsed = ResortStatusResponseSchema.parse(res1.body);
    expect(parsed.source).toBe('fallback');
    expect(parsed.lifts).toHaveLength(22);
    expect(parsed.slopes).toHaveLength(47);
    expect(calls).toBe(1);

    // Second request hits cache
    await request(app).get('/api/hemsedal/status').expect(200);
    expect(calls).toBe(1);

    // Piste map image falls back to local JPEG
    const imgRes = await request(app).get('/api/hemsedal/piste-map-image').expect(200);
    expect(imgRes.headers['content-type']).toContain('image/jpeg');
    expect(imgRes.body.length).toBeGreaterThan(10_000);
  });

  it('merges OSM patches and twin-lift offsets correctly', () => {
    const datasets = loadStaticDatasets();
    const merged = mergeSkistarBundle(
      {
        liftsGeoJson: null,
        slopesGeoJson: null,
        pistMapHtml: null,
        weatherPageHtml: null,
        warnings: [],
      },
      datasets,
    );
    expect(merged.lifts.find((l) => l.id === 'l-512')?.geometrySource).toBe('osm-patch');
    expect(merged.lifts.find((l) => l.id === 'l-175')?.pistePin.offsetX).toBe(-14);
    expect(merged.lifts.find((l) => l.id === 'l-174')?.pistePin.offsetX).toBe(14);
  });
});

describe('Frontend multi-facet filter logic', () => {
  const { fallbackStatus } = loadStaticDatasets();

  it('filters by status, category, difficulty, night skiing, and search query', () => {
    const all = filterResortItems(fallbackStatus.lifts, fallbackStatus.slopes, INITIAL_FILTER_STATE);
    expect(all.lifts).toHaveLength(22);
    expect(all.slopes).toHaveLength(47);

    const openOnly = filterResortItems(fallbackStatus.lifts, fallbackStatus.slopes, {
      ...INITIAL_FILTER_STATE,
      status: 'open',
    });
    expect(openOnly.closedItems).toHaveLength(0);
    expect(openOnly.openItems.length).toBe(
      fallbackStatus.summary.liftsOpen + fallbackStatus.summary.slopesOpen,
    );

    const litOnly = filterResortItems(fallbackStatus.lifts, fallbackStatus.slopes, {
      ...INITIAL_FILTER_STATE,
      nightSkiingOnly: true,
    });
    expect(litOnly.lifts).toHaveLength(0);
    expect(litOnly.slopes.every((s) => s.isLit)).toBe(true);
    expect(litOnly.slopes.length).toBe(13);

    const searchHollvin = filterResortItems(fallbackStatus.lifts, fallbackStatus.slopes, {
      ...INITIAL_FILTER_STATE,
      search: 'Hollvin',
    });
    expect(searchHollvin.lifts.some((l) => l.id === 'l-178')).toBe(true);
  });
});
