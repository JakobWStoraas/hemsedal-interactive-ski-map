import type { LiftItem, ResortItem, SlopeDifficulty, SlopeItem } from '../../shared/types.js';

export type StatusFilter = 'all' | 'open' | 'closed';
export type CategoryFilter = 'all' | 'lift' | 'slope';
export type DifficultyFilter = 'green' | 'blue' | 'red' | 'black' | 'park';

export interface FilterState {
  search: string;
  status: StatusFilter;
  category: CategoryFilter;
  difficulties: DifficultyFilter[];
  nightSkiingOnly: boolean;
}

export const INITIAL_FILTER_STATE: FilterState = {
  search: '',
  status: 'all',
  category: 'all',
  difficulties: [],
  nightSkiingOnly: false,
};

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.search.trim().length > 0 ||
    filters.status !== 'all' ||
    filters.category !== 'all' ||
    filters.difficulties.length > 0 ||
    filters.nightSkiingOnly
  );
}

export function matchesDifficultyFilter(
  difficulty: SlopeDifficulty,
  selected: DifficultyFilter[],
): boolean {
  if (selected.length === 0) return true;
  if (selected.includes('park') && (difficulty === 'green-park' || difficulty === 'blue-park')) {
    return true;
  }
  if (selected.includes('green') && (difficulty === 'green' || difficulty === 'green-park')) {
    return true;
  }
  if (selected.includes('blue') && (difficulty === 'blue' || difficulty === 'blue-park')) {
    return true;
  }
  if (selected.includes('red') && difficulty === 'red') return true;
  if (selected.includes('black') && difficulty === 'black') return true;
  return false;
}

function normalizeQuery(str: string): string {
  return str.trim().toLowerCase();
}

export function matchesLiftFilter(lift: LiftItem, filters: FilterState): boolean {
  if (filters.category === 'slope') return false;
  if (filters.status === 'open' && !lift.isOpen) return false;
  if (filters.status === 'closed' && lift.isOpen) return false;
  // Slope-only facets hide lifts when active
  if (filters.difficulties.length > 0) return false;
  if (filters.nightSkiingOnly) return false;

  const q = normalizeQuery(filters.search);
  if (q) {
    const haystack = `${lift.code} ${lift.name} ${lift.liftType}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

export function matchesSlopeFilter(slope: SlopeItem, filters: FilterState): boolean {
  if (filters.category === 'lift') return false;
  if (filters.status === 'open' && !slope.isOpen) return false;
  if (filters.status === 'closed' && slope.isOpen) return false;
  if (!matchesDifficultyFilter(slope.difficulty, filters.difficulties)) return false;
  if (filters.nightSkiingOnly && !slope.isLit) return false;

  const q = normalizeQuery(filters.search);
  if (q) {
    const haystack = `${slope.number} #${slope.number} ${slope.name} ${slope.difficulty}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

export interface FilteredResortItems {
  lifts: LiftItem[];
  slopes: SlopeItem[];
  openItems: ResortItem[];
  closedItems: ResortItem[];
  visibleIds: Set<string>;
}

export function filterResortItems(
  lifts: LiftItem[],
  slopes: SlopeItem[],
  filters: FilterState,
): FilteredResortItems {
  const filteredLifts = lifts.filter((l) => matchesLiftFilter(l, filters));
  const filteredSlopes = slopes.filter((s) => matchesSlopeFilter(s, filters));

  const openItems: ResortItem[] = [
    ...filteredLifts.filter((l) => l.isOpen),
    ...filteredSlopes.filter((s) => s.isOpen),
  ];

  const closedItems: ResortItem[] = [
    ...filteredLifts.filter((l) => !l.isOpen),
    ...filteredSlopes.filter((s) => !s.isOpen),
  ];

  const visibleIds = new Set<string>([
    ...filteredLifts.map((l) => l.id),
    ...filteredSlopes.map((s) => s.id),
  ]);

  return {
    lifts: filteredLifts,
    slopes: filteredSlopes,
    openItems,
    closedItems,
    visibleIds,
  };
}
