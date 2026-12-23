import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudSnow,
  Globe,
  Map as MapIcon,
  Mountain,
  RefreshCw,
  Snowflake,
  Wind,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.js';
import { useResort } from '../state/ResortContext.js';

function formatTemp(val: number | null): string {
  if (val === null) return '—';
  return `${val > 0 ? '+' : ''}${val}°C`;
}

export function HeaderBar() {
  const { t, locale, toggleLocale } = useI18n();
  const { data, refreshing, refresh, mapMode, setMapMode } = useResort();
  const [showDailyNote, setShowDailyNote] = useState(false);

  const freshnessLabel =
    data?.source === 'live'
      ? t.liveBadge
      : data?.source === 'cache'
        ? t.cachedBadge
        : t.fallbackBadge;

  const freshnessStyle =
    data?.source === 'live'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
      : data?.source === 'cache'
        ? 'bg-sky-500/15 text-sky-200 border-sky-400/30'
        : 'bg-amber-500/20 text-amber-200 border-amber-400/40';

  return (
    <header
      data-testid="header-bar"
      className="z-30 shrink-0 border-b border-slate-800/80 bg-slate-950 text-white shadow-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 lg:px-4">
        {/* Brand + Live Open Counters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 shadow-inner">
              <Mountain className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="leading-tight">
              <h1 className="text-sm font-bold tracking-tight text-white sm:text-base">
                {t.appTitle}
              </h1>
              <p className="text-[11px] text-slate-400">
                {data?.skistarUpdatedText ?? t.appSubtitle}
              </p>
            </div>
          </div>

          {data && (
            <div className="flex items-center gap-2">
              <div
                data-testid="lifts-open-counter"
                className="flex items-center gap-1.5 rounded-lg border border-orange-400/30 bg-orange-500/15 px-2.5 py-1 text-xs font-semibold text-orange-200"
              >
                <span className="h-2 w-2 rounded-full bg-[#f2994a]" />
                <span>
                  {data.summary.liftsOpen}/{data.summary.liftsTotal}
                </span>
                <span className="hidden text-orange-100/80 sm:inline">{t.liftsOpen}</span>
              </div>

              <div
                data-testid="slopes-open-counter"
                className="flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200"
              >
                <span className="h-2 w-2 rounded-full bg-[#28a745]" />
                <span>
                  {data.summary.slopesOpen}/{data.summary.slopesTotal}
                </span>
                <span className="hidden text-emerald-100/80 sm:inline">{t.slopesOpen}</span>
              </div>
            </div>
          )}
        </div>

        {/* Weather & Snow Compact Telemetry */}
        {data && (
          <div className="hidden flex-wrap items-center gap-2 xl:flex">
            <div
              data-testid="weather-summary"
              className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-xs text-slate-200"
            >
              <CloudSnow className="h-3.5 w-3.5 text-sky-400" />
              {data.weather.condition && (
                <span className="font-medium text-white">{data.weather.condition}</span>
              )}
              <span className="text-slate-400">·</span>
              <span>
                <span className="text-slate-400">{t.peak}</span>{' '}
                <strong className="text-white">{formatTemp(data.weather.peakTempC)}</strong>
                {data.weather.peakWindMs !== null && (
                  <span className="ml-1 inline-flex items-center gap-0.5 text-slate-300">
                    <Wind className="h-3 w-3 text-slate-400" />
                    {data.weather.peakWindMs} m/s
                  </span>
                )}
              </span>
              <span className="text-slate-600">|</span>
              <span>
                <span className="text-slate-400">{t.valley}</span>{' '}
                <strong className="text-white">{formatTemp(data.weather.valleyTempC)}</strong>
                {data.weather.valleyWindMs !== null && (
                  <span className="ml-1 text-slate-300">{data.weather.valleyWindMs} m/s</span>
                )}
              </span>
            </div>

            <div
              data-testid="snow-summary"
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-xs text-slate-200"
            >
              <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
              <span>
                <span className="text-slate-400">{t.snowPiste}</span>{' '}
                <strong className="text-white">
                  {data.snow.pisteCm !== null ? `${data.snow.pisteCm} cm` : '—'}
                </strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                <span className="text-slate-400">{t.snowTerrain}</span>{' '}
                <strong className="text-white">
                  {data.snow.terrainCm !== null ? `${data.snow.terrainCm} cm` : '—'}
                </strong>
              </span>
              {data.snow.last24hCm !== null && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-cyan-200">
                    +{data.snow.last24hCm} cm ({t.snow24h})
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Right Controls: Map Mode Toggle, Daily Note, Freshness, Refresh, EN/NO */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Hybrid Map Mode Switcher */}
          <div
            className="inline-flex rounded-lg border border-slate-700/80 bg-slate-900 p-0.5"
            role="group"
            aria-label="Map mode"
          >
            <button
              type="button"
              data-testid="map-mode-geo"
              aria-pressed={mapMode === 'geo'}
              onClick={() => setMapMode('geo')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                mapMode === 'geo'
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.geoMap}</span>
            </button>
            <button
              type="button"
              data-testid="map-mode-piste"
              aria-pressed={mapMode === 'piste'}
              onClick={() => setMapMode('piste')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                mapMode === 'piste'
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.pisteMap}</span>
            </button>
          </div>

          {data?.dailyMessage && (
            <button
              type="button"
              data-testid="daily-message-toggle"
              aria-expanded={showDailyNote}
              onClick={() => setShowDailyNote((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
            >
              <span>{showDailyNote ? t.hideDailyNote : t.dailyNote}</span>
              {showDailyNote ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {data && (
            <span
              data-testid="freshness-badge"
              data-source={data.source}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${freshnessStyle}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  data.source === 'live'
                    ? 'bg-emerald-400'
                    : data.source === 'cache'
                      ? 'bg-sky-400'
                      : 'bg-amber-400'
                }`}
              />
              {freshnessLabel}
            </span>
          )}

          <button
            type="button"
            data-testid="refresh-button"
            onClick={() => void refresh(true)}
            disabled={refreshing}
            title={t.refresh}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">{refreshing ? t.refreshing : t.refresh}</span>
          </button>

          <button
            type="button"
            data-testid="lang-toggle"
            data-locale={locale}
            onClick={toggleLocale}
            className="inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-xs font-bold tracking-wide text-slate-100 transition hover:border-sky-400 hover:text-sky-300"
            aria-label={`Switch language to ${t.switchLangLabel}`}
          >
            {locale.toUpperCase()} → {t.switchLangLabel}
          </button>
        </div>
      </div>

      {/* Compact secondary bar for weather & snow on smaller viewports (<xl) */}
      {data && (
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-800/80 bg-slate-900/70 px-3 py-1.5 text-[11px] text-slate-300 xl:hidden">
          <span className="inline-flex items-center gap-1.5">
            <CloudSnow className="h-3.5 w-3.5 text-sky-400" />
            {data.weather.condition && <strong className="text-white">{data.weather.condition}</strong>}
            <span>
              {t.peak} {formatTemp(data.weather.peakTempC)}
              {data.weather.peakWindMs !== null ? ` (${data.weather.peakWindMs} m/s)` : ''}
            </span>
            <span>·</span>
            <span>
              {t.valley} {formatTemp(data.weather.valleyTempC)}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
            <span>
              {t.snowPiste} {data.snow.pisteCm ?? '—'} cm
            </span>
            <span>·</span>
            <span>
              {t.snowTerrain} {data.snow.terrainCm ?? '—'} cm
            </span>
            {data.snow.last24hCm !== null && (
              <span className="text-cyan-200">
                (+{data.snow.last24hCm} cm {t.snow24h})
              </span>
            )}
          </span>
        </div>
      )}

      {/* Expandable Daily Resort Report */}
      {showDailyNote && data?.dailyMessage && (
        <div
          data-testid="daily-message-content"
          className="border-t border-slate-800 bg-slate-900/95 px-4 py-2.5 text-xs leading-relaxed text-slate-200"
        >
          <p className="max-w-4xl">{data.dailyMessage}</p>
          {data.skistarUpdatedText && (
            <p className="mt-1 text-[11px] text-slate-400">{data.skistarUpdatedText}</p>
          )}
        </div>
      )}
    </header>
  );
}
