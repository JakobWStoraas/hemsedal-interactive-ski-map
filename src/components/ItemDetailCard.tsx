import { AlertCircle, Clock, X } from 'lucide-react';
import type { ResortItem } from '../../shared/types.js';
import { useI18n } from '../i18n/I18nContext.js';
import {
  LiftCodeBadge,
  NightSkiingBadge,
  QueueBadge,
  SlopeNumberBadge,
  StatusPill,
} from './ItemBadges.js';

export function ItemDetailCard({
  item,
  onClose,
}: {
  item: ResortItem;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <div
      data-testid="item-detail-popup"
      data-item-id={item.id}
      className="w-72 rounded-xl border border-slate-200 bg-white/98 p-3.5 text-slate-900 shadow-xl backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {item.category === 'lift' ? (
            <LiftCodeBadge code={item.code} isOpen={item.isOpen} />
          ) : (
            <SlopeNumberBadge
              number={item.number}
              difficulty={item.difficulty}
              isOpen={item.isOpen}
            />
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">{item.name}</h3>
            <p className="text-[11px] text-slate-500">
              {item.category === 'lift'
                ? `${t.liftTypes[item.liftType]} · ${item.code}`
                : `${t.slopes} #${item.number}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="item-detail-close"
          onClick={onClose}
          aria-label={t.close}
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <StatusPill item={item} />
        {item.category === 'lift' && item.isOpen && item.queueLevel !== 'none' && (
          <QueueBadge queueLevel={item.queueLevel} queueTextNo={item.queueTextNo} />
        )}
        {item.category === 'slope' && item.isLit && <NightSkiingBadge />}
      </div>

      {item.category === 'lift' && item.openingHours && (
        <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-medium text-slate-500">{t.openingHours}:</span>
          <span className="font-semibold text-slate-900">{item.openingHours}</span>
        </div>
      )}

      {item.detailedAlert && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{item.detailedAlert.text}</span>
        </div>
      )}

      {item.category === 'lift' && item.geometrySource === 'osm-patch' && (
        <p className="mt-2 text-[10px] text-slate-400">{t.osmPatchedNote}</p>
      )}
    </div>
  );
}
