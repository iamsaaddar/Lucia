'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Columns2,
  Download,
  Layers,
  Minus,
  Plus,
} from 'lucide-react';
import WardrobeStage from './WardrobeStage';
import WardrobeDock, { type WardrobeTab } from './WardrobeDock';
import ReferenceCompareModal from './ReferenceCompareModal';
import {
  CHARACTER_VIEWS,
  type CharacterViewId,
} from '@/lib/character';
import {
  WARDROBE_OUTFITS,
  type FilmToneId,
  type OutfitId,
  type StudioMoodId,
} from '@/lib/wardrobeCatalog';

const STORAGE_FAV_KEY = 'lucia-wardrobe-favorites-v1';
const STORAGE_OUTFIT_KEY = 'lucia-wardrobe-outfit-v1';
const STORAGE_MOOD_KEY = 'lucia-wardrobe-mood-v1';

export default function CharacterStudio() {
  const [activeOutfitId, setActiveOutfitId] =
    useState<OutfitId>('starter-tank-denim');
  const [compareMode, setCompareMode] = useState(false);
  const [compareOutfitId, setCompareOutfitId] =
    useState<OutfitId>('vice-sunset');
  const [favorites, setFavorites] = useState<OutfitId[]>([]);

  const [activeView, setActiveView] = useState<CharacterViewId>('front');
  const [direction, setDirection] = useState(1);
  const [moodId, setMoodId] = useState<StudioMoodId>('studio-ivory');
  const [filmTone, setFilmTone] = useState<FilmToneId>('natural');

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<WardrobeTab>('wardrobe');
  const [refModalOpen, setRefModalOpen] = useState(false);

  const [isStyling, setIsStyling] = useState(false);
  const [stylistError, setStylistError] = useState<string | null>(null);
  const [stylistNote, setStylistNote] = useState<{
    headline: string;
    note: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Hydrate favorites & preferences cleanly after mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const rawFav = localStorage.getItem(STORAGE_FAV_KEY);
        if (rawFav) {
          const parsed = JSON.parse(rawFav);
          if (Array.isArray(parsed)) {
            const validIds = new Set(WARDROBE_OUTFITS.map((o) => o.id));
            setFavorites(parsed.filter((v): v is OutfitId => validIds.has(v)));
          }
        }
        const rawOutfit = localStorage.getItem(STORAGE_OUTFIT_KEY);
        if (
          rawOutfit &&
          WARDROBE_OUTFITS.some((o) => o.id === rawOutfit)
        ) {
          setActiveOutfitId(rawOutfit as OutfitId);
        }
        const rawMood = localStorage.getItem(STORAGE_MOOD_KEY);
        if (
          rawMood === 'studio-ivory' ||
          rawMood === 'golden-hour' ||
          rawMood === 'coral-dusk' ||
          rawMood === 'cool-slate'
        ) {
          setMoodId(rawMood);
        }
      } catch {
        // Ignore storage read errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_OUTFIT_KEY, activeOutfitId);
    } catch {
      // Ignore quota errors
    }
  }, [activeOutfitId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MOOD_KEY, moodId);
    } catch {
      // Ignore quota errors
    }
  }, [moodId]);

  const activeOutfit =
    WARDROBE_OUTFITS.find((o) => o.id === activeOutfitId) ?? WARDROBE_OUTFITS[0];

  const handleSelectOutfit = useCallback(
    (id: OutfitId) => {
      const next = WARDROBE_OUTFITS.find((o) => o.id === id);
      if (!next) return;
      setActiveOutfitId(id);
      if (!compareMode) {
        setMoodId(next.defaultMood);
      }
      if (!next.hasMultiAngle) {
        setActiveView('front');
      }
      setZoom(1);
      setPan({ x: 0, y: 0 });
      showToast(`Wearing ${next.name}`);
    },
    [compareMode, showToast]
  );

  const handleToggleFavorite = useCallback((id: OutfitId) => {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [id, ...prev];
      try {
        localStorage.setItem(STORAGE_FAV_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const handleSelectView = useCallback(
    (nextId: CharacterViewId, explicitDir?: number) => {
      if (nextId === activeView) return;
      const curIdx = CHARACTER_VIEWS.findIndex((v) => v.id === activeView);
      const nextIdx = CHARACTER_VIEWS.findIndex((v) => v.id === nextId);
      setDirection(
        explicitDir !== undefined ? explicitDir : nextIdx >= curIdx ? 1 : -1
      );
      setActiveView(nextId);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    },
    [activeView]
  );

  const handleResetStarter = useCallback(() => {
    setActiveOutfitId('starter-tank-denim');
    setActiveView('front');
    setMoodId('studio-ivory');
    setFilmTone('natural');
    setCompareMode(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setStylistError(null);
    setStylistNote(null);
    showToast('Reset to starter look');
  }, [showToast]);

  const handleResetFraming = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const stepZoom = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(2.6, Number((prev + delta).toFixed(2))));
      if (next <= 1.01) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleDownload = useCallback(() => {
    const src =
      activeOutfit.hasMultiAngle && !compareMode
        ? (CHARACTER_VIEWS.find((v) => v.id === activeView)?.imageSrc ??
          activeOutfit.imageSrc)
        : activeOutfit.imageSrc;
    const link = document.createElement('a');
    link.href = src;
    link.download = `lucia-${activeOutfit.id}-${
      activeOutfit.hasMultiAngle ? activeView : 'front'
    }.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Saved current look image');
  }, [activeOutfit, activeView, compareMode, showToast]);

  const handleAskStylist = useCallback(
    async (promptText: string) => {
      setIsStyling(true);
      setStylistError(null);
      try {
        const res = await fetch('/api/stylist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: promptText, currentOutfitId: activeOutfitId }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not reach stylist.');
        }
        setActiveOutfitId(data.outfitId as OutfitId);
        setMoodId(data.moodId as StudioMoodId);
        setCompareMode(false);
        setActiveView('front');
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setStylistNote({
          headline: data.headline,
          note: data.note,
        });
        const picked = WARDROBE_OUTFITS.find((o) => o.id === data.outfitId);
        if (picked) showToast(`Styled in ${picked.name}`);
      } catch (err) {
        setStylistError(
          err instanceof Error ? err.message : 'Unable to get outfit suggestion.'
        );
      } finally {
        setIsStyling(false);
      }
    },
    [activeOutfitId, showToast]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'Escape' && refModalOpen) {
        setRefModalOpen(false);
        return;
      }
      if (refModalOpen) return;

      if (e.key === 'h' || e.key === 'H') setDockCollapsed((c) => !c);
      else if (e.key === 'r' || e.key === 'R') handleResetFraming();
      else if (e.key === 'c' || e.key === 'C') setRefModalOpen((o) => !o);
      else if (activeOutfit.hasMultiAngle && !compareMode) {
        if (e.key === '1') handleSelectView('front');
        else if (e.key === '2') handleSelectView('side');
        else if (e.key === '3') handleSelectView('back');
        else if (e.key === '4') handleSelectView('portrait');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeOutfit.hasMultiAngle, compareMode, handleResetFraming, handleSelectView, refModalOpen]);

  return (
    <main className="relative h-screen w-screen overflow-hidden">
      {/* Unobstructed Full-Screen Wardrobe Stage */}
      <WardrobeStage
        activeOutfitId={activeOutfitId}
        compareMode={compareMode}
        compareOutfitId={compareOutfitId}
        activeView={activeView}
        direction={direction}
        moodId={moodId}
        filmTone={filmTone}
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
        {!dockCollapsed && (
          <motion.header
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-6 px-6 py-4"
          >
            <span className="font-display text-lg font-semibold tracking-tight text-[#1C1618] whitespace-nowrap shrink-0">
              Lucia Studio
            </span>

            <div className="hidden lg:flex items-center gap-2 text-xs text-[#5C4F48] whitespace-nowrap shrink-0">
              <span className="font-medium text-[#1C1618]">
                {activeOutfit.name}
              </span>
              <span aria-hidden="true" className="text-[#1C1618]/25">
                ·
              </span>
              <span>{activeOutfit.tag}</span>
              {!compareMode && (
                <>
                  <span aria-hidden="true" className="text-[#1C1618]/25">
                    ·
                  </span>
                  <div className="pointer-events-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepZoom(-0.25)}
                      disabled={zoom <= 1}
                      aria-label="Zoom out"
                      className="p-0.5 text-[#5C4F48] hover:text-[#1C1618] disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-10 text-center font-mono text-[11px] tabular-nums text-[#1C1618]">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => stepZoom(0.25)}
                      disabled={zoom >= 2.6}
                      aria-label="Zoom in"
                      className="p-0.5 text-[#5C4F48] hover:text-[#1C1618] disabled:opacity-35 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCompareMode((m) => {
                    const next = !m;
                    if (next && compareOutfitId === activeOutfitId) {
                      const fallback = WARDROBE_OUTFITS.find(
                        (o) => o.id !== activeOutfitId
                      );
                      if (fallback) setCompareOutfitId(fallback.id);
                    }
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                    return next;
                  });
                }}
                className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  compareMode
                    ? 'border-[#D96B4B] bg-[#D96B4B] text-[#FAF4F0]'
                    : 'border-[#1C1618]/14 bg-[#FAF6F1]/90 text-[#1C1618] hover:border-[#D96B4B]'
                }`}
                title="Drag a split slider to compare two outfits"
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>{compareMode ? 'Exit Split' : 'Split'}</span>
              </button>
              <button
                type="button"
                onClick={() => setRefModalOpen(true)}
                className="hidden sm:flex items-center gap-1.5 border border-[#1C1618]/14 bg-[#FAF6F1]/90 px-3 py-1.5 text-xs font-medium text-[#1C1618] transition-colors hover:border-[#1C1618]/40 whitespace-nowrap shrink-0 cursor-pointer"
                title="Compare with original reference sheet (C)"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Ref</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 border border-[#1C1618]/14 bg-[#FAF6F1]/90 px-3 py-1.5 text-xs font-medium text-[#1C1618] transition-colors hover:border-[#1C1618]/40 whitespace-nowrap shrink-0 cursor-pointer"
                title="Download current outfit image"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Save</span>
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2 border border-[#1C1618]/14 bg-[#1C1618]/92 px-3.5 py-1.5 text-xs font-medium text-[#FAF4F0] whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible Wardrobe Dock */}
      <WardrobeDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeOutfit={activeOutfit}
        favorites={favorites}
        onSelectOutfit={handleSelectOutfit}
        onToggleFavorite={handleToggleFavorite}
        onResetStarter={handleResetStarter}
        compareMode={compareMode}
        compareOutfitId={compareOutfitId}
        onSelectCompareOutfit={setCompareOutfitId}
        activeView={activeView}
        onSelectView={handleSelectView}
        moodId={moodId}
        onMoodChange={setMoodId}
        filmTone={filmTone}
        onFilmToneChange={setFilmTone}
        motionEnabled={motionEnabled}
        onToggleMotion={() => setMotionEnabled((m) => !m)}
        onAskStylist={handleAskStylist}
        isStyling={isStyling}
        stylistError={stylistError}
        stylistNote={stylistNote}
      />

      {/* Original Reference Sheet Modal */}
      <ReferenceCompareModal
        open={refModalOpen}
        activeView={activeView}
        onClose={() => setRefModalOpen(false)}
      />
    </main>
  );
}
