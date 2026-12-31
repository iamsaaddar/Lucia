'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Download, Layers } from 'lucide-react';
import LayerCanvasStage from './LayerCanvasStage';
import WardrobePanel, { type SidebarTab } from './WardrobePanel';
import {
  BUILTIN_LAYERS,
  CANVAS_SIZE,
  DEFAULT_WARDROBE_STATE,
  buildRandomWardrobe,
  resolveLayerStack,
  validateImportedPresetJson,
  type BackdropMode,
  type LayerItem,
  type LayerTransform,
  type SavedPreset,
  type SlotId,
  type TopTuckMode,
  type WardrobeState,
} from '@/lib/layerEngine';
import { exportStackToPngDataUrl } from '@/lib/canvasCompositor';
import {
  deleteCustomLayerItem,
  loadCustomLayerItems,
  loadSavedPresets,
  loadSavedWardrobeState,
  normalizeUploadedPng,
  persistSavedPresets,
  persistWardrobeState,
  saveCustomLayerItem,
} from '@/lib/layerStorage';

export default function LayeredStudio() {
  const [state, setState] = useState<WardrobeState>(DEFAULT_WARDROBE_STATE);
  const [customItems, setCustomItems] = useState<LayerItem[]>([]);
  const [presets, setPresets] = useState<SavedPreset[]>([]);

  const [activeTab, setActiveTab] = useState<SidebarTab>('wardrobe');
  const [selectedSlot, setSelectedSlot] = useState<SlotId>('tops');
  const [backdrop, setBackdrop] = useState<BackdropMode>('chalk');
  const [showAnchors, setShowAnchors] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Hydrate saved state, presets, and IndexedDB custom PNG layers cleanly after mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const savedState = loadSavedWardrobeState();
      if (savedState && savedState.equipped) {
        setState({
          ...DEFAULT_WARDROBE_STATE,
          ...savedState,
          equipped: {
            ...DEFAULT_WARDROBE_STATE.equipped,
            ...savedState.equipped,
          },
          visible: {
            ...DEFAULT_WARDROBE_STATE.visible,
            ...savedState.visible,
          },
          transforms: savedState.transforms ?? {},
        });
      }
      setPresets(loadSavedPresets());
      loadCustomLayerItems()
        .then((items) => setCustomItems(items))
        .catch(() => {});
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    persistWardrobeState(state);
  }, [state]);

  // Close export popover when clicking outside
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointer);
    return () => window.removeEventListener('mousedown', onPointer);
  }, [exportMenuOpen]);

  const allItems = useMemo(
    () => [...BUILTIN_LAYERS, ...customItems],
    [customItems]
  );

  const resolution = useMemo(
    () => resolveLayerStack(state, allItems),
    [state, allItems]
  );

  const visibleCount = resolution.drawStack.filter((e) => e.visible).length;

  const handleEquipItem = useCallback((slot: SlotId, itemId: string | null) => {
    setState((prev) => ({
      ...prev,
      equipped: { ...prev.equipped, [slot]: itemId },
      visible: { ...prev.visible, [slot]: true },
    }));
  }, []);

  const handleToggleVisibility = useCallback((slot: SlotId) => {
    setState((prev) => ({
      ...prev,
      visible: { ...prev.visible, [slot]: prev.visible[slot] === false },
    }));
  }, []);

  const handleTuckModeChange = useCallback(
    (mode: TopTuckMode) => {
      setState((prev) => ({ ...prev, topTuckMode: mode }));
      showToast(mode === 'tuck' ? 'Top tucked inside bottoms' : 'Top draped over bottoms');
    },
    [showToast]
  );

  const handleToggleHairOverride = useCallback(() => {
    setState((prev) => ({
      ...prev,
      allowHairOverride: !prev.allowHairOverride,
    }));
  }, []);

  const handleUpdateTransform = useCallback(
    (slot: SlotId, next: LayerTransform) => {
      setState((prev) => ({
        ...prev,
        transforms: { ...prev.transforms, [slot]: next },
      }));
    },
    []
  );

  const handleUploadPng = useCallback(
    async (slot: SlotId, file: File) => {
      const normalizedDataUrl = await normalizeUploadedPng(file);
      const id = `custom-${slot}-${Date.now()}`;
      const cleanName = file.name
        .replace(/\.(png|webp)$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim()
        .slice(0, 32) || 'Custom Layer';

      const record = {
        id,
        slot,
        name: cleanName,
        swatchHex: '#6B6B70',
        dataUrl: normalizedDataUrl,
        createdAt: new Date().toISOString(),
      };
      await saveCustomLayerItem(record);

      const newItem: LayerItem = {
        id,
        slot,
        name: cleanName,
        source: 'custom',
        assetUrl: normalizedDataUrl,
        swatchHex: '#6B6B70',
        notes: 'Custom uploaded PNG',
      };
      setCustomItems((prev) => [...prev, newItem]);
      setState((prev) => ({
        ...prev,
        equipped: { ...prev.equipped, [slot]: id },
        visible: { ...prev.visible, [slot]: true },
      }));
      showToast(`Added "${cleanName}" to ${slot}`);
    },
    [showToast]
  );

  const handleDeleteCustomItem = useCallback(
    async (item: LayerItem) => {
      await deleteCustomLayerItem(item.id);
      setCustomItems((prev) => prev.filter((c) => c.id !== item.id));
      setState((prev) => ({
        ...prev,
        equipped: {
          ...prev.equipped,
          [item.slot]:
            prev.equipped[item.slot] === item.id
              ? item.slot === 'base-body'
                ? 'base-lucia'
                : null
              : prev.equipped[item.slot],
        },
      }));
      showToast(`Removed ${item.name}`);
    },
    [showToast]
  );

  const handleRandomize = useCallback(() => {
    setState((prev) => buildRandomWardrobe(prev, allItems));
    showToast('Randomized outfit');
  }, [allItems, showToast]);

  const handleResetAll = useCallback(() => {
    setState(DEFAULT_WARDROBE_STATE);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    showToast('Reset to default base');
  }, [showToast]);

  const handleSavePreset = useCallback(
    async (name: string) => {
      const thumb = await exportStackToPngDataUrl(
        resolution.drawStack,
        'transparent',
        160
      );
      const nextPreset: SavedPreset = {
        id: `preset-${Date.now()}`,
        name,
        createdAt: new Date().toISOString(),
        thumbnailDataUrl: thumb,
        state: structuredClone(state),
      };
      setPresets((prev) => {
        const next = [nextPreset, ...prev];
        if (!persistSavedPresets(next)) {
          showToast('Storage full — delete an old preset');
        }
        return next;
      });
      showToast(`Saved "${name}"`);
    },
    [resolution.drawStack, state, showToast]
  );

  const handleLoadPreset = useCallback(
    (preset: SavedPreset) => {
      setState(structuredClone(preset.state));
      showToast(`Loaded "${preset.name}"`);
    },
    [showToast]
  );

  const handleDeletePreset = useCallback(
    (id: string) => {
      setPresets((prev) => {
        const next = prev.filter((p) => p.id !== id);
        persistSavedPresets(next);
        return next;
      });
      showToast('Deleted preset');
    },
    [showToast]
  );

  const handleExportPng = useCallback(
    async (mode: 'transparent' | 'backdrop') => {
      setExportMenuOpen(false);
      const url = await exportStackToPngDataUrl(
        resolution.drawStack,
        mode === 'transparent' ? 'transparent' : backdrop,
        CANVAS_SIZE
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `lucia-layered-${
        mode === 'transparent' ? 'transparent' : backdrop
      }-1024.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast(
        mode === 'transparent'
          ? 'Exported 1024×1024 transparent PNG'
          : 'Exported 1024×1024 PNG'
      );
    },
    [backdrop, resolution.drawStack, showToast]
  );

  const handleExportJson = useCallback(() => {
    const payload = {
      schemaVersion: 1,
      canvasSize: CANVAS_SIZE,
      exportedAt: new Date().toISOString(),
      state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lucia-outfit-preset.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Exported JSON preset');
  }, [state, showToast]);

  const handleImportJson = useCallback(
    async (file: File) => {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('Could not parse JSON file.');
      }
      const result = validateImportedPresetJson(parsed, allItems);
      if ('error' in result) {
        throw new Error(result.error);
      }
      setState(result.state);
      showToast(
        result.missingSlots.length > 0
          ? `Imported (missing: ${result.missingSlots.join(', ')})`
          : 'Imported JSON preset'
      );
    },
    [allItems, showToast]
  );

  const handleResetFraming = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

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
      if (e.key === 'r' || e.key === 'R') handleResetFraming();
      else if (e.key === 'a' || e.key === 'A') setShowAnchors((v) => !v);
      else if (e.key === 't' || e.key === 'T') {
        handleTuckModeChange(state.topTuckMode === 'tuck' ? 'drape' : 'tuck');
      } else if (e.key === 'Escape') {
        setExportMenuOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetFraming, handleTuckModeChange, state.topTuckMode]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#E8E6E1] text-[#141416]">
      {/* Strict 3-Zone Top Bar */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[#E2E0DA] bg-white px-5 lg:px-6">
        <span className="font-display text-lg font-semibold tracking-tight text-[#141416] whitespace-nowrap shrink-0">
          Lucia Studio
        </span>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#6B6B70] whitespace-nowrap shrink-0">
          <span className="font-mono tabular-nums text-[#141416]">
            {CANVAS_SIZE}×{CANVAS_SIZE}
          </span>
          <span aria-hidden="true" className="text-[#141416]/25">
            ·
          </span>
          <span className="tabular-nums">
            {visibleCount} active {visibleCount === 1 ? 'layer' : 'layers'}
          </span>
          {resolution.tuckActive && (
            <>
              <span aria-hidden="true" className="text-[#141416]/25">
                ·
              </span>
              <span className="text-[#141416]">Top tucked</span>
            </>
          )}
        </div>

        <div ref={exportMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setExportMenuOpen((o) => !o)}
            className="flex items-center gap-1.5 bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2A2A2F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export PNG</span>
            <ChevronDown className="h-3 w-3 opacity-80" />
          </button>

          <AnimatePresence>
            {exportMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 mt-1.5 w-52 border border-[#E2E0DA] bg-white p-1 shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => handleExportPng('transparent')}
                  className="flex w-full flex-col items-start px-3 py-2 text-left text-xs hover:bg-[#F3F2EF] cursor-pointer"
                >
                  <span className="font-medium text-[#141416]">
                    Transparent PNG
                  </span>
                  <span className="text-[11px] text-[#6B6B70]">
                    Alpha channel · 1024×1024
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPng('backdrop')}
                  className="flex w-full flex-col items-start px-3 py-2 text-left text-xs hover:bg-[#F3F2EF] cursor-pointer"
                >
                  <span className="font-medium text-[#141416]">
                    With Current Backdrop
                  </span>
                  <span className="text-[11px] text-[#6B6B70]">
                    Flattened studio image
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <LayerCanvasStage
          drawStack={resolution.drawStack}
          backdrop={backdrop}
          onBackdropChange={setBackdrop}
          showAnchors={showAnchors}
          onToggleAnchors={() => setShowAnchors((v) => !v)}
          zoom={zoom}
          pan={pan}
          onZoomChange={setZoom}
          onPanChange={setPan}
          onResetFraming={handleResetFraming}
        />

        <WardrobePanel
          activeTab={activeTab}
          onTabChange={setActiveTab}
          selectedSlot={selectedSlot}
          onSelectSlot={setSelectedSlot}
          state={state}
          allItems={allItems}
          resolution={resolution}
          presets={presets}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onEquipItem={handleEquipItem}
          onToggleVisibility={handleToggleVisibility}
          onTuckModeChange={handleTuckModeChange}
          onToggleHairOverride={handleToggleHairOverride}
          onUpdateTransform={handleUpdateTransform}
          onUploadPng={handleUploadPng}
          onDeleteCustomItem={handleDeleteCustomItem}
          onRandomize={handleRandomize}
          onResetAll={handleResetAll}
          onSavePreset={handleSavePreset}
          onLoadPreset={handleLoadPreset}
          onDeletePreset={handleDeletePreset}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
        />

        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="fixed bottom-4 right-4 z-20 flex items-center gap-2 bg-[#141416] px-4 py-2.5 text-xs font-medium text-white shadow-md lg:hidden whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Layers className="h-4 w-4" />
          <span>Layers</span>
        </button>

        {/* Transient Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14 }}
              className="pointer-events-none fixed left-1/2 top-[70px] z-30 -translate-x-1/2 bg-[#141416]/92 px-3.5 py-1.5 text-xs font-medium text-white whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
