import { useEffect, useRef } from 'react';
import { Clock, SearchX } from 'lucide-react';
import type { ResortItem } from '../../shared/types.js';
import { useI18n } from '../i18n/I18nContext.js';
import { useResort } from '../state/ResortContext.js';
import { FilterBar } from './FilterBar.js';
import {
  LiftCodeBadge,
  NightSkiingBadge,
  QueueBadge,
  SlopeNumberBadge,
} from './ItemBadges.js';

function ResortListRow({
  item,
  isSelected,
  isHovered,
  onSelect,
  onHover,
}: {
  item: ResortItem;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
}) {
  const { t } = useI18n();
  const rowRef = useRef<HTMLButtonElement | null>(null);
  const { selectionSource } = useResort();

  useEffect(() => {
    if (isSelected && selectionSource === 'map' && rowRef.current) {
      rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isSelected, selectionSource]);

  return (
    <button
      ref={rowRef}
      type="button"
      data-testid={`list-item-${item.id}`}
      data-selected={isSelected ? 'true' : 'false'}
      data-open={item.isOpen ? 'true' : 'false'}
      onClick={onSelect}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={`group flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
        isSelected
          ? 'border-sky-500 bg-sky-50/90 ring-1 ring-sky-500/40'
          : isHovered
            ? 'border-slate-300 bg-slate-50'
            : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50/70'
      } ${!item.isOpen ? 'opacity-75 hover:opacity-100' : ''}`}
    >
      {item.category === 'lift' ? (
        <LiftCodeBadge code={item.code} isOpen={item.isOpen} />
      ) : (
        <SlopeNumberBadge
          number={item.number}
          difficulty={item.difficulty}
          isOpen={item.isOpen}
        />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-xs font-semibold text-slate-900">{item.name}</span>
          {item.category === 'slope' && item.isLit && <NightSkiingBadge />}
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
          {item.category === 'lift' ? (
            <>
              <span>{t.liftTypes[item.liftType]}</span>
              {item.isOpen && item.openingHours && (
                <span className="inline-flex items-center gap-0.5 text-slate-600">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {item.openingHours}
                </span>
              )}
            </>
          ) : (
            <span className="capitalize">
              {item.difficulty === 'green-park' || item.difficulty === 'blue-park'
                ? t.legendPark
                : item.difficulty === 'green'
                  ? t.diffGreen
                  : item.difficulty === 'blue'
                    ? t.diffBlue
                    : item.difficulty === 'red'
                      ? t.diffRed
                      : t.diffBlack}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        {item.category === 'lift' && item.isOpen && item.queueLevel !== 'none' ? (
          <QueueBadge queueLevel={item.queueLevel} queueTextNo={item.queueTextNo} />
        ) : (
          <span
            className={`h-2 w-2 rounded-full ${
              item.isOpen ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
            aria-label={item.isOpen ? t.open : t.closed}
          />
        )}
      </div>
    </button>
  );
}

export function SidebarPanel() {
  const { t } = useI18n();
  const {
    filtered,
    selectedId,
    selectItem,
    hoveredId,
    setHoveredId,
    resetFilters,
  } = useResort();

  const totalMatches = filtered.openItems.length + filtered.closedItems.length;

  return (
    <aside
      data-testid="sidebar-panel"
      className="flex h-full w-full flex-col border-t border-slate-200 bg-slate-50 lg:w-[390px] lg:shrink-0 lg:border-t-0 lg:border-l"
    >
      <FilterBar />

      <div className="ski-scroll flex-1 overflow-y-auto px-3 py-3">
        {totalMatches === 0 ? (
          <div
            data-testid="list-empty-state"
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center"
          >
            <SearchX className="mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-700">{t.noMatchesTitle}</p>
            <p className="mt-1 text-xs text-slate-500">{t.noMatchesHint}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {t.resetFilters}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Open Section */}
            {filtered.openItems.length > 0 && (
              <section data-testid="list-open-section">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-700 uppercase">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {t.openSection}
                  </h2>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    {filtered.openItems.length}
                  </span>
                </div>
                <div className="space-y-1">
                  {filtered.openItems.map((item) => (
                    <ResortListRow
                      key={item.id}
                      item={item}
                      isSelected={selectedId === item.id}
                      isHovered={hoveredId === item.id}
                      onSelect={() => selectItem(item.id, 'list')}
                      onHover={(h) => setHoveredId(h ? item.id : null)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Closed Section */}
            {filtered.closedItems.length > 0 && (
              <section data-testid="list-closed-section">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    {t.closedSection}
                  </h2>
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    {filtered.closedItems.length}
                  </span>
                </div>
                <div className="space-y-1">
                  {filtered.closedItems.map((item) => (
                    <ResortListRow
                      key={item.id}
                      item={item}
                      isSelected={selectedId === item.id}
                      isHovered={hoveredId === item.id}
                      onSelect={() => selectItem(item.id, 'list')}
                      onHover={(h) => setHoveredId(h ? item.id : null)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
