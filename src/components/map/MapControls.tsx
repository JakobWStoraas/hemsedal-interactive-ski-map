import { Compass, Layers, Mountain } from 'lucide-react';
import type { BasemapId } from '../../../shared/constants.js';
import { useI18n } from '../../i18n/I18nContext.js';
import { useResort } from '../../state/ResortContext.js';

export function MapControls({ onResetView }: { onResetView: () => void }) {
  const { t } = useI18n();
  const { basemap, setBasemap, is3D, setIs3D } = useResort();

  const basemaps: { id: BasemapId; label: string; testId: string }[] = [
    { id: 'topograatone', label: t.basemapGreyTopo, testId: 'basemap-topograatone' },
    { id: 'topo', label: t.basemapColorTopo, testId: 'basemap-topo' },
    { id: 'satellite', label: t.basemapSatellite, testId: 'basemap-satellite' },
  ];

  return (
    <div className="pointer-events-auto absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
      {/* Basemap Switcher */}
      <div
        className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200/90 bg-white/95 p-1 shadow-lg backdrop-blur-xs"
        role="group"
        aria-label="Basemap"
      >
        <Layers className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
        {basemaps.map((bm) => {
          const active = basemap === bm.id;
          return (
            <button
              key={bm.id}
              type="button"
              data-testid={bm.testId}
              aria-pressed={active}
              onClick={() => setBasemap(bm.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {bm.label}
            </button>
          );
        })}
      </div>

      {/* 3D Terrain Toggle */}
      <button
        type="button"
        data-testid="toggle-3d-terrain"
        aria-pressed={is3D}
        onClick={() => setIs3D(!is3D)}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-xs transition ${
          is3D
            ? 'border-sky-600 bg-sky-600 text-white'
            : 'border-slate-200/90 bg-white/95 text-slate-700 hover:bg-slate-50'
        }`}
      >
        <Mountain className="h-3.5 w-3.5" />
        <span>{t.terrain3D}</span>
      </button>

      {/* Reset Camera View */}
      <button
        type="button"
        data-testid="map-reset-view"
        onClick={onResetView}
        title={t.resetView}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-lg backdrop-blur-xs transition hover:bg-slate-50"
      >
        <Compass className="h-3.5 w-3.5 text-slate-500" />
        <span className="hidden sm:inline">{t.resetView}</span>
      </button>
    </div>
  );
}
