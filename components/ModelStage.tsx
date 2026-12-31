'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import {
  Columns2,
  Minus,
  MoveHorizontal,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  ALL_PLATES,
  BASE_MODEL,
  getPlateById,
  type TopId,
} from '@/lib/topsCatalog';

interface ModelStageProps {
  activeTopId: TopId;
  compareBase: boolean;
  onToggleCompare: () => void;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (next: number) => void;
  onPanChange: (next: { x: number; y: number }) => void;
  onResetFraming: () => void;
}

export default function ModelStage({
  activeTopId,
  compareBase,
  onToggleCompare,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onResetFraming,
}: ModelStageProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    mode: 'pan' | 'split';
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    mode: 'pan',
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const [splitPercent, setSplitPercent] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const activePlate = getPlateById(activeTopId);
  const isBaseActive = activePlate.id === 'base';
  const showSplit = compareBase && !isBaseActive;

  const clampPan = (x: number, y: number, currentZoom: number) => {
    const maxOffset = Math.max(0, (currentZoom - 1) * 320);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    };
  };

  const updateSplitFromClientX = (clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(4, Math.min(96, pct)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (showSplit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      dragRef.current = {
        active: true,
        mode: 'split',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      updateSplitFromClientX(e.clientX);
      return;
    }

    if (zoom <= 1.01) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    if (dragRef.current.mode === 'split') {
      updateSplitFromClientX(e.clientX);
      return;
    }
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    onPanChange(
      clampPan(dragRef.current.origPanX + dx, dragRef.current.origPanY + dy, zoom)
    );
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (showSplit) return;
    const step = e.deltaY > 0 ? -0.15 : 0.15;
    const next = Math.max(1, Math.min(2.4, Number((zoom + step).toFixed(2))));
    onZoomChange(next);
    if (next <= 1.01) {
      onPanChange({ x: 0, y: 0 });
    } else {
      onPanChange(clampPan(pan.x, pan.y, next));
    }
  };

  const stepZoom = (delta: number) => {
    const next = Math.max(1, Math.min(2.4, Number((zoom + delta).toFixed(2))));
    onZoomChange(next);
    if (next <= 1.01) {
      onPanChange({ x: 0, y: 0 });
    } else {
      onPanChange(clampPan(pan.x, pan.y, next));
    }
  };

  return (
    <section
      aria-label="Lucia character fitting stage"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onWheel={handleWheel}
      onDoubleClick={() => {
        if (!showSplit) onResetFraming();
      }}
      className={`relative flex h-full w-full flex-1 select-none items-center justify-center overflow-hidden transition-colors duration-200 touch-none ${
        showSplit
          ? 'cursor-ew-resize'
          : zoom > 1.01
          ? isDragging
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : 'cursor-default'
      }`}
      style={{ backgroundColor: activePlate.bgHex }}
    >
      {/* Subtle studio floor depth gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/[0.045] to-transparent"
      />

      {/* Full head-to-toe crisp model frame */}
      <div
        className="relative flex h-full w-full items-center justify-center px-4 py-4 sm:py-6"
        style={{
          transform: showSplit
            ? 'none'
            : `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transition: isDragging
            ? 'none'
            : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          ref={frameRef}
          className="studio-plate-mask relative h-full max-h-[calc(100vh-92px)] aspect-[896/1200] max-w-full"
        >
          {showSplit ? (
            <>
              {/* Right side: Default Base Model */}
              <div className="absolute inset-0">
                <Image
                  src={BASE_MODEL.imageSrc}
                  alt="Lucia in default black bra and underwear"
                  fill
                  priority
                  quality={100}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  sizes="(max-width: 1024px) 100vw, 960px"
                  className="pointer-events-none object-contain"
                />
              </div>

              {/* Left side: Active Top clipped to divider */}
              <div
                className="absolute inset-0"
                style={{
                  clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    transform: `translate3d(${activePlate.offsetXPercent}%, ${activePlate.offsetYPercent}%, 0)`,
                  }}
                >
                  <Image
                    src={activePlate.imageSrc}
                    alt={`Lucia wearing ${activePlate.name}`}
                    fill
                    priority
                    quality={100}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    sizes="(max-width: 1024px) 100vw, 960px"
                    className="pointer-events-none object-contain"
                  />
                </div>
              </div>

              {/* Vertical split handle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 z-10 w-[2px] -translate-x-1/2 bg-[#141416]/75"
                style={{ left: `${splitPercent}%` }}
              >
                <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#141416] text-white shadow-md">
                  <MoveHorizontal className="h-4 w-4" />
                </div>
              </div>

              {/* Clean side labels */}
              <span className="pointer-events-none absolute left-4 top-4 bg-[#141416]/85 px-2.5 py-1 text-xs font-medium text-white">
                {activePlate.shortLabel}
              </span>
              <span className="pointer-events-none absolute right-4 top-4 bg-[#141416]/85 px-2.5 py-1 text-xs font-medium text-white">
                Base
              </span>
            </>
          ) : (
            /* Keep all 5 plates mounted & decoded for instant razor-sharp opacity swap */
            ALL_PLATES.map((plate) => {
              const isActive = plate.id === activePlate.id;
              return (
                <div
                  key={plate.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 transition-opacity duration-150 ${
                    isActive ? 'z-[2] opacity-100' : 'z-[1] opacity-0'
                  }`}
                  style={{
                    transform: `translate3d(${plate.offsetXPercent}%, ${plate.offsetYPercent}%, 0)`,
                  }}
                >
                  <Image
                    src={plate.imageSrc}
                    alt={
                      plate.isBase
                        ? 'Lucia default character model in black bra and underwear'
                        : `Lucia wearing ${plate.name}`
                    }
                    fill
                    priority
                    quality={100}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    sizes="(max-width: 1024px) 100vw, 960px"
                    className="pointer-events-none object-contain"
                  />
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Subtle floating stage toolbar (bottom-left) */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-4 left-4 z-10 flex items-center gap-1 border border-[#141416]/12 bg-white/92 p-1 shadow-sm"
      >
        <button
          type="button"
          onClick={() => stepZoom(-0.25)}
          disabled={showSplit || zoom <= 1}
          aria-label="Zoom out"
          className="flex h-8 w-8 items-center justify-center text-[#141416] transition-colors hover:bg-[#141416]/6 disabled:opacity-35 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-12 text-center font-mono text-xs tabular-nums text-[#141416]">
          {showSplit ? '100%' : `${Math.round(zoom * 100)}%`}
        </span>
        <button
          type="button"
          onClick={() => stepZoom(0.25)}
          disabled={showSplit || zoom >= 2.4}
          aria-label="Zoom in"
          className="flex h-8 w-8 items-center justify-center text-[#141416] transition-colors hover:bg-[#141416]/6 disabled:opacity-35 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>

        {zoom > 1.01 && !showSplit && (
          <button
            type="button"
            onClick={onResetFraming}
            aria-label="Reset zoom"
            title="Reset zoom (R)"
            className="flex h-8 items-center gap-1 border-l border-[#141416]/10 px-2.5 text-xs font-medium text-[#141416] transition-colors hover:bg-[#141416]/6 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleCompare}
          disabled={isBaseActive}
          title={
            isBaseActive
              ? 'Select a top to compare with the default base'
              : 'Compare active top against default base (C)'
          }
          className={`flex h-8 items-center gap-1.5 border-l border-[#141416]/10 px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            showSplit
              ? 'bg-[#141416] text-white'
              : 'text-[#141416] hover:bg-[#141416]/6'
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          <span>{showSplit ? 'Exit Split' : 'Compare Base'}</span>
        </button>
      </div>
    </section>
  );
}
