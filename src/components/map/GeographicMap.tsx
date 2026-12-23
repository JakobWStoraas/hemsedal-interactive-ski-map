import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import {
  BASEMAP_CONFIGS,
  DEFAULT_GEO_CAMERA,
  MAP_ATTRIBUTIONS,
  MAP_TILE_URLS,
  SKISTAR_COLORS,
  TERRAIN_3D_CAMERA,
  type BasemapId,
} from '../../../shared/constants.js';
import { useResort } from '../../state/ResortContext.js';
import { ItemDetailCard } from '../ItemDetailCard.js';
import { buildLinesGeoJson, buildMarkersGeoJson, getItemCenterCoord } from './geoUtils.js';
import { MapControls } from './MapControls.js';
import { MapLegend } from './MapLegend.js';

const LINES_SOURCE = 'hemsedal-lines';
const MARKERS_SOURCE = 'hemsedal-markers';
const TERRAIN_SOURCE = 'aws-terrarium';

function createBaseStyle(basemap: BasemapId): StyleSpecification {
  const cfg = BASEMAP_CONFIGS[basemap];
  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles: [cfg.tileUrl],
        tileSize: cfg.tileSize,
        maxzoom: cfg.maxzoom,
        attribution: `${cfg.attribution} · ${MAP_ATTRIBUTIONS.skistarAndOsm}`,
      },
      [TERRAIN_SOURCE]: {
        type: 'raster-dem',
        tiles: [MAP_TILE_URLS.awsTerrariumDem],
        tileSize: 256,
        encoding: 'terrarium',
        maxzoom: 15,
        attribution: MAP_ATTRIBUTIONS.terrarium,
      },
    },
    layers: [
      {
        id: 'basemap-layer',
        type: 'raster',
        source: 'basemap',
      },
    ],
  };
}

const INTERACTIVE_LAYERS = [
  'closed-lines-hit',
  'open-slopes-line',
  'open-lifts-line',
  'item-badges-circle',
];

export function GeographicMap() {
  const {
    data,
    filtered,
    selectedId,
    selectedItem,
    selectionSource,
    selectItem,
    hoveredId,
    setHoveredId,
    basemap,
    is3D,
  } = useResort();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const linesGeoJson = useMemo(() => {
    if (!data) return { type: 'FeatureCollection' as const, features: [] };
    return buildLinesGeoJson(data.lifts, data.slopes, filtered.visibleIds, selectedId, hoveredId);
  }, [data, filtered.visibleIds, selectedId, hoveredId]);

  const markersGeoJson = useMemo(() => {
    if (!data) return { type: 'FeatureCollection' as const, features: [] };
    return buildMarkersGeoJson(data.lifts, data.slopes, filtered.visibleIds, selectedId, hoveredId);
  }, [data, filtered.visibleIds, selectedId, hoveredId]);

  const linesRef = useRef(linesGeoJson);
  linesRef.current = linesGeoJson;
  const markersRef = useRef(markersGeoJson);
  markersRef.current = markersGeoJson;

  const ensureVectorLayers = useCallback((map: maplibregl.Map) => {
    if (!map.getSource(LINES_SOURCE)) {
      map.addSource(LINES_SOURCE, {
        type: 'geojson',
        data: linesRef.current as unknown as Parameters<GeoJSONSource['setData']>[0],
      });
    }
    if (!map.getSource(MARKERS_SOURCE)) {
      map.addSource(MARKERS_SOURCE, {
        type: 'geojson',
        data: markersRef.current as unknown as Parameters<GeoJSONSource['setData']>[0],
      });
    }

    if (!map.getLayer('closed-lines-hit')) {
      // Wide invisible hit area for easy clicking on closed runs/lifts
      map.addLayer({
        id: 'closed-lines-hit',
        type: 'line',
        source: LINES_SOURCE,
        filter: ['all', ['==', ['get', 'isVisible'], true], ['==', ['get', 'isOpen'], false]],
        paint: {
          'line-color': '#000000',
          'line-opacity': 0,
          'line-width': 14,
        },
      });
    }

    if (!map.getLayer('closed-lines')) {
      map.addLayer({
        id: 'closed-lines',
        type: 'line',
        source: LINES_SOURCE,
        filter: ['all', ['==', ['get', 'isVisible'], true], ['==', ['get', 'isOpen'], false]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': SKISTAR_COLORS.closed,
          'line-width': [
            'case',
            ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isHovered'], true]],
            4.5,
            2.5,
          ],
          'line-opacity': [
            'case',
            ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isHovered'], true]],
            0.92,
            0.55,
          ],
          'line-dasharray': [2.5, 2],
        },
      });
    }

    if (!map.getLayer('open-slopes-casing')) {
      map.addLayer({
        id: 'open-slopes-casing',
        type: 'line',
        source: LINES_SOURCE,
        filter: [
          'all',
          ['==', ['get', 'isVisible'], true],
          ['==', ['get', 'isOpen'], true],
          ['==', ['get', 'category'], 'slope'],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': [
            'case',
            ['==', ['get', 'isSelected'], true],
            9.5,
            ['==', ['get', 'isHovered'], true],
            8.5,
            ['==', ['get', 'isBlack'], true],
            7,
            6,
          ],
          'line-opacity': 0.9,
        },
      });
    }

    if (!map.getLayer('open-slopes-line')) {
      map.addLayer({
        id: 'open-slopes-line',
        type: 'line',
        source: LINES_SOURCE,
        filter: [
          'all',
          ['==', ['get', 'isVisible'], true],
          ['==', ['get', 'isOpen'], true],
          ['==', ['get', 'category'], 'slope'],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': [
            'case',
            ['==', ['get', 'isSelected'], true],
            6,
            ['==', ['get', 'isHovered'], true],
            5.2,
            3.8,
          ],
          'line-opacity': 0.96,
        },
      });
    }

    if (!map.getLayer('open-lifts-casing')) {
      map.addLayer({
        id: 'open-lifts-casing',
        type: 'line',
        source: LINES_SOURCE,
        filter: [
          'all',
          ['==', ['get', 'isVisible'], true],
          ['==', ['get', 'isOpen'], true],
          ['==', ['get', 'category'], 'lift'],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': [
            'case',
            ['==', ['get', 'isSelected'], true],
            8.5,
            ['==', ['get', 'isHovered'], true],
            7.5,
            5.5,
          ],
          'line-opacity': 0.92,
        },
      });
    }

    if (!map.getLayer('open-lifts-line')) {
      map.addLayer({
        id: 'open-lifts-line',
        type: 'line',
        source: LINES_SOURCE,
        filter: [
          'all',
          ['==', ['get', 'isVisible'], true],
          ['==', ['get', 'isOpen'], true],
          ['==', ['get', 'category'], 'lift'],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': SKISTAR_COLORS.openLift,
          'line-width': [
            'case',
            ['==', ['get', 'isSelected'], true],
            5.5,
            ['==', ['get', 'isHovered'], true],
            4.8,
            3.4,
          ],
          'line-opacity': 0.98,
        },
      });
    }

    if (!map.getLayer('selected-glow')) {
      map.addLayer({
        id: 'selected-glow',
        type: 'line',
        source: LINES_SOURCE,
        filter: ['all', ['==', ['get', 'isVisible'], true], ['==', ['get', 'isSelected'], true]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#0ea5e9',
          'line-width': 13,
          'line-opacity': 0.35,
          'line-blur': 3,
        },
      });
    }

    if (!map.getLayer('item-badges-circle')) {
      map.addLayer({
        id: 'item-badges-circle',
        type: 'circle',
        source: MARKERS_SOURCE,
        filter: ['==', ['get', 'isVisible'], true],
        paint: {
          'circle-radius': [
            'case',
            ['==', ['get', 'isSelected'], true],
            10,
            ['==', ['get', 'isHovered'], true],
            8.5,
            ['==', ['get', 'isOpen'], true],
            6.5,
            4.5,
          ],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': [
            'case',
            ['==', ['get', 'isSelected'], true],
            '#0ea5e9',
            '#ffffff',
          ],
          'circle-stroke-width': ['case', ['==', ['get', 'isSelected'], true], 3, 1.5],
          'circle-opacity': ['case', ['==', ['get', 'isOpen'], true], 0.96, 0.55],
        },
      });
    }
  }, []);

  // Initialize MapLibre instance
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: createBaseStyle(basemap),
        center: DEFAULT_GEO_CAMERA.center,
        zoom: DEFAULT_GEO_CAMERA.zoom,
        minZoom: DEFAULT_GEO_CAMERA.minZoom,
        maxZoom: DEFAULT_GEO_CAMERA.maxZoom,
        bearing: DEFAULT_GEO_CAMERA.bearing,
        pitch: DEFAULT_GEO_CAMERA.pitch,
      });
    } catch {
      setWebglError(true);
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');

    const handleLoad = () => {
      ensureVectorLayers(map);
      setMapReady(true);
    };

    map.on('load', handleLoad);

    map.on('click', (e) => {
      const existingLayers = INTERACTIVE_LAYERS.filter((l) => Boolean(map.getLayer(l)));
      if (existingLayers.length === 0) return;
      const features = map.queryRenderedFeatures(e.point, { layers: existingLayers });
      const hitId = features[0]?.properties?.id;
      if (typeof hitId === 'string') {
        selectItem(hitId, 'map');
      }
    });

    map.on('mousemove', (e) => {
      const existingLayers = INTERACTIVE_LAYERS.filter((l) => Boolean(map.getLayer(l)));
      if (existingLayers.length === 0) return;
      const features = map.queryRenderedFeatures(e.point, { layers: existingLayers });
      const hitId = features[0]?.properties?.id;
      if (typeof hitId === 'string') {
        map.getCanvas().style.cursor = 'pointer';
        setHoveredId(hitId);
      } else {
        map.getCanvas().style.cursor = '';
        setHoveredId(null);
      }
    });

    return () => {
      setMapReady(false);
      mapRef.current = null;
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch basemap tiles without tearing down the map
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const cfg = BASEMAP_CONFIGS[basemap];
    const source = map.getSource('basemap') as maplibregl.RasterTileSource | undefined;
    if (source && typeof source.setTiles === 'function') {
      source.setTiles([cfg.tileUrl]);
    }
  }, [basemap, mapReady]);

  // Toggle 3D Terrarium terrain
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (is3D) {
      map.setTerrain({ source: TERRAIN_SOURCE, exaggeration: TERRAIN_3D_CAMERA.exaggeration });
      map.easeTo({
        bearing: TERRAIN_3D_CAMERA.bearing,
        pitch: TERRAIN_3D_CAMERA.pitch,
        zoom: Math.max(map.getZoom(), TERRAIN_3D_CAMERA.zoom),
        duration: 650,
      });
    } else {
      map.setTerrain(null);
      map.easeTo({
        bearing: DEFAULT_GEO_CAMERA.bearing,
        pitch: DEFAULT_GEO_CAMERA.pitch,
        duration: 500,
      });
    }
  }, [is3D, mapReady]);

  // Update GeoJSON sources when data, filters, selection, or hover changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const linesSrc = map.getSource(LINES_SOURCE) as GeoJSONSource | undefined;
    const markersSrc = map.getSource(MARKERS_SOURCE) as GeoJSONSource | undefined;
    if (linesSrc) linesSrc.setData(linesGeoJson as unknown as Parameters<GeoJSONSource['setData']>[0]);
    if (markersSrc) markersSrc.setData(markersGeoJson as unknown as Parameters<GeoJSONSource['setData']>[0]);
  }, [linesGeoJson, markersGeoJson, mapReady]);

  // Fly to selected item when chosen from sidebar
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedItem || selectionSource !== 'list') return;
    const center = getItemCenterCoord(selectedItem);
    map.flyTo({
      center,
      zoom: Math.max(map.getZoom(), 14.5),
      duration: 650,
    });
  }, [selectedItem, selectionSource, mapReady]);

  const handleResetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: DEFAULT_GEO_CAMERA.center,
      zoom: is3D ? TERRAIN_3D_CAMERA.zoom : DEFAULT_GEO_CAMERA.zoom,
      bearing: is3D ? TERRAIN_3D_CAMERA.bearing : DEFAULT_GEO_CAMERA.bearing,
      pitch: is3D ? TERRAIN_3D_CAMERA.pitch : DEFAULT_GEO_CAMERA.pitch,
      duration: 600,
    });
  }, [is3D]);

  return (
    <div
      data-testid="geo-map-container"
      data-basemap={basemap}
      data-terrain-3d={is3D ? 'true' : 'false'}
      className="relative h-full w-full overflow-hidden bg-slate-200"
    >
      <div ref={containerRef} className="h-full w-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-6 text-center text-sm text-slate-600">
          WebGL is unavailable in this browser context. Switch to the Illustrated Piste Map above.
        </div>
      )}

      <MapControls onResetView={handleResetView} />
      <MapLegend />

      {selectedItem && (
        <div className="pointer-events-auto absolute right-3 bottom-3 z-30">
          <ItemDetailCard item={selectedItem} onClose={() => selectItem(null)} />
        </div>
      )}
    </div>
  );
}
