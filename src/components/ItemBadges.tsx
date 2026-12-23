import { Moon } from 'lucide-react';
import {
  QUEUE_LEVEL_COLORS,
  SKISTAR_COLORS,
  SLOPE_DIFFICULTY_COLORS,
} from '../../shared/constants.js';
import type { LiftItem, QueueLevel, SlopeDifficulty, SlopeItem } from '../../shared/types.js';
import { useI18n } from '../i18n/I18nContext.js';

export function LiftCodeBadge({
  code,
  isOpen,
  size = 'md',
}: {
  code: string;
  isOpen: boolean;
  size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'h-6 min-w-6 px-1 text-[11px]' : 'h-7 min-w-7 px-1.5 text-xs';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-bold tracking-tight shadow-xs ${dim}`}
      style={{
        backgroundColor: isOpen ? SKISTAR_COLORS.openLift : SKISTAR_COLORS.closed,
        color: '#ffffff',
        opacity: isOpen ? 1 : 0.72,
      }}
    >
      {code}
    </span>
  );
}

export function SlopeNumberBadge({
  number,
  difficulty,
  isOpen,
  size = 'md',
}: {
  number: string;
  difficulty: SlopeDifficulty;
  isOpen: boolean;
  size?: 'sm' | 'md';
}) {
  const color = isOpen ? SLOPE_DIFFICULTY_COLORS[difficulty] : SKISTAR_COLORS.closed;
  const isPark = difficulty === 'green-park' || difficulty === 'blue-park';
  const dim = size === 'sm' ? 'h-6 min-w-6 text-[11px]' : 'h-7 min-w-7 text-xs';

  if (difficulty === 'black') {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center ${dim}`}
        aria-label={`Black slope ${number}`}
      >
        <span
          className="h-5 w-5 rotate-45 rounded-[3px] border border-white/80 shadow-xs"
          style={{ backgroundColor: color, opacity: isOpen ? 1 : 0.72 }}
        />
        <span className="absolute font-bold text-white">{number}</span>
      </span>
    );
  }

  const shapeClass =
    difficulty === 'green' || difficulty === 'green-park'
      ? 'rounded-full'
      : difficulty === 'red'
        ? 'rounded-sm px-1.5'
        : 'rounded-[5px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-bold text-white shadow-xs ${dim} ${shapeClass} ${
        isPark ? 'ring-2 ring-amber-300/90 ring-offset-1' : ''
      }`}
      style={{ backgroundColor: color, opacity: isOpen ? 1 : 0.72 }}
    >
      {number}
    </span>
  );
}

export function QueueBadge({
  queueLevel,
  queueTextNo,
}: {
  queueLevel: QueueLevel;
  queueTextNo: string | null;
}) {
  const { locale, t } = useI18n();
  if (queueLevel === 'none') return null;
  const label = locale === 'no' && queueTextNo ? queueTextNo : t.queueLevels[queueLevel];
  if (!label) return null;

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
      style={{ backgroundColor: QUEUE_LEVEL_COLORS[queueLevel] }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
      {label}
    </span>
  );
}

export function NightSkiingBadge() {
  const { t } = useI18n();
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full bg-indigo-950/90 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
      title={t.nightSkiing}
    >
      <Moon className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
      {t.litBadge}
    </span>
  );
}

export function StatusPill({
  item,
}: {
  item: Pick<LiftItem | SlopeItem, 'isOpen' | 'statusKey'>;
}) {
  const { t } = useI18n();
  const label = item.isOpen
    ? t.open
    : item.statusKey === 'closed-for-the-season'
      ? t.closedForSeason
      : item.statusKey === 'info'
        ? t.info
        : t.closed;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        item.isOpen
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-slate-200/80 text-slate-600'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          item.isOpen ? 'bg-emerald-500' : 'bg-slate-400'
        }`}
      />
      {label}
    </span>
  );
}
