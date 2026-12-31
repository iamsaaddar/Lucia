'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Shirt } from 'lucide-react';
import ModelStage from './ModelStage';
import TopsSidebar from './TopsSidebar';
import {
  ALL_PLATES,
  TOPS_CATALOG,
  getPlateById,
  type TopId,
} from '@/lib/topsCatalog';

const STORAGE_TOP_KEY = 'lucia-fitting-top-v1';

export default function LuciaFittingStudio() {
  const [activeTopId, setActiveTopId] = useState<TopId>('base');
  const [compareBase, setCompareBase] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  // Restore last selected top smoothly after mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(STORAGE_TOP_KEY);
        if (saved && ALL_PLATES.some((p) => p.id === saved)) {
          setActiveTopId(saved as TopId);
        }
      } catch {
        // Ignore storage access errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TOP_KEY, activeTopId);
    } catch {
      // Ignore storage quota errors
    }
  }, [activeTopId]);

  const activePlate = getPlateById(activeTopId);

  const handleSelectTop = useCallback(
    (id: TopId) => {
      setActiveTopId(id);
      if (id === 'base') {
        setCompareBase(false);
      }
      const next = getPlateById(id);
      showToast(id === 'base' ? 'Default base model' : `Put on ${next.name}`);
    },
    [showToast]
  );

  const handleToggleCompare = useCallback(() => {
    if (activeTopId === 'base') return;
    setCompareBase((prev) => {
      const next = !prev;
      if (next) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, [activeTopId]);

  const handleResetFraming = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleDownload = useCallback(() => {
    const link = document.createElement('a');
    link.href = activePlate.imageSrc;
    link.download = `lucia-${activePlate.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Saved current look');
  }, [activePlate, showToast]);

  // Clean keyboard shortcuts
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
      if (e.key === '0') handleSelectTop('base');
      else if (e.key === '1' && TOPS_CATALOG[0]) handleSelectTop(TOPS_CATALOG[0].id);
      else if (e.key === '2' && TOPS_CATALOG[1]) handleSelectTop(TOPS_CATALOG[1].id);
      else if (e.key === '3' && TOPS_CATALOG[2]) handleSelectTop(TOPS_CATALOG[2].id);
      else if (e.key === '4' && TOPS_CATALOG[3]) handleSelectTop(TOPS_CATALOG[3].id);
      else if (e.key === 'r' || e.key === 'R') handleResetFraming();
      else if (e.key === 'c' || e.key === 'C') handleToggleCompare();
      else if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setCompareBase(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetFraming, handleSelectTop, handleToggleCompare]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F0EBE1] text-[#141416]">
      {/* Clean 3-Zone Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[#E3E1DC] bg-white px-5 lg:px-6">
        <span className="font-display text-lg font-semibold tracking-tight text-[#141416] whitespace-nowrap shrink-0">
          Lucia Studio
        </span>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#6B6B70] whitespace-nowrap shrink-0">
          <span className="font-medium text-[#141416]">{activePlate.name}</span>
          <span aria-hidden="true" className="text-[#141416]/25">
            ·
          </span>
          <span>{activePlate.category}</span>
          <span aria-hidden="true" className="text-[#141416]/25">
            ·
          </span>
          <span>{activePlate.fit}</span>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-1.5 bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2C2C30] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Save Look</span>
        </button>
      </header>

      {/* Main Split Workspace: Full-Height Stage + Right Tops Menu */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <ModelStage
          activeTopId={activeTopId}
          compareBase={compareBase}
          onToggleCompare={handleToggleCompare}
          zoom={zoom}
          pan={pan}
          onZoomChange={setZoom}
          onPanChange={setPan}
          onResetFraming={handleResetFraming}
        />

        <TopsSidebar
          activeTopId={activeTopId}
          onSelectTop={handleSelectTop}
          compareBase={compareBase}
          onToggleCompare={handleToggleCompare}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Mobile quick drawer trigger (bottom-right) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="fixed bottom-4 right-4 z-20 flex items-center gap-2 bg-[#141416] px-4 py-2.5 text-xs font-medium text-white shadow-md lg:hidden whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Shirt className="h-4 w-4" />
          <span>Tops</span>
        </button>

        {/* Subtle Transient Feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.14 }}
              className="pointer-events-none fixed left-1/2 top-[70px] z-30 -translate-x-1/2 bg-[#141416]/90 px-3.5 py-1.5 text-xs font-medium text-white whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
