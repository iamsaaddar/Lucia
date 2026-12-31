'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, RotateCcw } from 'lucide-react';
import Viewport3D, { type ViewportHandle } from './Viewport3D';
import ControlDock, { type DockTab } from './ControlDock';
import {
  cloneOutfit,
  PRESET_OUTFITS,
  sanitizeOutfit,
  STARTER_OUTFIT,
  type CameraPresetId,
  type LightingMood,
  type OutfitConfig,
} from '@/lib/wardrobe';

const STORAGE_SAVED_KEY = 'lucia-studio-saved-outfits-v1';
const STORAGE_ACTIVE_KEY = 'lucia-studio-active-outfit-v1';
const STORAGE_MOOD_KEY = 'lucia-studio-mood-v1';

export default function LuciaStudio() {
  const [currentOutfit, setCurrentOutfit] = useState<OutfitConfig>(() =>
    cloneOutfit(STARTER_OUTFIT)
  );
  const [savedOutfits, setSavedOutfits] = useState<OutfitConfig[]>([]);
  const [mood, setMood] = useState<LightingMood>('golden-hour');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('full');
  const [cameraNonce, setCameraNonce] = useState(0);
  const [idleMotion, setIdleMotion] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('outfits');

  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const viewportRef = useRef<ViewportHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Load saved custom outfits & preferences from localStorage after mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const rawSaved = localStorage.getItem(STORAGE_SAVED_KEY);
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved);
          if (Array.isArray(parsed)) {
            const valid = parsed.map((item) => sanitizeOutfit(item)).slice(0, 24);
            setSavedOutfits(valid);
          }
        }
        const rawActive = localStorage.getItem(STORAGE_ACTIVE_KEY);
        if (rawActive) {
          const parsedActive = sanitizeOutfit(JSON.parse(rawActive));
          setCurrentOutfit(parsedActive);
        }
        const rawMood = localStorage.getItem(STORAGE_MOOD_KEY);
        if (
          rawMood === 'golden-hour' ||
          rawMood === 'coral-dusk' ||
          rawMood === 'studio-clean' ||
          rawMood === 'ocean-night'
        ) {
          setMood(rawMood);
        }
      } catch {
        // Ignore malformed storage entries
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Persist active outfit & mood
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(currentOutfit));
    } catch {
      // Ignore storage quota errors
    }
  }, [currentOutfit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MOOD_KEY, mood);
    } catch {
      // Ignore storage quota errors
    }
  }, [mood]);

  const persistSaved = useCallback((next: OutfitConfig[]) => {
    setSavedOutfits(next);
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Keyboard shortcuts: H toggles dock, R resets camera view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        setCameraPreset('full');
        setCameraNonce((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectOutfit = useCallback(
    (look: OutfitConfig) => {
      setCurrentOutfit(cloneOutfit(look));
      if (look.moodSuggestion) {
        setMood(look.moodSuggestion);
      }
      setAiError(null);
      showToast(`Equipped ${look.name}`);
    },
    [showToast]
  );

  const handleUpdateOutfit = useCallback((updater: (prev: OutfitConfig) => OutfitConfig) => {
    setCurrentOutfit((prev) => updater(prev));
  }, []);

  const handleSaveLook = useCallback(() => {
    const count = savedOutfits.filter((o) => o.source === 'custom').length + 1;
    const saved: OutfitConfig = {
      ...cloneOutfit(currentOutfit),
      id: `custom-${Date.now()}`,
      name:
        currentOutfit.source === 'custom' && !currentOutfit.name.startsWith('Saved Look')
          ? `Saved Look ${count}`
          : `${currentOutfit.name} Edit`,
      source: 'custom',
      createdAt: Date.now(),
    };
    persistSaved([saved, ...savedOutfits].slice(0, 24));
    setCurrentOutfit(saved);
    showToast(`Saved "${saved.name}" to your wardrobe`);
  }, [currentOutfit, persistSaved, savedOutfits, showToast]);

  const handleDeleteSaved = useCallback(
    (id: string) => {
      const next = savedOutfits.filter((o) => o.id !== id);
      persistSaved(next);
      if (currentOutfit.id === id) {
        setCurrentOutfit(cloneOutfit(STARTER_OUTFIT));
      }
      showToast('Removed saved outfit');
    },
    [currentOutfit.id, persistSaved, savedOutfits, showToast]
  );

  const handleResetStarter = useCallback(() => {
    setCurrentOutfit(cloneOutfit(STARTER_OUTFIT));
    setMood('golden-hour');
    setCameraPreset('full');
    setCameraNonce((n) => n + 1);
    setAiError(null);
    showToast(`Reset to ${STARTER_OUTFIT.name}`);
  }, [showToast]);

  const handleCameraChange = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraNonce((n) => n + 1);
  }, []);

  const handleExportPng = useCallback(() => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) {
      showToast('Unable to export snapshot');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `lucia-${currentOutfit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Snapshot saved as PNG');
  }, [currentOutfit.name, showToast]);

  const handleGenerateAiOutfit = useCallback(
    async (promptText: string) => {
      setIsGenerating(true);
      setAiError(null);
      try {
        const res = await fetch('/api/outfits/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: promptText, currentOutfit }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not generate outfit. Please try again.');
        }
        const newOutfit = sanitizeOutfit(data.outfit);
        setCurrentOutfit(newOutfit);
        if (newOutfit.moodSuggestion) {
          setMood(newOutfit.moodSuggestion);
        }
        persistSaved([newOutfit, ...savedOutfits].slice(0, 24));
        setActiveTab('outfits');
        showToast(`Dressed in "${newOutfit.name}"`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to generate outfit.';
        setAiError(message);
      } finally {
        setIsGenerating(false);
      }
    },
    [currentOutfit, persistSaved, savedOutfits, showToast]
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#181215]">
      {/* Full-screen unobstructed 3D viewport */}
      <Viewport3D
        outfit={currentOutfit}
        mood={mood}
        cameraPreset={cameraPreset}
        cameraNonce={cameraNonce}
        idleMotion={idleMotion}
        onReady={(handle) => {
          viewportRef.current = handle;
        }}
      />

      {/* Minimal Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-8 px-6 py-4">
        <span className="font-display text-lg font-semibold tracking-tight text-[#FAF4F0] whitespace-nowrap shrink-0">
          Lucia Studio
        </span>

        <div className="hidden md:flex items-center gap-2 text-xs text-[#E9DFD9]/85 whitespace-nowrap shrink-0">
          <span>{currentOutfit.name}</span>
          <span aria-hidden="true" className="text-[#FFE0C6]/35">
            ·
          </span>
          <span className="text-[#CFC3BD]">Drag to rotate · Scroll to zoom</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleCameraChange('full')}
            className="flex items-center gap-1.5 border border-[#FFE0C6]/16 bg-[#181215]/78 px-3 py-1.5 text-xs font-medium text-[#FAF4F0] transition-colors hover:border-[#E8785A] whitespace-nowrap shrink-0 cursor-pointer"
            title="Reset camera (R)"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#F2A679]" />
            <span>Center</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="flex items-center gap-1.5 border border-[#FFE0C6]/16 bg-[#181215]/78 px-3 py-1.5 text-xs font-medium text-[#FAF4F0] transition-colors hover:border-[#E8785A] whitespace-nowrap shrink-0 cursor-pointer"
            title="Export PNG snapshot"
          >
            <Camera className="h-3.5 w-3.5 text-[#F2A679]" />
            <span className="hidden sm:inline">Snapshot</span>
          </button>
        </div>
      </header>

      {/* Brief toast feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2 border border-[#FFE0C6]/22 bg-[#181215]/92 px-4 py-1.5 text-xs font-medium text-[#FAF4F0] whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible Bottom Wardrobe Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((p) => !p)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        currentOutfit={currentOutfit}
        starterOutfit={STARTER_OUTFIT}
        presetOutfits={PRESET_OUTFITS}
        savedOutfits={savedOutfits}
        onSelectOutfit={handleSelectOutfit}
        onUpdateOutfit={handleUpdateOutfit}
        onSaveLook={handleSaveLook}
        onDeleteSaved={handleDeleteSaved}
        onResetStarter={handleResetStarter}
        mood={mood}
        onMoodChange={setMood}
        cameraPreset={cameraPreset}
        onCameraChange={handleCameraChange}
        idleMotion={idleMotion}
        onToggleIdle={() => setIdleMotion((m) => !m)}
        onExportPng={handleExportPng}
        onGenerateAiOutfit={handleGenerateAiOutfit}
        isGenerating={isGenerating}
        aiError={aiError}
      />
    </main>
  );
}
