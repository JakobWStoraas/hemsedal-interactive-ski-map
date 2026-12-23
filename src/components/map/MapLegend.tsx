import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { SKISTAR_COLORS } from '../../../shared/constants.js';
import { useI18n } from '../../i18n/I18nContext.js';

export function MapLegend() {
  const { t } = useI18n();
  const [open, setOpen] = useState(true);

  return (
    <div
      data-testid="map-legend"
      className="pointer-events-auto absolute bottom-3 left-3 z-20 max-w-[230px] rounded-xl border border-slate-200/90 bg-white/95 text-xs text-slate-800 shadow-lg backdrop-blur-xs"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 font-bold text-slate-800"
      >
        <span>{t.legend}</span>
        {open ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : <ChevronUp className="h-3.5 w-3.5 text-slate-400" />}
      </button>

      {open && (
        <div className="space-y-1.5 border-t border-slate-100 px-3 py-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="h-1 w-5 rounded-full" style={{ backgroundColor: SKISTAR_COLORS.openLift }} />
            <span>{t.legendOpenLift}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1 w-5 rounded-full" style={{ backgroundColor: SKISTAR_COLORS.openGreenSlope }} />
            <span>{t.legendGreen}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1 w-5 rounded-full" style={{ backgroundColor: SKISTAR_COLORS.openBlueSlope }} />
            <span>{t.legendBlue}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1 w-5 rounded-full" style={{ backgroundColor: SKISTAR_COLORS.openRedSlope }} />
            <span>{t.legendRed}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-1.5 w-5 rounded-full border border-slate-300"
              style={{ backgroundColor: SKISTAR_COLORS.openBlackSlope }}
            />
            <span>{t.legendBlack}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="w-5 border-t-2 border-dashed"
              style={{ borderColor: SKISTAR_COLORS.closed }}
            />
            <span className="text-slate-500">{t.legendClosed}</span>
          </div>
        </div>
      )}
    </div>
  );
}
