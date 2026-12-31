'use client';

import { useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Layers,
  RotateCcw,
  Shirt,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_TRANSFORM,
  SLOT_DEFINITIONS,
  type LayerItem,
  type LayerTransform,
  type RuleResolution,
  type SavedPreset,
  type SlotId,
  type TopTuckMode,
  type WardrobeState,
} from '@/lib/layerEngine';

export type SidebarTab = 'wardrobe' | 'layers' | 'presets';

interface WardrobePanelProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  selectedSlot: SlotId;
  onSelectSlot: (slot: SlotId) => void;
  state: WardrobeState;
  allItems: LayerItem[];
  resolution: RuleResolution;
  presets: SavedPreset[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onEquipItem: (slot: SlotId, itemId: string | null) => void;
  onToggleVisibility: (slot: SlotId) => void;
  onTuckModeChange: (mode: TopTuckMode) => void;
  onToggleHairOverride: () => void;
  onUpdateTransform: (slot: SlotId, next: LayerTransform) => void;
  onUploadPng: (slot: SlotId, file: File) => Promise<void>;
  onDeleteCustomItem: (item: LayerItem) => Promise<void>;
  onRandomize: () => void;
  onResetAll: () => void;
  onSavePreset: (name: string) => Promise<void>;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => Promise<void>;
}

export default function WardrobePanel({
  activeTab,
  onTabChange,
  selectedSlot,
  onSelectSlot,
  state,
  allItems,
  resolution,
  presets,
  mobileOpen,
  onCloseMobile,
  onEquipItem,
  onToggleVisibility,
  onTuckModeChange,
  onToggleHairOverride,
  onUpdateTransform,
  onUploadPng,
  onDeleteCustomItem,
  onRandomize,
  onResetAll,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onExportJson,
  onImportJson,
}: WardrobePanelProps) {
  const pngInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const [presetName, setPresetName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const currentSlotDef =
    SLOT_DEFINITIONS.find((s) => s.id === selectedSlot) ?? SLOT_DEFINITIONS[4];
  const slotItems = allItems.filter((item) => item.slot === selectedSlot);
  const equippedId = state.equipped[selectedSlot] ?? null;
  const activeTransform = state.transforms[selectedSlot] ?? DEFAULT_TRANSFORM;

  const handlePngFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      await onUploadPng(selectedSlot, file);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load PNG file.'
      );
    }
  };

  const handleJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setJsonError(null);
    try {
      await onImportJson(file);
    } catch (err) {
      setJsonError(
        err instanceof Error ? err.message : 'Invalid preset JSON file.'
      );
    }
  };

  const handlePresetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = presetName.trim();
    if (!cleaned || isSaving) return;
    setIsSaving(true);
    try {
      await onSavePreset(cleaned);
      setPresetName('');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
    { id: 'wardrobe', label: 'Wardrobe', icon: <Shirt className="h-3.5 w-3.5" /> },
    { id: 'layers', label: 'Layers & Rules', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'presets', label: 'Presets', icon: <Bookmark className="h-3.5 w-3.5" /> },
  ];

  // Visual top -> bottom stack list (highest zIndex drawn on top)
  const topToBottomStack = [...resolution.drawStack].reverse();

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/35 lg:hidden"
        />
      )}

      <aside
        aria-label="Wardrobe layer controls"
        className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-[400px] flex-col border-l border-[#E2E0DA] bg-white transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-[392px] xl:w-[412px] lg:max-w-none lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Tab Header */}
        <div className="flex items-center justify-between border-b border-[#EAE8E3] px-4 py-2.5">
          <div className="flex items-center gap-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#141416] text-white'
                      : 'text-[#525257] hover:bg-[#F3F2EF] hover:text-[#141416]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close panel"
            className="flex h-8 w-8 items-center justify-center text-[#525257] hover:bg-[#F3F2EF] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="studio-scroll flex-1 overflow-y-auto px-5 py-4">
          {activeTab === 'wardrobe' && (
            <div className="flex flex-col gap-5">
              {/* Quick Actions Strip */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRandomize}
                  className="flex flex-1 items-center justify-center gap-1.5 border border-[#D8D6D0] bg-white px-3 py-2 text-xs font-medium text-[#141416] transition-colors hover:border-[#141416] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Randomize</span>
                </button>
                <button
                  type="button"
                  onClick={onResetAll}
                  className="flex items-center justify-center gap-1.5 border border-[#D8D6D0] bg-white px-3 py-2 text-xs font-medium text-[#141416] transition-colors hover:border-[#141416] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              {/* 9-Slot Category Selector */}
              <div>
                <div className="mb-2 text-xs font-medium text-[#6B6B70]">
                  Slots (bottom → top)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SLOT_DEFINITIONS.map((slot) => {
                    const isSelected = selectedSlot === slot.id;
                    const hasItem = Boolean(state.equipped[slot.id]);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          onSelectSlot(slot.id);
                          setUploadError(null);
                        }}
                        className={`flex flex-col items-start border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#141416] bg-[#141416] text-white'
                            : 'border-[#E6E4DF] bg-white text-[#141416] hover:border-[#141416]/45'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            isSelected ? 'text-white/65' : 'text-[#8B8B92]'
                          }`}
                        >
                          z{slot.defaultZ}
                        </span>
                        <span className="mt-0.5 w-full truncate text-xs font-medium">
                          {slot.shortLabel}
                        </span>
                        <span
                          className={`text-[10px] ${
                            isSelected
                              ? 'text-white/70'
                              : hasItem
                              ? 'text-[#525257]'
                              : 'text-[#A1A1A6]'
                          }`}
                        >
                          {hasItem ? 'Equipped' : 'Empty'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Slot Detail + Items */}
              <div className="border-t border-[#EAE8E3] pt-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#141416]">
                      {currentSlotDef.label}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6B6B70]">
                      {currentSlotDef.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(selectedSlot)}
                    title={
                      state.visible[selectedSlot] !== false
                        ? 'Hide slot'
                        : 'Show slot'
                    }
                    className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#E2E0DA] text-[#141416] hover:border-[#141416] cursor-pointer"
                  >
                    {state.visible[selectedSlot] !== false ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-[#8B8B92]" />
                    )}
                  </button>
                </div>

                {/* Items Grid */}
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  {!currentSlotDef.required && (
                    <button
                      type="button"
                      onClick={() => onEquipItem(selectedSlot, null)}
                      className={`flex flex-col items-center justify-center border p-3 text-center transition-colors cursor-pointer min-h-[116px] ${
                        equippedId === null
                          ? 'border-[#141416] ring-1 ring-[#141416] bg-[#F7F6F3]'
                          : 'border-dashed border-[#D6D4CE] bg-white hover:border-[#141416]/50'
                      }`}
                    >
                      <span className="text-xs font-medium text-[#141416]">
                        None
                      </span>
                      <span className="mt-0.5 text-[11px] text-[#737378]">
                        Leave slot empty
                      </span>
                    </button>
                  )}

                  {slotItems.map((item) => {
                    const selected = equippedId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`group relative flex flex-col border transition-colors ${
                          selected
                            ? 'border-[#141416] ring-1 ring-[#141416] bg-[#F7F6F3]'
                            : 'border-[#E6E4DF] bg-white hover:border-[#141416]/45'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onEquipItem(selectedSlot, item.id)}
                          className="flex flex-col text-left cursor-pointer"
                        >
                          <div className="checker-mini relative aspect-square w-full overflow-hidden">
                            {/* Using native img here because user custom uploads use dynamic data URLs */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.assetUrl}
                              alt={item.name}
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <div className="flex flex-col gap-0.5 p-2">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate font-display text-xs font-semibold text-[#141416]">
                                {item.name}
                              </span>
                              <span
                                aria-hidden="true"
                                className="h-2.5 w-2.5 shrink-0 border border-black/20"
                                style={{ backgroundColor: item.swatchHex }}
                              />
                            </div>
                            <span className="truncate text-[11px] text-[#6B6B70]">
                              {item.source === 'custom'
                                ? 'Custom PNG'
                                : item.notes ?? 'Layer'}
                            </span>
                          </div>
                        </button>

                        {item.source === 'custom' && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomItem(item)}
                            aria-label={`Delete ${item.name}`}
                            className="absolute right-1.5 top-1.5 bg-white/92 p-1 text-[#B91C1C] border border-[#E2E0DA] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Upload Custom PNG into Current Slot */}
                <div className="mt-3">
                  <input
                    ref={pngInputRef}
                    type="file"
                    accept="image/png,image/webp"
                    onChange={handlePngFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => pngInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 border border-dashed border-[#C9C7C0] bg-[#FAF9F6] px-3 py-2.5 text-xs font-medium text-[#141416] transition-colors hover:border-[#141416] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload transparent PNG to {currentSlotDef.shortLabel}</span>
                  </button>
                  {uploadError && (
                    <p
                      role="alert"
                      className="mt-2 border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs text-[#991B1B]"
                    >
                      {uploadError}
                    </p>
                  )}
                </div>

                {/* Quick Tuck Rule shortcut right inside Tops / Bottoms */}
                {(selectedSlot === 'tops' || selectedSlot === 'bottoms') && (
                  <div className="mt-4 border-t border-[#EAE8E3] pt-3.5">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#141416]">
                        Shirt tuck order
                      </span>
                      <span className="text-[#6B6B70]">
                        {resolution.tuckActive ? 'Top inside' : 'Top over'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTuckModeChange('drape')}
                        className={`border py-2 text-xs font-medium transition-colors cursor-pointer ${
                          state.topTuckMode === 'drape'
                            ? 'border-[#141416] bg-[#141416] text-white'
                            : 'border-[#E2E0DA] text-[#525257] hover:border-[#141416]'
                        }`}
                      >
                        Drape Over
                      </button>
                      <button
                        type="button"
                        onClick={() => onTuckModeChange('tuck')}
                        className={`border py-2 text-xs font-medium transition-colors cursor-pointer ${
                          state.topTuckMode === 'tuck'
                            ? 'border-[#141416] bg-[#141416] text-white'
                            : 'border-[#E2E0DA] text-[#525257] hover:border-[#141416]'
                        }`}
                      >
                        Tuck In
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'layers' && (
            <div className="flex flex-col gap-5">
              {/* Layer Rules */}
              <div>
                <h3 className="font-display text-sm font-semibold text-[#141416]">
                  Active Layer Rules
                </h3>

                <div className="mt-3 flex flex-col gap-2.5">
                  <div className="border border-[#E6E4DF] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#141416]">
                          Top Tucking (z3 ↔ z4)
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6B6B70]">
                          Swap draw order so Bottoms clip over the Top hem.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onTuckModeChange(
                            state.topTuckMode === 'tuck' ? 'drape' : 'tuck'
                          )
                        }
                        className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                          state.topTuckMode === 'tuck'
                            ? 'bg-[#141416] text-white'
                            : 'border border-[#D8D6D0] text-[#141416] hover:border-[#141416]'
                        }`}
                      >
                        {state.topTuckMode === 'tuck' ? 'Tucked' : 'Drape'}
                      </button>
                    </div>
                  </div>

                  <div className="border border-[#E6E4DF] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#141416]">
                          Cap / Hair Conflict
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6B6B70]">
                          Auto-hide back hair &amp; ponytail when a cap is equipped.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleHairOverride}
                        className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                          !state.allowHairOverride
                            ? 'bg-[#141416] text-white'
                            : 'border border-[#D8D6D0] text-[#141416] hover:border-[#141416]'
                        }`}
                      >
                        {state.allowHairOverride ? 'Override' : 'Auto-Hide'}
                      </button>
                    </div>
                  </div>
                </div>

                {resolution.activeRules.length > 0 && (
                  <div className="mt-2.5 border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                    {resolution.activeRules.map((msg) => (
                      <div key={msg}>{msg}</div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Draw Order Stack (Top -> Bottom) */}
              <div className="border-t border-[#EAE8E3] pt-4">
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="font-display text-sm font-semibold text-[#141416]">
                    Draw Stack
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#6B6B70]">
                    top → bottom
                  </span>
                </div>

                <div className="flex flex-col border-t border-[#EAE8E3]">
                  {topToBottomStack.map((entry) => {
                    const isFocused = selectedSlot === entry.slot;
                    return (
                      <div
                        key={entry.slot}
                        className={`flex items-center gap-2.5 border-b border-[#EAE8E3] py-2 ${
                          isFocused ? 'bg-[#F7F6F3] -mx-2 px-2' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectSlot(entry.slot)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                        >
                          <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-[#6B6B70]">
                            z{entry.zIndex}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div
                              className={`truncate text-xs font-medium ${
                                entry.visible
                                  ? 'text-[#141416]'
                                  : 'text-[#9A9AA0] line-through'
                              }`}
                            >
                              {entry.item.name}
                            </div>
                            <div className="truncate text-[11px] text-[#737378]">
                              {entry.slotLabel}
                              {entry.suppressedByRule
                                ? ` · ${entry.suppressedByRule}`
                                : ''}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleVisibility(entry.slot)}
                          aria-label={`Toggle ${entry.slotLabel} visibility`}
                          className="p-1.5 text-[#525257] hover:bg-[#EAE8E3] cursor-pointer"
                        >
                          {state.visible[entry.slot] !== false ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-[#9A9AA0]" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Per-Slot Alignment Nudge */}
              <div className="border-t border-[#EAE8E3] pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#141416]">
                    Align: {currentSlotDef.shortLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTransform(selectedSlot, DEFAULT_TRANSFORM)
                    }
                    className="text-xs font-medium text-[#525257] hover:text-[#141416] cursor-pointer"
                  >
                    Reset Offset
                  </button>
                </div>

                <div className="flex flex-col gap-3 text-xs">
                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[#525257]">Offset X</span>
                      <span className="font-mono tabular-nums text-[#141416]">
                        {activeTransform.offsetX}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-160}
                      max={160}
                      step={1}
                      value={activeTransform.offsetX}
                      onChange={(e) =>
                        onUpdateTransform(selectedSlot, {
                          ...activeTransform,
                          offsetX: Number(e.target.value),
                        })
                      }
                      className="accent-[#141416]"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[#525257]">Offset Y</span>
                      <span className="font-mono tabular-nums text-[#141416]">
                        {activeTransform.offsetY}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-160}
                      max={160}
                      step={1}
                      value={activeTransform.offsetY}
                      onChange={(e) =>
                        onUpdateTransform(selectedSlot, {
                          ...activeTransform,
                          offsetY: Number(e.target.value),
                        })
                      }
                      className="accent-[#141416]"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[#525257]">Scale</span>
                      <span className="font-mono tabular-nums text-[#141416]">
                        {Math.round(activeTransform.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.4}
                      step={0.01}
                      value={activeTransform.scale}
                      onChange={(e) =>
                        onUpdateTransform(selectedSlot, {
                          ...activeTransform,
                          scale: Number(e.target.value),
                        })
                      }
                      className="accent-[#141416]"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'presets' && (
            <div className="flex flex-col gap-5">
              {/* Save Current Outfit */}
              <form onSubmit={handlePresetSubmit} className="flex flex-col gap-2">
                <label
                  htmlFor="preset-name-input"
                  className="font-display text-sm font-semibold text-[#141416]"
                >
                  Save current outfit
                </label>
                <div className="flex gap-2">
                  <input
                    id="preset-name-input"
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="e.g. Vice Night Moto"
                    maxLength={48}
                    className="min-w-0 flex-1 border border-[#D8D6D0] bg-white px-3 py-2 text-xs text-[#141416] placeholder:text-[#9A9AA0] focus:border-[#141416] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!presetName.trim() || isSaving}
                    className="bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2A2A2F] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>

              {/* JSON Export / Import */}
              <div className="grid grid-cols-2 gap-2 border-t border-[#EAE8E3] pt-4">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="flex items-center justify-center gap-1.5 border border-[#D8D6D0] bg-white px-3 py-2 text-xs font-medium text-[#141416] hover:border-[#141416] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export JSON</span>
                </button>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleJsonFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="flex items-center justify-center gap-1.5 border border-[#D8D6D0] bg-white px-3 py-2 text-xs font-medium text-[#141416] hover:border-[#141416] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Import JSON</span>
                </button>
              </div>
              {jsonError && (
                <p
                  role="alert"
                  className="border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs text-[#991B1B]"
                >
                  {jsonError}
                </p>
              )}

              {/* Saved Presets List */}
              <div className="border-t border-[#EAE8E3] pt-4">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-display text-sm font-semibold text-[#141416]">
                    Saved outfits
                  </span>
                  <span className="font-mono tabular-nums text-[#6B6B70]">
                    {presets.length}
                  </span>
                </div>

                {presets.length === 0 ? (
                  <div className="border border-dashed border-[#D8D6D0] px-4 py-6 text-center text-xs text-[#6B6B70]">
                    No saved outfits yet. Build a layered look and save it above.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {presets.map((preset) => (
                      <div
                        key={preset.id}
                        className="flex items-center gap-3 border border-[#E6E4DF] p-2 transition-colors hover:border-[#141416]/40"
                      >
                        <div className="checker-mini h-14 w-14 shrink-0 overflow-hidden border border-[#EAE8E3]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={preset.thumbnailDataUrl}
                            alt={preset.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-xs font-semibold text-[#141416]">
                            {preset.name}
                          </div>
                          <div className="text-[11px] text-[#737378]">
                            {preset.state.topTuckMode === 'tuck'
                              ? 'Tucked'
                              : 'Draped'}
                            {' · '}
                            {new Date(preset.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onLoadPreset(preset)}
                            className="border border-[#D8D6D0] px-2.5 py-1.5 text-xs font-medium text-[#141416] hover:border-[#141416] cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePreset(preset.id)}
                            aria-label={`Delete ${preset.name}`}
                            className="p-1.5 text-[#737378] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
