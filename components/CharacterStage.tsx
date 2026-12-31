'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  CHARACTER_VIEWS,
  TURNAROUND_ORDER,
  type CharacterViewId,
} from '@/lib/character';

interface CharacterStageProps {
  activeView: CharacterViewId;
  direction: number;
  zoom: number;
  pan: { x: number; y: number };
  motionEnabled: boolean;
  onSelectView: (view: CharacterViewId, dir: number) => void;
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (nextPan: { x: number; y: number }) => void;
  onResetFraming: () => void;
}

export default function CharacterStage({
  activeView,
  direction,
  zoom,
  pan,
  motionEnabled,
  onSelectView,
  onZoomChange,
  onPanChange,
  onResetFraming,
}: CharacterStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    mode: 'scrub' | 'pan';
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    didScrub: boolean;
  }>({
    active: false,
    mode: 'scrub',
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    didScrub: false,
  });

  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [lightPos, setLightPos] = useState({ x: 50, y: 38 });
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const [isDragging, setIsDragging] = useState(false);

  const currentMeta =
    CHARACTER_VIEWS.find((v) => v.id === activeView) ?? CHARACTER_VIEWS[0];

  const clampPan = (x: number, y: number, currentZoom: number) => {
    const maxOffset = Math.max(0, (currentZoom - 1) * 240);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect) {
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      setLightPos({ x: nx * 100, y: ny * 100 });
      if (motionEnabled && !dragRef.current.active) {
        setParallax({
          x: (nx - 0.5) * -14,
          y: (ny - 0.5) * -8,
        });
      }
    }

    if (!dragRef.current.active) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    if (dragRef.current.mode === 'pan') {
      onPanChange(
        clampPan(dragRef.current.origPanX + dx, dragRef.current.origPanY + dy, zoom)
      );
      return;
    }

    // Horizontal scrub across Front -> Side -> Back when zoom === 1
    if (!dragRef.current.didScrub && Math.abs(dx) > 58) {
      const turnIdx = TURNAROUND_ORDER.indexOf(activeView);
      const safeIdx = turnIdx === -1 ? 0 : turnIdx;
      const step = dx < 0 ? 1 : -1;
      const nextIdx = (safeIdx + step + TURNAROUND_ORDER.length) % TURNAROUND_ORDER.length;
      dragRef.current.didScrub = true;
      dragRef.current.startX = e.clientX;
      onSelectView(TURNAROUND_ORDER[nextIdx], step);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      mode: zoom > 1.01 ? 'pan' : 'scrub',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      didScrub: false,
    };
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY > 0 ? -0.18 : 0.18;
    const next = Math.max(1, Math.min(2.6, Number((zoom + delta).toFixed(2))));
    onZoomChange(next);
    if (next <= 1.01) {
      onPanChange({ x: 0, y: 0 });
    } else {
      onPanChange(clampPan(pan.x, pan.y, next));
    }
  };

  const handlePointerLeave = () => {
    setParallax({ x: 0, y: 0 });
    setLightPos({ x: 50, y: 38 });
  };

  const translateX = pan.x + (motionEnabled ? parallax.x * (1 / zoom) : 0);
  const translateY = pan.y + (motionEnabled ? parallax.y * (1 / zoom) : 0);

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={handlePointerLeave}
      onWheel={handleWheel}
      onDoubleClick={onResetFraming}
      className={`relative flex h-full w-full select-none items-center justify-center overflow-hidden bg-[#F3ECE4] touch-none ${
        zoom > 1.01
          ? isDragging
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : isDragging
          ? 'cursor-grabbing'
          : 'cursor-ew-resize'
      }`}
      aria-label="Interactive character turnaround stage"
    >
      {/* Subtle warm studio lighting drift matching reference backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: motionEnabled
            ? `radial-gradient(ellipse 64% 72% at ${lightPos.x}% ${lightPos.y}%, rgba(255, 250, 244, 0.72) 0%, rgba(243, 236, 228, 0) 68%), radial-gradient(ellipse 95% 95% at 50% 50%, rgba(243, 236, 228, 0) 54%, rgba(214, 198, 184, 0.42) 100%)`
            : `radial-gradient(ellipse 68% 76% at 50% 42%, rgba(255, 250, 244, 0.65) 0%, rgba(243, 236, 228, 0) 70%), radial-gradient(ellipse 95% 95% at 50% 50%, rgba(243, 236, 228, 0) 56%, rgba(214, 198, 184, 0.38) 100%)`,
        }}
      />

      {/* Zoom + Pan + Parallax wrapper */}
      <div
        className="relative flex h-full w-full items-center justify-center will-change-transform"
        style={{
          transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${zoom})`,
          transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className={`relative h-[86vh] max-h-[860px] w-auto aspect-[3/4] max-w-[92vw] ${
            motionEnabled && zoom <= 1.02 ? 'character-breathe' : ''
          }`}
        >
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentMeta.id}
              custom={direction}
              initial={{ opacity: 0, x: direction >= 0 ? 22 : -22, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction >= 0 ? -22 : 22, scale: 0.985 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="plate-edge-fade relative h-full w-full"
            >
              {failedSrcs[currentMeta.imageSrc] ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#EBE1D6] p-8 text-center">
                  <span className="font-display text-lg font-semibold text-[#1C1618]">
                    {currentMeta.label}
                  </span>
                  <span className="mt-1 text-sm text-[#6B5D55]">
                    Image preview unavailable
                  </span>
                </div>
              ) : (
                <Image
                  src={currentMeta.imageSrc}
                  alt={currentMeta.alt}
                  fill
                  priority
                  draggable={false}
                  referrerPolicy="no-referrer"
                  sizes="(max-width: 768px) 92vw, 680px"
                  className="pointer-events-none object-contain"
                  style={{ objectPosition: currentMeta.objectPosition }}
                  onError={() =>
                    setFailedSrcs((prev) => ({
                      ...prev,
                      [currentMeta.imageSrc]: true,
                    }))
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Preload remaining angles silently so switching is instant */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
      >
        {CHARACTER_VIEWS.map((view) => (
          <Image
            key={view.id}
            src={view.imageSrc}
            alt=""
            width={16}
            height={21}
            priority
            referrerPolicy="no-referrer"
          />
        ))}
      </div>
    </div>
  );
}
