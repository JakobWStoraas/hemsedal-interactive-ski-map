import { SKISTAR_COLORS, SLOPE_DIFFICULTY_COLORS } from '../../../shared/constants.js';
import type { GeoLineGeometry, LiftItem, ResortItem, SlopeItem } from '../../../shared/types.js';

export interface MapFeatureProps {
  id: string;
  category: 'lift' | 'slope';
  label: string;
  name: string;
  isOpen: boolean;
  isVisible: boolean;
  isSelected: boolean;
  isHovered: boolean;
  isBlack: boolean;
  isLit: boolean;
  color: string;
}

export interface GeoFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    id: string;
    properties: MapFeatureProps;
    geometry: GeoLineGeometry;
  }>;
}

export interface MarkerPointCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    id: string;
    properties: MapFeatureProps;
    geometry: {
      type: 'Point';
      coordinates: [number, number];
    };
  }>;
}

export function buildLinesGeoJson(
  lifts: LiftItem[],
  slopes: SlopeItem[],
  visibleIds: Set<string>,
  selectedId: string | null,
  hoveredId: string | null,
): GeoFeatureCollection {
  const features: GeoFeatureCollection['features'] = [];

  for (const slope of slopes) {
    const color = slope.isOpen ? SLOPE_DIFFICULTY_COLORS[slope.difficulty] : SKISTAR_COLORS.closed;
    features.push({
      type: 'Feature',
      id: slope.id,
      properties: {
        id: slope.id,
        category: 'slope',
        label: slope.number,
        name: slope.name,
        isOpen: slope.isOpen,
        isVisible: visibleIds.has(slope.id),
        isSelected: selectedId === slope.id,
        isHovered: hoveredId === slope.id,
        isBlack: slope.isOpen && slope.difficulty === 'black',
        isLit: slope.isLit,
        color,
      },
      geometry: slope.geometry,
    });
  }

  for (const lift of lifts) {
    const color = lift.isOpen ? SKISTAR_COLORS.openLift : SKISTAR_COLORS.closed;
    features.push({
      type: 'Feature',
      id: lift.id,
      properties: {
        id: lift.id,
        category: 'lift',
        label: lift.code,
        name: lift.name,
        isOpen: lift.isOpen,
        isVisible: visibleIds.has(lift.id),
        isSelected: selectedId === lift.id,
        isHovered: hoveredId === lift.id,
        isBlack: false,
        isLit: false,
        color,
      },
      geometry: lift.geometry,
    });
  }

  return { type: 'FeatureCollection', features };
}

export function buildMarkersGeoJson(
  lifts: LiftItem[],
  slopes: SlopeItem[],
  visibleIds: Set<string>,
  selectedId: string | null,
  hoveredId: string | null,
): MarkerPointCollection {
  const features: MarkerPointCollection['features'] = [];

  for (const slope of slopes) {
    const color = slope.isOpen ? SLOPE_DIFFICULTY_COLORS[slope.difficulty] : SKISTAR_COLORS.closed;
    features.push({
      type: 'Feature',
      id: slope.id,
      properties: {
        id: slope.id,
        category: 'slope',
        label: slope.number,
        name: slope.name,
        isOpen: slope.isOpen,
        isVisible: visibleIds.has(slope.id),
        isSelected: selectedId === slope.id,
        isHovered: hoveredId === slope.id,
        isBlack: slope.isOpen && slope.difficulty === 'black',
        isLit: slope.isLit,
        color,
      },
      geometry: {
        type: 'Point',
        coordinates: slope.markerCoord,
      },
    });
  }

  for (const lift of lifts) {
    const color = lift.isOpen ? SKISTAR_COLORS.openLift : SKISTAR_COLORS.closed;
    features.push({
      type: 'Feature',
      id: lift.id,
      properties: {
        id: lift.id,
        category: 'lift',
        label: lift.code,
        name: lift.name,
        isOpen: lift.isOpen,
        isVisible: visibleIds.has(lift.id),
        isSelected: selectedId === lift.id,
        isHovered: hoveredId === lift.id,
        isBlack: false,
        isLit: false,
        color,
      },
      geometry: {
        type: 'Point',
        coordinates: lift.markerCoord,
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

export function getItemCenterCoord(item: ResortItem): [number, number] {
  const geom = item.geometry;
  if (geom.type === 'LineString' && geom.coordinates.length > 0) {
    const mid = Math.floor(geom.coordinates.length / 2);
    return geom.coordinates[mid];
  }
  if (geom.type === 'MultiLineString' && geom.coordinates.length > 0 && geom.coordinates[0].length > 0) {
    const firstLine = geom.coordinates[0];
    return firstLine[Math.floor(firstLine.length / 2)];
  }
  return item.markerCoord;
}
