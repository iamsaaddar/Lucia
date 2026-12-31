'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  AI_PROMPT_SUGGESTIONS,
  BOTTOM_STYLE_OPTIONS,
  CAMERA_PRESETS,
  CURATED_SWATCHES,
  FABRIC_OPTIONS,
  HAIR_STYLE_OPTIONS,
  HAIR_SWATCHES,
  LIGHTING_MOODS,
  METAL_SWATCHES,
  PATTERN_OPTIONS,
  SHOE_STYLE_OPTIONS,
  SUNGLASSES_OPTIONS,
  TOP_STYLE_OPTIONS,
  type CameraPresetId,
  type FabricType,
  type LightingMood,
  type OutfitConfig,
} from '@/lib/wardrobe';

export type DockTab = 'outfits' | 'pieces' | 'ai' | 'scene';
type PieceCategory = 'top' | 'bottom' | 'shoes' | 'hair' | 'extras';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  currentOutfit: OutfitConfig;
  starterOutfit: OutfitConfig;
  presetOutfits: OutfitConfig[];
  savedOutfits: OutfitConfig[];
  onSelectOutfit: (outfit: OutfitConfig) => void;
  onUpdateOutfit: (updater: (prev: OutfitConfig) => OutfitConfig) => void;
  onSaveLook: () => void;
  onDeleteSaved: (id: string) => void;
  onResetStarter: () => void;
  mood: LightingMood;
  onMoodChange: (mood: LightingMood) => void;
  cameraPreset: CameraPresetId;
  onCameraChange: (preset: CameraPresetId) => void;
  idleMotion: boolean;
  onToggleIdle: () => void;
  onExportPng: () => void;
  onGenerateAiOutfit: (prompt: string) => Promise<void>;
  isGenerating: boolean;
  aiError: string | null;
}

export default function ControlDock({
  collapsed,
  onToggleCollapse,
  activeTab,
  onTabChange,
  currentOutfit,
  starterOutfit,
  presetOutfits,
  savedOutfits,
  onSelectOutfit,
  onUpdateOutfit,
  onSaveLook,
  onDeleteSaved,
  onResetStarter,
  mood,
  onMoodChange,
  cameraPreset,
  onCameraChange,
  idleMotion,
  onToggleIdle,
  onExportPng,
  onGenerateAiOutfit,
  isGenerating,
  aiError,
}: ControlDockProps) {
  const [pieceCategory, setPieceCategory] = useState<PieceCategory>('top');
  const [prompt, setPrompt] = useState('');

  const handleSubmitPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned || isGenerating) return;
    await onGenerateAiOutfit(cleaned);
    setPrompt('');
  };

  const applyFabric = (target: 'top' | 'bottom', fabric: FabricType) => {
    const preset = FABRIC_OPTIONS.find((f) => f.id === fabric);
    if (!preset) return;
    onUpdateOutfit((prev) => ({
      ...prev,
      source: 'custom',
      [target]: {
        ...prev[target],
        fabric,
        roughness: preset.roughness,
        metalness: preset.metalness,
        sheen: preset.sheen,
      },
    }));
  };

  const dockTabs: { id: DockTab; label: string; icon: React.ReactNode }[] = [
    { id: 'outfits', label: 'Outfits', icon: <Shirt className="h-3.5 w-3.5" /> },
    { id: 'pieces', label: 'Pieces', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'ai', label: 'AI Studio', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'scene', label: 'Scene', icon: <Sun className="h-3.5 w-3.5" /> },
  ];

  const allOutfits = [
    ...presetOutfits,
    ...savedOutfits.filter((s) => !presetOutfits.some((p) => p.id === s.id)),
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-4">
      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 border border-[#FFE0C6]/16 bg-[#181215]/88 px-3 py-1 text-xs font-medium text-[#E9DFD9] transition-colors hover:border-[#E8785A]/60 hover:text-[#FAF4F0] whitespace-nowrap shrink-0 cursor-pointer"
        aria-expanded={!collapsed}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-[#F2A679]" />
            <span>Show Wardrobe</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-[#F2A679]" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-full max-w-[960px] border border-[#FFE0C6]/14 bg-[#181215]/90 text-[#FAF4F0] shadow-2xl"
          >
            {/* Dock header bar with tabs */}
            <div className="flex items-center justify-between gap-4 border-b border-[#FFE0C6]/12 px-4 py-2">
              <div className="flex items-center gap-1 overflow-x-auto wardrobe-scroll">
                {dockTabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onTabChange(tab.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#E8785A] text-[#181215]'
                          : 'text-[#CFC3BD] hover:bg-[#2A2024] hover:text-[#FAF4F0]'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:flex items-center gap-3 text-xs text-[#CFC3BD] whitespace-nowrap shrink-0">
                <button
                  type="button"
                  onClick={onSaveLook}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#E9DFD9] transition-colors hover:text-[#F2A679] cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Look</span>
                </button>
                <span aria-hidden="true" className="text-[#FFE0C6]/25">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onResetStarter}
                  className="flex items-center gap-1.5 px-1.5 py-1 text-xs text-[#CFC3BD] transition-colors hover:text-[#FAF4F0] cursor-pointer"
                  title={`Reset to ${starterOutfit.name}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Active Tab Content */}
            <div className="px-4 py-3">
              {activeTab === 'outfits' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs text-[#CFC3BD]">
                    <span>
                      Wearing <strong className="font-medium text-[#FAF4F0]">{currentOutfit.name}</strong>
                      <span aria-hidden="true" className="mx-2 text-[#FFE0C6]/30">
                        ·
                      </span>
                      <span className="text-[#B8AAA2]">{currentOutfit.description}</span>
                    </span>
                  </div>

                  <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 wardrobe-scroll">
                    {allOutfits.map((look) => {
                      const isActive = currentOutfit.id === look.id;
                      const isSaved = look.source === 'ai' || look.source === 'custom';
                      const originLabel =
                        look.source === 'starter'
                          ? 'Starter'
                          : look.source === 'ai'
                          ? 'AI Look'
                          : look.source === 'custom'
                          ? 'Saved'
                          : 'Preset';

                      return (
                        <div
                          key={look.id}
                          className={`group relative flex min-w-[168px] max-w-[188px] shrink-0 flex-col justify-between border p-2.5 transition-colors ${
                            isActive
                              ? 'border-[#E8785A] bg-[#291E21]'
                              : 'border-[#FFE0C6]/12 bg-[#20181B] hover:border-[#FFE0C6]/32'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectOutfit(look)}
                            className="flex flex-col text-left cursor-pointer"
                          >
                            <div className="mb-2 flex items-center gap-1">
                              <span
                                className="h-4 flex-1 border border-black/25"
                                style={{ backgroundColor: look.top.primaryColor }}
                              />
                              <span
                                className="h-4 flex-1 border border-black/25"
                                style={{ backgroundColor: look.top.secondaryColor }}
                              />
                              <span
                                className="h-4 flex-1 border border-black/25"
                                style={{ backgroundColor: look.bottom.primaryColor }}
                              />
                              <span
                                className="h-4 w-4 border border-black/25"
                                style={{ backgroundColor: look.accessories.metalColor }}
                              />
                            </div>
                            <span className="truncate font-display text-sm font-semibold text-[#FAF4F0]">
                              {look.name}
                            </span>
                            <span className="mt-0.5 text-[11px] text-[#B8AAA2]">
                              {originLabel} · {look.top.fabric}
                            </span>
                          </button>
                          {isSaved && (
                            <button
                              type="button"
                              onClick={() => onDeleteSaved(look.id)}
                              aria-label={`Delete ${look.name}`}
                              className="absolute right-1.5 top-1.5 bg-[#181215]/85 p-1 text-[#CFC3BD] opacity-0 transition-opacity hover:text-[#F87171] group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'pieces' && (
                <div className="flex flex-col gap-3">
                  {/* Category Selector */}
                  <div className="flex items-center gap-2 border-b border-[#FFE0C6]/10 pb-2 overflow-x-auto wardrobe-scroll">
                    {(
                      [
                        { id: 'top', label: 'Top' },
                        { id: 'bottom', label: 'Bottom' },
                        { id: 'shoes', label: 'Shoes' },
                        { id: 'hair', label: 'Hair' },
                        { id: 'extras', label: 'Accessories' },
                      ] as { id: PieceCategory; label: string }[]
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPieceCategory(cat.id)}
                        className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          pieceCategory === cat.id
                            ? 'text-[#F2A679] border-b border-[#E8785A]'
                            : 'text-[#CFC3BD] hover:text-[#FAF4F0]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Top & Bottom Editor */}
                  {(pieceCategory === 'top' || pieceCategory === 'bottom') && (
                    <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr]">
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Style</div>
                        <div className="flex flex-wrap gap-1.5">
                          {(pieceCategory === 'top' ? TOP_STYLE_OPTIONS : BOTTOM_STYLE_OPTIONS).map(
                            (opt) => {
                              const active = currentOutfit[pieceCategory].style === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    onUpdateOutfit((prev) => ({
                                      ...prev,
                                      source: 'custom',
                                      [pieceCategory]: {
                                        ...prev[pieceCategory],
                                        style: opt.id,
                                      },
                                    }))
                                  }
                                  className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                    active
                                      ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                      : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD] hover:border-[#FFE0C6]/30'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">
                          Fabric & Pattern
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {FABRIC_OPTIONS.map((fab) => {
                            const active = currentOutfit[pieceCategory].fabric === fab.id;
                            return (
                              <button
                                key={fab.id}
                                type="button"
                                onClick={() => applyFabric(pieceCategory, fab.id)}
                                className={`border px-2 py-1 text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                                  active
                                    ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                    : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD] hover:text-[#FAF4F0]'
                                }`}
                              >
                                {fab.label}
                              </button>
                            );
                          })}
                        </div>
                        <select
                          aria-label="Pattern"
                          value={currentOutfit[pieceCategory].pattern}
                          onChange={(e) =>
                            onUpdateOutfit((prev) => ({
                              ...prev,
                              source: 'custom',
                              [pieceCategory]: {
                                ...prev[pieceCategory],
                                pattern: e.target.value as OutfitConfig['top']['pattern'],
                              },
                            }))
                          }
                          className="mt-2 w-full border border-[#FFE0C6]/16 bg-[#221A1D] px-2.5 py-1.5 text-xs text-[#FAF4F0] focus:border-[#E8785A] focus:outline-none"
                        >
                          {PATTERN_OPTIONS.map((p) => (
                            <option key={p.id} value={p.id} className="bg-[#181215]">
                              Pattern: {p.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#B8AAA2]">
                          <span>Colors</span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              aria-label="Primary color"
                              className="swatch-input h-5 w-6"
                              value={currentOutfit[pieceCategory].primaryColor}
                              onChange={(e) =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  [pieceCategory]: {
                                    ...prev[pieceCategory],
                                    primaryColor: e.target.value.toUpperCase(),
                                  },
                                }))
                              }
                            />
                            <input
                              type="color"
                              aria-label="Accent color"
                              className="swatch-input h-5 w-6"
                              value={currentOutfit[pieceCategory].secondaryColor}
                              onChange={(e) =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  [pieceCategory]: {
                                    ...prev[pieceCategory],
                                    secondaryColor: e.target.value.toUpperCase(),
                                  },
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-6 gap-1.5">
                          {CURATED_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              aria-label={`Set color ${hex}`}
                              onClick={() =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  [pieceCategory]: {
                                    ...prev[pieceCategory],
                                    primaryColor: hex,
                                  },
                                }))
                              }
                              className={`h-6 w-full border transition-transform hover:scale-105 cursor-pointer ${
                                currentOutfit[pieceCategory].primaryColor.toUpperCase() === hex.toUpperCase()
                                  ? 'border-[#F2A679] ring-1 ring-[#E8785A]'
                                  : 'border-white/15'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Shoes Editor */}
                  {pieceCategory === 'shoes' && (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Footwear</div>
                        <div className="flex flex-wrap gap-1.5">
                          {SHOE_STYLE_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  shoes: { ...prev.shoes, style: opt.id },
                                }))
                              }
                              className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                currentOutfit.shoes.style === opt.id
                                  ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                  : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-end gap-4">
                        <label className="flex flex-col gap-1 text-[11px] text-[#B8AAA2]">
                          <span>Upper</span>
                          <input
                            type="color"
                            className="swatch-input h-8 w-14"
                            value={currentOutfit.shoes.primaryColor}
                            onChange={(e) =>
                              onUpdateOutfit((prev) => ({
                                ...prev,
                                source: 'custom',
                                shoes: { ...prev.shoes, primaryColor: e.target.value.toUpperCase() },
                              }))
                            }
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-[11px] text-[#B8AAA2]">
                          <span>Accent</span>
                          <input
                            type="color"
                            className="swatch-input h-8 w-14"
                            value={currentOutfit.shoes.secondaryColor}
                            onChange={(e) =>
                              onUpdateOutfit((prev) => ({
                                ...prev,
                                source: 'custom',
                                shoes: { ...prev.shoes, secondaryColor: e.target.value.toUpperCase() },
                              }))
                            }
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-[11px] text-[#B8AAA2]">
                          <span>Sole</span>
                          <input
                            type="color"
                            className="swatch-input h-8 w-14"
                            value={currentOutfit.shoes.soleColor}
                            onChange={(e) =>
                              onUpdateOutfit((prev) => ({
                                ...prev,
                                source: 'custom',
                                shoes: { ...prev.shoes, soleColor: e.target.value.toUpperCase() },
                              }))
                            }
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Hair Editor */}
                  {pieceCategory === 'hair' && (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Hairstyle</div>
                        <div className="flex flex-wrap gap-1.5">
                          {HAIR_STYLE_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  hair: { ...prev.hair, style: opt.id },
                                }))
                              }
                              className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                currentOutfit.hair.style === opt.id
                                  ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                  : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Tone</div>
                        <div className="flex flex-wrap gap-1.5">
                          {HAIR_SWATCHES.map((sw) => (
                            <button
                              key={sw.label}
                              type="button"
                              onClick={() =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  hair: {
                                    ...prev.hair,
                                    color: sw.color,
                                    highlightColor: sw.highlight,
                                  },
                                }))
                              }
                              className={`flex items-center gap-1.5 border px-2 py-1 text-[11px] cursor-pointer ${
                                currentOutfit.hair.color.toUpperCase() === sw.color.toUpperCase()
                                  ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                  : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD]'
                              }`}
                            >
                              <span
                                className="h-3 w-3 border border-white/20"
                                style={{ backgroundColor: sw.color }}
                              />
                              <span>{sw.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Accessories Editor */}
                  {pieceCategory === 'extras' && (
                    <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">
                          Jewelry & Toggles
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { key: 'hoops', label: 'Hoop Earrings' },
                              { key: 'necklace', label: 'Chain Necklace' },
                              { key: 'belt', label: 'Leather Belt' },
                              { key: 'anklet', label: 'Anklet' },
                            ] as const
                          ).map((item) => {
                            const active = currentOutfit.accessories[item.key];
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() =>
                                  onUpdateOutfit((prev) => ({
                                    ...prev,
                                    source: 'custom',
                                    accessories: {
                                      ...prev.accessories,
                                      [item.key]: !prev.accessories[item.key],
                                    },
                                  }))
                                }
                                className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                  active
                                    ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                    : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#B8AAA2]'
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {SUNGLASSES_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  accessories: { ...prev.accessories, sunglasses: opt.id },
                                }))
                              }
                              className={`border px-2.5 py-1 text-[11px] whitespace-nowrap cursor-pointer ${
                                currentOutfit.accessories.sunglasses === opt.id
                                  ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                  : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD]'
                              }`}
                            >
                              Shades: {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Metal Finish</div>
                        <div className="flex flex-wrap gap-1.5">
                          {METAL_SWATCHES.map((m) => (
                            <button
                              key={m.label}
                              type="button"
                              onClick={() =>
                                onUpdateOutfit((prev) => ({
                                  ...prev,
                                  source: 'custom',
                                  accessories: { ...prev.accessories, metalColor: m.color },
                                }))
                              }
                              className={`flex items-center gap-1.5 border px-2.5 py-1 text-xs cursor-pointer ${
                                currentOutfit.accessories.metalColor.toUpperCase() === m.color.toUpperCase()
                                  ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                                  : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD]'
                              }`}
                            >
                              <span
                                className="h-3 w-3 border border-black/30"
                                style={{ backgroundColor: m.color }}
                              />
                              <span>{m.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'ai' && (
                <div className="flex flex-col gap-2.5">
                  <form onSubmit={handleSubmitPrompt} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Describe an outfit to dress Lucia in (e.g. coral silk halter and wide linen pants)..."
                      maxLength={400}
                      disabled={isGenerating}
                      className="flex-1 border border-[#FFE0C6]/18 bg-[#221A1D] px-3 py-2 text-sm text-[#FAF4F0] placeholder:text-[#9E8E86] focus:border-[#E8785A] focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={isGenerating || prompt.trim().length < 3}
                      className="flex items-center justify-center gap-2 bg-[#E8785A] px-5 py-2 text-sm font-semibold text-[#181215] transition-colors hover:bg-[#F29C79] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Styling...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>Generate Outfit</span>
                        </>
                      )}
                    </button>
                  </form>

                  {aiError && (
                    <div
                      role="alert"
                      className="border border-[#F87171]/40 bg-[#3B1E21] px-3 py-2 text-xs text-[#FECACA]"
                    >
                      {aiError}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 wardrobe-scroll">
                    <span className="text-[11px] text-[#9E8E86] whitespace-nowrap shrink-0 mr-1">
                      Ideas:
                    </span>
                    {AI_PROMPT_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={isGenerating}
                        onClick={() => setPrompt(suggestion)}
                        className="border border-[#FFE0C6]/12 bg-[#221A1D] px-2.5 py-1 text-[11px] text-[#CFC3BD] transition-colors hover:border-[#E8785A]/60 hover:text-[#FAF4F0] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'scene' && (
                <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Lighting</div>
                    <div className="flex flex-wrap gap-1.5">
                      {LIGHTING_MOODS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onMoodChange(m.id)}
                          className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                            mood === m.id
                              ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                              : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD] hover:text-[#FAF4F0]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[#B8AAA2]">Camera View</div>
                    <div className="flex flex-wrap gap-1.5">
                      {CAMERA_PRESETS.map((cam) => (
                        <button
                          key={cam.id}
                          type="button"
                          onClick={() => onCameraChange(cam.id)}
                          className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                            cameraPreset === cam.id
                              ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                              : 'border-[#FFE0C6]/12 bg-[#221A1D] text-[#CFC3BD] hover:text-[#FAF4F0]'
                          }`}
                        >
                          {cam.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={onToggleIdle}
                      className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        idleMotion
                          ? 'border-[#E8785A] bg-[#E8785A]/20 text-[#FAF4F0]'
                          : 'border-[#FFE0C6]/14 bg-[#221A1D] text-[#CFC3BD]'
                      }`}
                    >
                      Motion: {idleMotion ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={onExportPng}
                      className="flex items-center gap-1.5 border border-[#FFE0C6]/20 bg-[#2A2024] px-3 py-1.5 text-xs font-medium text-[#FAF4F0] transition-colors hover:border-[#E8785A] whitespace-nowrap cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#F2A679]" />
                      <span>Export PNG</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
