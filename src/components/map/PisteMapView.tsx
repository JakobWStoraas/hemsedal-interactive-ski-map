import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import {
  PISTE_MAP_API_IMAGE_URL,
  PISTE_MAP_NATURAL_HEIGHT,
  PISTE_MAP_NATURAL_WIDTH,
  SKISTAR_COLORS,
  SLOPE_DIFFICULTY_COLORS,
} from '../../../shared/constants.js';
import type { ResortItem } from '../../../shared/types.js';
import { useI18n } from '../../i18n/I18nContext.js';
import { useResort } from '../../state/ResortContext.js';
import { ItemDetailCard } from '../ItemDetailCard.js';
import { MapLegend } from './MapLegend.js';

const MIN_SCALE = 1;
const MAX_SCALE = 4.5;

export function PisteMapView() {
  const { t } = useI18n();
  const {
    data,
    filtered,
    selectedId,
    selectedItem,
    selectionSource,
    selectItem,
    hoveredId,
    setHoveredId,
  } = useResort();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const naturalWidth = data?.pisteMap.naturalWidth ?? PISTE_MAP_NATURAL_WIDTH;
  const naturalHeight = data?.pisteMap.naturalHeight ?? PISTE_MAP_NATURAL_HEIGHT;
  const imageUrl = data?.pisteMap.imageUrl ?? PISTE_MAP_API_IMAGE_URL;

  const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

  const handleZoomIn = useCallback(() => {
    setScale((prev) => clampScale(Number((prev * 1.35).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => {
      const next = clampScale(Number((prev / 1.35).toFixed(2)));
      if (next <= 1.02) setTranslate({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, []);

  // Pan/zoom smoothly to selected item when picked from the list
  useEffect(() => {
    if (!selectedItem || selectionSource !== 'list' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const effX = (selectedItem.pistePin.x + selectedItem.pistePin.offsetX) / naturalWidth;
    const effY = (selectedItem.pistePin.y + selectedItem.pistePin.offsetY) / naturalHeight;
    const nextScale = Math.max(scale, 2.0);
    setScale(nextScale);
    setTranslate({
      x: (0.5 - effX) * rect.width * 0.75 * nextScale,
      y: (0.5 - effY) * rect.height * 0.75 * nextScale,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedItem, selectionSource, naturalWidth, naturalHeight]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    setScale((prev) => {
      const next = clampScale(Number((prev * factor).toFixed(2)));
      if (next <= 1.02) setTranslate({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: translate.x,
      originY: translate.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    setTranslate({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const visibleItems: ResortItem[] = [...filtered.slopes, ...filtered.lifts];

  return (
    <div
      ref={containerRef}
      data-testid="piste-map-container"
      data-zoom={scale.toFixed(2)}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative flex h-full w-full cursor-grab items-center justify-center overflow-hidden bg-slate-900 select-none active:cursor-grabbing"
    >
      {/* Zoomable Stage */}
      <div
        className="relative transition-transform duration-150 ease-out"
        style={{
          aspectRatio: `${naturalWidth} / ${naturalHeight}`,
          width: '100%',
          maxHeight: '100%',
          maxWidth: `calc(100vh * ${naturalWidth / naturalHeight})`,
          transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        <img
          data-testid="piste-map-image"
          src={imageUrl}
          alt="Hemsedal Official Illustrated Piste Map"
          draggable={false}
          className="h-full w-full object-contain"
        />

        {/* 69 Live Open/Closed Pins Overlay */}
        {visibleItems.map((item) => {
          const effX = item.pistePin.x + item.pistePin.offsetX;
          const effY = item.pistePin.y + item.pistePin.offsetY;
          const leftPct = (effX / naturalWidth) * 100;
          const topPct = (effY / naturalHeight) * 100;
          const isSelected = selectedId === item.id;
          const isHovered = hoveredId === item.id;
          const label = item.category === 'lift' ? item.code : item.number;
          const bgColor = item.isOpen
            ? item.category === 'lift'
              ? SKISTAR_COLORS.openLift
              : SLOPE_DIFFICULTY_COLORS[item.difficulty]
            : SKISTAR_COLORS.closed;

          const pinShape =
            item.category === 'lift'
              ? 'rounded-[4px]'
              : item.difficulty === 'black'
                ? 'rounded-[3px] rotate-45'
                : 'rounded-full';

          return (
            <button
              key={item.id}
              type="button"
              data-testid={`piste-pin-${item.id}`}
              data-open={item.isOpen ? 'true' : 'false'}
              data-selected={isSelected ? 'true' : 'false'}
              title={`${label} ${item.name}`}
              onClick={(e) => {
                e.stopPropagation();
                selectItem(item.id, 'map');
              }}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                backgroundColor: bgColor,
                transform: `translate(-50%, -50%) scale(${
                  isSelected ? 1.35 : isHovered ? 1.2 : 1 / Math.sqrt(scale)
                })`,
                zIndex: isSelected ? 40 : isHovered ? 30 : item.isOpen ? 20 : 10,
              }}
              className={`absolute flex h-5 min-w-5 items-center justify-center px-1 text-[9px] leading-none font-bold text-white shadow-md transition-transform ${pinShape} ${
                item.isOpen
                  ? 'border border-white/95 opacity-100'
                  : 'border border-dashed border-white/80 opacity-60 hover:opacity-95'
              } ${isSelected ? 'pin-selected-ring ring-2 ring-sky-400' : ''}`}
            >
              <span className={item.category === 'slope' && item.difficulty === 'black' ? '-rotate-45' : ''}>
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Floating Zoom Controls */}
      <div className="pointer-events-auto absolute top-3 right-3 z-20 flex flex-col gap-1 rounded-xl border border-slate-200/90 bg-white/95 p-1 shadow-lg backdrop-blur-xs">
        <button
          type="button"
          data-testid="piste-zoom-in"
          onClick={handleZoomIn}
          aria-label={t.zoomIn}
          title={t.zoomIn}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-testid="piste-zoom-out"
          onClick={handleZoomOut}
          aria-label={t.zoomOut}
          title={t.zoomOut}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-testid="piste-zoom-reset"
          onClick={handleReset}
          aria-label={t.zoomReset}
          title={t.zoomReset}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <MapLegend />

      {selectedItem && (
        <div className="pointer-events-auto absolute right-3 bottom-3 z-30">
          <ItemDetailCard item={selectedItem} onClose={() => selectItem(null)} />
        </div>
      )}
    </div>
  );
}
