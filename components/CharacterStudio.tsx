'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Eye,
  EyeOff,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Wind,
} from 'lucide-react';
import CharacterStage from './CharacterStage';
import ReferenceCompareModal from './ReferenceCompareModal';
import {
  CHARACTER_VIEWS,
  type CharacterViewId,
} from '@/lib/character';

export default function CharacterStudio() {
  const [activeView, setActiveView] = useState<CharacterViewId>('front');
  const [direction, setDirection] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [hudVisible, setHudVisible] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);

  const currentIndex = CHARACTER_VIEWS.findIndex((v) => v.id === activeView);
  const currentMeta = CHARACTER_VIEWS[currentIndex] ?? CHARACTER_VIEWS[0];

  const handleSelectView = useCallback(
    (nextId: CharacterViewId, explicitDir?: number) => {
      if (nextId === activeView) return;
      const nextIdx = CHARACTER_VIEWS.findIndex((v) => v.id === nextId);
      const dir =
        explicitDir !== undefined
          ? explicitDir
          : nextIdx >= currentIndex
          ? 1
          : -1;
      setDirection(dir);
      setActiveView(nextId);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    },
    [activeView, currentIndex]
  );

  const handleResetFraming = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const stepZoom = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(2.6, Number((prev + delta).toFixed(2))));
      if (next <= 1.01) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && compareOpen) {
        setCompareOpen(false);
        return;
      }
      if (compareOpen) return;

      if (e.key === '1') handleSelectView('front');
      else if (e.key === '2') handleSelectView('side');
      else if (e.key === '3') handleSelectView('back');
      else if (e.key === '4') handleSelectView('portrait');
      else if (e.key === 'ArrowRight') {
        const nextIdx = (currentIndex + 1) % CHARACTER_VIEWS.length;
        handleSelectView(CHARACTER_VIEWS[nextIdx].id, 1);
      } else if (e.key === 'ArrowLeft') {
        const prevIdx =
          (currentIndex - 1 + CHARACTER_VIEWS.length) % CHARACTER_VIEWS.length;
        handleSelectView(CHARACTER_VIEWS[prevIdx].id, -1);
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetFraming();
      } else if (e.key === 'h' || e.key === 'H') {
        setHudVisible((v) => !v);
      } else if (e.key === 'c' || e.key === 'C') {
        setCompareOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareOpen, currentIndex, handleResetFraming, handleSelectView]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#F3ECE4]">
      {/* Unobstructed 2.5D Character Turnaround Stage */}
      <CharacterStage
        activeView={activeView}
        direction={direction}
        zoom={zoom}
        pan={pan}
        motionEnabled={motionEnabled}
        onSelectView={handleSelectView}
        onZoomChange={setZoom}
        onPanChange={setPan}
        onResetFraming={handleResetFraming}
      />

      {/* Minimal Top Bar */}
      <AnimatePresence>
        {hudVisible && (
          <motion.header
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-8 px-6 py-4"
          >
            <span className="font-display text-lg font-semibold tracking-tight text-[#1C1618] whitespace-nowrap shrink-0">
              Lucia
            </span>

            <div className="hidden md:flex items-center gap-2 text-xs text-[#5C4F48] whitespace-nowrap shrink-0">
              <span className="font-mono tabular-nums text-[#1C1618]">
                {currentMeta.indexLabel} / 04
              </span>
              <span aria-hidden="true" className="text-[#1C1618]/25">
                ·
              </span>
              <span className="font-medium text-[#1C1618]">
                {currentMeta.label}
              </span>
              <span aria-hidden="true" className="text-[#1C1618]/25">
                ·
              </span>
              <span>Drag to turn · Scroll to zoom</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="flex items-center gap-1.5 border border-[#1C1618]/14 bg-[#FAF6F1]/90 px-3 py-1.5 text-xs font-medium text-[#1C1618] transition-colors hover:border-[#D96B4B] hover:text-[#B84E32] whitespace-nowrap shrink-0 cursor-pointer"
                title="Compare with original reference (C)"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Compare</span>
              </button>
              <button
                type="button"
                onClick={handleResetFraming}
                disabled={zoom <= 1.01 && pan.x === 0 && pan.y === 0}
                className="flex items-center gap-1.5 border border-[#1C1618]/14 bg-[#FAF6F1]/90 px-3 py-1.5 text-xs font-medium text-[#1C1618] transition-colors hover:border-[#1C1618]/40 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                title="Reset zoom & pan (R)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Bottom Turnaround Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-4">
        <AnimatePresence mode="wait">
          {hudVisible ? (
            <motion.nav
              key="dock-open"
              aria-label="Character turnaround angles"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 border border-[#1C1618]/14 bg-[#1C1618]/94 px-3 py-2 text-[#FAF4F0] shadow-xl sm:flex-nowrap sm:gap-3"
            >
              {/* 4 Angle Tabs */}
              <div className="flex items-center gap-1">
                {CHARACTER_VIEWS.map((view) => {
                  const active = view.id === activeView;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => handleSelectView(view.id)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#D96B4B] text-[#FAF4F0]'
                          : 'text-[#D6C9C2] hover:bg-white/10 hover:text-[#FAF4F0]'
                      }`}
                    >
                      {view.shortLabel}
                    </button>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="hidden h-5 w-px bg-white/15 sm:block"
              />

              {/* Zoom controls */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepZoom(-0.25)}
                  disabled={zoom <= 1}
                  aria-label="Zoom out"
                  className="p-1.5 text-[#D6C9C2] transition-colors hover:bg-white/10 hover:text-[#FAF4F0] disabled:opacity-35 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-11 text-center font-mono text-[11px] tabular-nums text-[#E9DFD9]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => stepZoom(0.25)}
                  disabled={zoom >= 2.6}
                  aria-label="Zoom in"
                  className="p-1.5 text-[#D6C9C2] transition-colors hover:bg-white/10 hover:text-[#FAF4F0] disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-5 w-px bg-white/15 sm:block"
              />

              {/* Motion & Hide UI toggles */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMotionEnabled((m) => !m)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    motionEnabled
                      ? 'text-[#F2B5A0] hover:bg-white/10'
                      : 'text-[#A69890] hover:bg-white/10 hover:text-[#FAF4F0]'
                  }`}
                  title="Toggle breathing & parallax motion"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {motionEnabled ? 'Motion' : 'Still'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setHudVisible(false)}
                  aria-label="Hide interface"
                  title="Hide controls (H)"
                  className="p-1.5 text-[#D6C9C2] transition-colors hover:bg-white/10 hover:text-[#FAF4F0] cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.nav>
          ) : (
            <motion.button
              key="dock-hidden"
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.16 }}
              onClick={() => setHudVisible(true)}
              className="pointer-events-auto flex items-center gap-1.5 border border-[#1C1618]/18 bg-[#1C1618]/90 px-3 py-1.5 text-xs font-medium text-[#FAF4F0] shadow-lg transition-colors hover:bg-[#1C1618] cursor-pointer"
              title="Show controls (H)"
            >
              <Eye className="h-3.5 w-3.5 text-[#D96B4B]" />
              <span>Show Controls</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Reference Comparison Overlay */}
      <ReferenceCompareModal
        open={compareOpen}
        activeView={activeView}
        onClose={() => setCompareOpen(false)}
      />
    </main>
  );
}
