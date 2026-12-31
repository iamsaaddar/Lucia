'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Grid3X3,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
} from 'lucide-react';
import {
  CANVAS_SIZE,
  type BackdropMode,
  type ResolvedLayerEntry,
} from '@/lib/layerEngine';
import { renderStackToCanvas } from '@/lib/canvasCompositor';

interface LayerCanvasStageProps {
  drawStack: ResolvedLayerEntry[];
  backdrop: BackdropMode;
  onBackdropChange: (mode: BackdropMode) => void;
  showAnchors: boolean;
  onToggleAnchors: () => void;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (next: number) => void;
  onPanChange: (next: { x: number; y: number }) => void;
  onResetFraming: () => void;
}

const BACKDROP_OPTIONS: { id: BackdropMode; label: string }[] = [
  { id: 'chalk', label: 'Chalk' },
  { id: 'checker', label: 'Alpha' },
  { id: 'dark', label: 'Dark' },
];

export default function LayerCanvasStage({
  drawStack,
  backdrop,
  onBackdropChange,
  showAnchors,
  onToggleAnchors,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onResetFraming,
}: LayerCanvasStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });
  const [isDragging, setIsDragging] = useState(false);

  // Re-render HiDPI HTML5 canvas whenever resolved stack, backdrop, or anchors change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const backing = Math.round(CANVAS_SIZE * dpr);
    if (canvas.width !== backing || canvas.height !== backing) {
      canvas.width = backing;
      canvas.height = backing;
    }

    renderStackToCanvas(
      canvas,
      {
        drawStack,
        backdrop,
        showAnchors,
      },
      backing
    ).catch(() => {
      if (!cancelled) {
        // Keep last valid frame if a layer fails to decode
      }
    });

    return () => {
      cancelled = true;
    };
  }, [drawStack, backdrop, showAnchors]);

  const clampPan = (x: number, y: number, currentZoom: number) => {
    const maxOffset = Math.max(0, (currentZoom - 1) * 320);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || zoom <= 1.01) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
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
      // Ignore if already released
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY > 0 ? -0.15 : 0.15;
    const next = Math.max(1, Math.min(2.4, Number((zoom + delta).toFixed(2))));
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

  const outerBg =
    backdrop === 'dark'
      ? '#111113'
      : backdrop === 'checker'
      ? '#EAE9E4'
      : '#E8E6E1';

  return (
    <section
      aria-label="Layered HTML5 canvas character viewport"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onWheel={handleWheel}
      onDoubleClick={onResetFraming}
      className={`relative flex h-full w-full flex-1 select-none items-center justify-center overflow-hidden transition-colors duration-150 touch-none ${
        zoom > 1.01 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
      }`}
      style={{ backgroundColor: outerBg }}
    >
      {/* Square 1024x1024 Locked Canvas */}
      <div
        className="relative flex h-full w-full items-center justify-center p-4 sm:p-6"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transition: isDragging
            ? 'none'
            : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className={`relative aspect-square h-full max-h-[calc(100vh-104px)] max-w-full border ${
            backdrop === 'dark'
              ? 'border-white/12 shadow-2xl'
              : 'border-[#141416]/12 shadow-sm'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            aria-label="Lucia layered wardrobe canvas"
            className="block h-full w-full"
          />
        </div>
      </div>

      {/* Bottom-left Stage Controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-1 border border-[#141416]/14 bg-white/95 p-1 shadow-sm"
      >
        {/* Backdrop Switcher */}
        <div className="flex items-center gap-0.5 pr-1">
          <Grid3X3 className="mx-1.5 h-3.5 w-3.5 text-[#6B6B70]" />
          {BACKDROP_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onBackdropChange(opt.id)}
              className={`px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                backdrop === opt.id
                  ? 'bg-[#141416] text-white'
                  : 'text-[#525257] hover:bg-[#F2F1EE] hover:text-[#141416]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Anchor Guides Toggle */}
        <button
          type="button"
          onClick={onToggleAnchors}
          title="Toggle 1024x1024 anchor guides (A)"
          className={`flex h-8 items-center gap-1.5 border-l border-[#141416]/10 px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showAnchors
              ? 'bg-[#141416] text-white'
              : 'text-[#525257] hover:bg-[#F2F1EE] hover:text-[#141416]'
          }`}
        >
          <Ruler className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Anchors</span>
        </button>

        {/* Zoom Controls */}
        <div className="flex items-center border-l border-[#141416]/10 pl-1">
          <button
            type="button"
            onClick={() => stepZoom(-0.25)}
            disabled={zoom <= 1}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center text-[#141416] hover:bg-[#F2F1EE] disabled:opacity-35 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center font-mono text-xs tabular-nums text-[#141416]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => stepZoom(0.25)}
            disabled={zoom >= 2.4}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center text-[#141416] hover:bg-[#F2F1EE] disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          {zoom > 1.01 && (
            <button
              type="button"
              onClick={onResetFraming}
              title="Reset zoom (R)"
              className="flex h-8 items-center gap-1 px-2 text-xs font-medium text-[#141416] hover:bg-[#F2F1EE] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
