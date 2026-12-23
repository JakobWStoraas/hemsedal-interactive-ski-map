import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { BasemapId } from '../../shared/constants.js';
import type { ResortItem, ResortStatusResponse } from '../../shared/types.js';
import { fetchHemsedalStatus } from '../api/client.js';
import {
  INITIAL_FILTER_STATE,
  filterResortItems,
  type CategoryFilter,
  type DifficultyFilter,
  type FilterState,
  type FilteredResortItems,
  type StatusFilter,
} from './filters.js';

export type MapMode = 'geo' | 'piste';
export type SelectionSource = 'list' | 'map' | null;

interface ResortContextValue {
  data: ResortStatusResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: (force?: boolean) => Promise<void>;

  filters: FilterState;
  filtered: FilteredResortItems;
  setSearch: (search: string) => void;
  setStatusFilter: (status: StatusFilter) => void;
  setCategoryFilter: (category: CategoryFilter) => void;
  toggleDifficulty: (diff: DifficultyFilter) => void;
  toggleNightSkiing: () => void;
  resetFilters: () => void;

  selectedId: string | null;
  selectedItem: ResortItem | null;
  selectionSource: SelectionSource;
  selectItem: (id: string | null, source?: SelectionSource) => void;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;

  mapMode: MapMode;
  setMapMode: (mode: MapMode) => void;
  basemap: BasemapId;
  setBasemap: (basemap: BasemapId) => void;
  is3D: boolean;
  setIs3D: (enabled: boolean) => void;
}

const ResortContext = createContext<ResortContextValue | null>(null);

export function ResortProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: ResortStatusResponse;
}) {
  const [data, setData] = useState<ResortStatusResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTER_STATE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectionSource, setSelectionSource] = useState<SelectionSource>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const [mapMode, setMapMode] = useState<MapMode>('geo');
  const [basemap, setBasemap] = useState<BasemapId>('topograatone');
  const [is3D, setIs3D] = useState<boolean>(false);

  const refresh = useCallback(async (force = false) => {
    setRefreshing(true);
    setError(null);
    try {
      const next = await fetchHemsedalStatus(force);
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!initialData) {
      void refresh(false);
    }
  }, [initialData, refresh]);

  const setSearch = useCallback((search: string) => {
    setFilters((prev) => ({ ...prev, search }));
  }, []);

  const setStatusFilter = useCallback((status: StatusFilter) => {
    setFilters((prev) => ({ ...prev, status }));
  }, []);

  const setCategoryFilter = useCallback((category: CategoryFilter) => {
    setFilters((prev) => ({ ...prev, category }));
  }, []);

  const toggleDifficulty = useCallback((diff: DifficultyFilter) => {
    setFilters((prev) => {
      const exists = prev.difficulties.includes(diff);
      return {
        ...prev,
        difficulties: exists
          ? prev.difficulties.filter((d) => d !== diff)
          : [...prev.difficulties, diff],
      };
    });
  }, []);

  const toggleNightSkiing = useCallback(() => {
    setFilters((prev) => ({ ...prev, nightSkiingOnly: !prev.nightSkiingOnly }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTER_STATE);
  }, []);

  const selectItem = useCallback((id: string | null, source: SelectionSource = null) => {
    setSelectedId(id);
    setSelectionSource(id ? source : null);
  }, []);

  const filtered = useMemo<FilteredResortItems>(() => {
    if (!data) {
      return {
        lifts: [],
        slopes: [],
        openItems: [],
        closedItems: [],
        visibleIds: new Set<string>(),
      };
    }
    return filterResortItems(data.lifts, data.slopes, filters);
  }, [data, filters]);

  const selectedItem = useMemo<ResortItem | null>(() => {
    if (!data || !selectedId) return null;
    return (
      data.lifts.find((l) => l.id === selectedId) ??
      data.slopes.find((s) => s.id === selectedId) ??
      null
    );
  }, [data, selectedId]);

  const value = useMemo<ResortContextValue>(
    () => ({
      data,
      loading,
      refreshing,
      error,
      refresh,
      filters,
      filtered,
      setSearch,
      setStatusFilter,
      setCategoryFilter,
      toggleDifficulty,
      toggleNightSkiing,
      resetFilters,
      selectedId,
      selectedItem,
      selectionSource,
      selectItem,
      hoveredId,
      setHoveredId,
      mapMode,
      setMapMode,
      basemap,
      setBasemap,
      is3D,
      setIs3D,
    }),
    [
      data,
      loading,
      refreshing,
      error,
      refresh,
      filters,
      filtered,
      setSearch,
      setStatusFilter,
      setCategoryFilter,
      toggleDifficulty,
      toggleNightSkiing,
      resetFilters,
      selectedId,
      selectedItem,
      selectionSource,
      selectItem,
      hoveredId,
      mapMode,
      basemap,
      is3D,
    ],
  );

  return <ResortContext.Provider value={value}>{children}</ResortContext.Provider>;
}

export function useResort(): ResortContextValue {
  const ctx = useContext(ResortContext);
  if (!ctx) {
    throw new Error('useResort must be used inside ResortProvider');
  }
  return ctx;
}
