'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { MoveHorizontal } from 'lucide-react';
import {
  CHARACTER_VIEWS,
  TURNAROUND_ORDER,
  type CharacterViewId,
} from '@/lib/character';
import {
  FILM_TONES,
  STUDIO_MOODS,
  WARDROBE_OUTFITS,
  type FilmToneId,
  type OutfitId,
  type StudioMoodId,
} from '@/lib/wardrobeCatalog';

interface WardrobeStageProps {
  activeOutfitId: OutfitId;
  compareMode: boolean;
  compareOutfitId: OutfitId;
  activeView: CharacterViewId;
  direction: number;
  moodId: StudioMoodId;
  filmTone: FilmToneId;
  zoom: number;
  pan: { x: number; y: number };
  motionEnabled: boolean;
  onSelectView: (view: CharacterViewId, dir?: number) => void;
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (nextPan: { x: number; y: number }) => void;
  onResetFraming: () => void;
}

export default function WardrobeStage({
  activeOutfitId,
  compareMode,
  compareOutfitId,
  activeView,
  direction,
  moodId,
  filmTone,
  zoom,
  pan,
  motionEnabled,
  onSelectView,
  onZoomChange,
  onPanChange,
  onResetFraming,
}: WardrobeStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    mode: 'scrub' | 'pan' | 'split';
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

  const [splitPercent, setSplitPercent] = useState(50);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const activeOutfit =
    WARDROBE_OUTFITS.find((o) => o.id === activeOutfitId) ?? WARDROBE_OUTFITS[0];
  const compareOutfit =
    WARDROBE_OUTFITS.find((o) => o.id === compareOutfitId) ?? WARDROBE_OUTFITS[1];
  const mood = STUDIO_MOODS.find((m) => m.id === moodId) ?? STUDIO_MOODS[0];
  const tone = FILM_TONES.find((t) => t.id === filmTone) ?? FILM_TONES[0];

  const isMultiAngleActive = !compareMode && activeOutfit.hasMultiAngle;
  const activeViewMeta =
    CHARACTER_VIEWS.find((v) => v.id === activeView) ?? CHARACTER_VIEWS[0];
  const activeImageSrc = isMultiAngleActive
    ? activeViewMeta.imageSrc
    : activeOutfit.imageSrc;
  const activeAlt = isMultiAngleActive
    ? activeViewMeta.alt
    : `Lucia wearing ${activeOutfit.name}`;

  const clampPan = (x: number, y: number, currentZoom: number) => {
    const maxOffset = Math.max(0, (currentZoom - 1) * 240);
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect && motionEnabled && !dragRef.current.active && !compareMode) {
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      setParallax({
        x: (nx - 0.5) * -12,
        y: (ny - 0.5) * -7,
      });
    }

    if (!dragRef.current.active) return;

    if (dragRef.current.mode === 'split') {
      updateSplitFromClientX(e.clientX);
      return;
    }

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    if (dragRef.current.mode === 'pan') {
      onPanChange(
        clampPan(dragRef.current.origPanX + dx, dragRef.current.origPanY + dy, zoom)
      );
      return;
    }

    // Horizontal turnaround scrub only on multi-angle starter set at zoom === 1
    if (isMultiAngleActive && !dragRef.current.didScrub && Math.abs(dx) > 58) {
      const idx = TURNAROUND_ORDER.indexOf(activeView);
      const safeIdx = idx === -1 ? 0 : idx;
      const step = dx < 0 ? 1 : -1;
      const nextIdx = (safeIdx + step + TURNAROUND_ORDER.length) % TURNAROUND_ORDER.length;
      dragRef.current.didScrub = true;
      dragRef.current.startX = e.clientX;
      onSelectView(TURNAROUND_ORDER[nextIdx], step);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (compareMode) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      dragRef.current = {
        active: true,
        mode: 'split',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
        didScrub: false,
      };
      updateSplitFromClientX(e.clientX);
      return;
    }

    if (zoom <= 1.01 && !isMultiAngleActive) return;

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
    if (compareMode) return;
    const delta = e.deltaY > 0 ? -0.18 : 0.18;
    const next = Math.max(1, Math.min(2.6, Number((zoom + delta).toFixed(2))));
    onZoomChange(next);
    if (next <= 1.01) {
      onPanChange({ x: 0, y: 0 });
    } else {
      onPanChange(clampPan(pan.x, pan.y, next));
    }
  };

  const translateX =
    compareMode ? 0 : pan.x + (motionEnabled ? parallax.x * (1 / zoom) : 0);
  const translateY =
    compareMode ? 0 : pan.y + (motionEnabled ? parallax.y * (1 / zoom) : 0);

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
      onWheel={handleWheel}
      onDoubleClick={() => {
        if (!compareMode) onResetFraming();
      }}
      className={`relative flex h-full w-full select-none items-center justify-center overflow-hidden transition-colors duration-300 touch-none ${
        compareMode
          ? 'cursor-ew-resize'
          : zoom > 1.01
          ? isDragging
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : isMultiAngleActive
          ? 'cursor-ew-resize'
          : 'cursor-default'
      }`}
      style={{ backgroundColor: mood.baseHex }}
      aria-label="Interactive Lucia wardrobe stage"
    >
      {/* Dynamic Studio Lighting Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ background: mood.glowGradient }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ background: mood.vignetteGradient }}
      />

      {/* Character Presentation Layer */}
      <div
        className="relative flex h-full w-full items-center justify-center will-change-transform"
        style={{
          transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${
            compareMode ? 1 : zoom
          })`,
          transition: isDragging
            ? 'none'
            : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          ref={frameRef}
          className={`relative h-[83vh] max-h-[840px] w-auto aspect-[3/4] max-w-[92vw] ${
            !compareMode && motionEnabled && zoom <= 1.02 ? 'character-breathe' : ''
          }`}
        >
          {compareMode ? (
            <div className="plate-edge-fade relative h-full w-full overflow-hidden">
              {/* Right Layer: Compare Outfit */}
              <div className="absolute inset-0">
                <Image
                  src={compareOutfit.imageSrc}
                  alt={`Lucia wearing ${compareOutfit.name}`}
                  fill
                  priority
                  draggable={false}
                  referrerPolicy="no-referrer"
                  sizes="(max-width: 768px) 92vw, 680px"
                  className="pointer-events-none object-contain"
                  style={{ filter: tone.filter }}
                />
              </div>

              {/* Left Layer: Active Outfit clipped to slider */}
              <div
                className="absolute inset-0"
                style={{
                  clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                }}
              >
                <Image
                  src={activeOutfit.imageSrc}
                  alt={`Lucia wearing ${activeOutfit.name}`}
                  fill
                  priority
                  draggable={false}
                  referrerPolicy="no-referrer"
                  sizes="(max-width: 768px) 92vw, 680px"
                  className="pointer-events-none object-contain"
                  style={{ filter: tone.filter }}
                />
              </div>

              {/* Split divider line & handle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-[#1C1618]/80 shadow-sm"
                style={{ left: `${splitPercent}%` }}
              >
                <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-[#1C1618] text-[#FAF4F0] shadow-lg">
                  <MoveHorizontal className="h-4 w-4" />
                </div>
              </div>

              {/* Clean side labels */}
              <span className="pointer-events-none absolute left-3 top-3 bg-[#1C1618]/82 px-2.5 py-1 text-[11px] font-medium text-[#FAF4F0]">
                {activeOutfit.name}
              </span>
              <span className="pointer-events-none absolute right-3 top-3 bg-[#1C1618]/82 px-2.5 py-1 text-[11px] font-medium text-[#FAF4F0]">
                {compareOutfit.name}
              </span>
            </div>
          ) : (
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={`${activeOutfit.id}-${isMultiAngleActive ? activeView : 'front'}`}
                custom={direction}
                initial={{
                  opacity: 0,
                  x: isMultiAngleActive ? (direction >= 0 ? 18 : -18) : 0,
                  scale: 0.992,
                }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  x: isMultiAngleActive ? (direction >= 0 ? -18 : 18) : 0,
                  scale: 0.992,
                }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="plate-edge-fade relative h-full w-full"
              >
                <Image
                  src={activeImageSrc}
                  alt={activeAlt}
                  fill
                  priority
                  draggable={false}
                  referrerPolicy="no-referrer"
                  sizes="(max-width: 768px) 92vw, 680px"
                  className="pointer-events-none object-contain transition-[filter] duration-200"
                  style={{
                    objectPosition: isMultiAngleActive
                      ? activeViewMeta.objectPosition
                      : '50% 48%',
                    filter: tone.filter,
                  }}
                />
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Subtle mood tint veil (outer atmosphere integration) */}
      {mood.tintOverlay && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 transition-colors duration-300"
          style={{ backgroundColor: mood.tintOverlay, mixBlendMode: 'multiply' }}
        />
      )}

      {/* Preload all wardrobe outfits & base angles silently for instant swapping */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
      >
        {WARDROBE_OUTFITS.map((item) => (
          <Image
            key={item.id}
            src={item.imageSrc}
            alt=""
            width={16}
            height={21}
            priority
            referrerPolicy="no-referrer"
          />
        ))}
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
