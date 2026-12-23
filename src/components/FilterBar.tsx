import { Moon, RotateCcw, Search, X } from 'lucide-react';
import { SKISTAR_COLORS } from '../../shared/constants.js';
import { useI18n } from '../i18n/I18nContext.js';
import {
  hasActiveFilters,
  type CategoryFilter,
  type DifficultyFilter,
  type StatusFilter,
} from '../state/filters.js';
import { useResort } from '../state/ResortContext.js';

const DIFFICULTY_CHIPS: { id: DifficultyFilter; color: string; testId: string }[] = [
  { id: 'green', color: SKISTAR_COLORS.openGreenSlope, testId: 'filter-diff-green' },
  { id: 'blue', color: SKISTAR_COLORS.openBlueSlope, testId: 'filter-diff-blue' },
  { id: 'red', color: SKISTAR_COLORS.openRedSlope, testId: 'filter-diff-red' },
  { id: 'black', color: SKISTAR_COLORS.openBlackSlope, testId: 'filter-diff-black' },
  { id: 'park', color: '#f59e0b', testId: 'filter-diff-park' },
];

export function FilterBar() {
  const { t } = useI18n();
  const {
    filters,
    setSearch,
    setStatusFilter,
    setCategoryFilter,
    toggleDifficulty,
    toggleNightSkiing,
    resetFilters,
  } = useResort();

  const active = hasActiveFilters(filters);

  const statusOptions: { id: StatusFilter; label: string; testId: string }[] = [
    { id: 'all', label: t.all, testId: 'filter-status-all' },
    { id: 'open', label: t.openOnly, testId: 'filter-status-open' },
    { id: 'closed', label: t.closedOnly, testId: 'filter-status-closed' },
  ];

  const categoryOptions: { id: CategoryFilter; label: string; testId: string }[] = [
    { id: 'all', label: t.all, testId: 'filter-category-all' },
    { id: 'lift', label: t.lifts, testId: 'filter-category-lifts' },
    { id: 'slope', label: t.slopes, testId: 'filter-category-slopes' },
  ];

  const diffLabels: Record<DifficultyFilter, string> = {
    green: t.diffGreen,
    blue: t.diffBlue,
    red: t.diffRed,
    black: t.diffBlack,
    park: t.diffPark,
  };

  return (
    <div className="shrink-0 space-y-2.5 border-b border-slate-200 bg-white px-3 py-3">
      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          data-testid="search-input"
          value={filters.search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pr-8 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
        />
        {filters.search.length > 0 && (
          <button
            type="button"
            data-testid="search-clear"
            onClick={() => setSearch('')}
            aria-label={t.clearSearch}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Status + Category Row */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Status">
          {statusOptions.map((opt) => {
            const selected = filters.status === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={opt.testId}
                aria-pressed={selected}
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  selected
                    ? opt.id === 'open'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Category">
          {categoryOptions.map((opt) => {
            const selected = filters.category === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={opt.testId}
                aria-pressed={selected}
                onClick={() => setCategoryFilter(opt.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  selected
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Difficulty + Night Skiing + Reset Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {DIFFICULTY_CHIPS.map((chip) => {
          const selected = filters.difficulties.includes(chip.id);
          return (
            <button
              key={chip.id}
              type="button"
              data-testid={chip.testId}
              aria-pressed={selected}
              onClick={() => toggleDifficulty(chip.id)}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                selected
                  ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: chip.color,
                  boxShadow:
                    selected && chip.id === 'black' ? '0 0 0 1px rgba(255,255,255,0.8)' : undefined,
                }}
              />
              {diffLabels[chip.id]}
            </button>
          );
        })}

        <button
          type="button"
          data-testid="filter-night-skiing"
          aria-pressed={filters.nightSkiingOnly}
          onClick={toggleNightSkiing}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
            filters.nightSkiingOnly
              ? 'border-indigo-900 bg-indigo-950 text-amber-300 shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Moon className="h-3 w-3" />
          {t.nightSkiing}
        </button>

        {active && (
          <button
            type="button"
            data-testid="filter-reset"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-50"
          >
            <RotateCcw className="h-3 w-3" />
            {t.resetFilters}
          </button>
        )}
      </div>
    </div>
  );
}
