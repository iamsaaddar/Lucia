'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Loader2,
  RotateCcw,
  Shirt,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import {
  CHARACTER_VIEWS,
  type CharacterViewId,
} from '@/lib/character';
import {
  FILM_TONES,
  STUDIO_MOODS,
  STYLIST_PROMPTS,
  WARDROBE_OUTFITS,
  type FilmToneId,
  type OutfitId,
  type OutfitItem,
  type StudioMoodId,
} from '@/lib/wardrobeCatalog';

export type WardrobeTab = 'wardrobe' | 'mood' | 'stylist';

interface StylistNote {
  headline: string;
  note: string;
}

interface WardrobeDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: WardrobeTab;
  onTabChange: (tab: WardrobeTab) => void;
  activeOutfit: OutfitItem;
  favorites: OutfitId[];
  onSelectOutfit: (id: OutfitId) => void;
  onToggleFavorite: (id: OutfitId) => void;
  onResetStarter: () => void;
  compareMode: boolean;
  compareOutfitId: OutfitId;
  onSelectCompareOutfit: (id: OutfitId) => void;
  activeView: CharacterViewId;
  onSelectView: (view: CharacterViewId) => void;
  moodId: StudioMoodId;
  onMoodChange: (id: StudioMoodId) => void;
  filmTone: FilmToneId;
  onFilmToneChange: (tone: FilmToneId) => void;
  motionEnabled: boolean;
  onToggleMotion: () => void;
  onAskStylist: (prompt: string) => Promise<void>;
  isStyling: boolean;
  stylistError: string | null;
  stylistNote: StylistNote | null;
}

export default function WardrobeDock({
  collapsed,
  onToggleCollapse,
  activeTab,
  onTabChange,
  activeOutfit,
  favorites,
  onSelectOutfit,
  onToggleFavorite,
  onResetStarter,
  compareMode,
  compareOutfitId,
  onSelectCompareOutfit,
  activeView,
  onSelectView,
  moodId,
  onMoodChange,
  filmTone,
  onFilmToneChange,
  motionEnabled,
  onToggleMotion,
  onAskStylist,
  isStyling,
  stylistError,
  stylistNote,
}: WardrobeDockProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (cleaned.length < 3 || isStyling) return;
    await onAskStylist(cleaned);
    setPrompt('');
  };

  const tabs: { id: WardrobeTab; label: string; icon: React.ReactNode }[] = [
    { id: 'wardrobe', label: 'Wardrobe', icon: <Shirt className="h-3.5 w-3.5" /> },
    { id: 'mood', label: 'Backdrop & Tone', icon: <Sun className="h-3.5 w-3.5" /> },
    { id: 'stylist', label: 'AI Stylist', icon: <Sparkles className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-4">
      {/* Collapse handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 border border-[#1C1618]/18 bg-[#1C1618]/92 px-3 py-1 text-xs font-medium text-[#E9DFD9] transition-colors hover:text-[#FAF4F0] whitespace-nowrap shrink-0 cursor-pointer"
        aria-expanded={!collapsed}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-[#D96B4B]" />
            <span>Open Wardrobe</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-[#D96B4B]" />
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
            className="pointer-events-auto w-full max-w-[960px] border border-[#1C1618]/18 bg-[#1C1618]/94 text-[#FAF4F0] shadow-2xl"
          >
            {/* Header row: Tabs + multi-angle pills (on starter) + Reset */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onTabChange(tab.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#D96B4B] text-[#FAF4F0]'
                          : 'text-[#CFC3BD] hover:bg-white/10 hover:text-[#FAF4F0]'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs">
                {!compareMode && activeOutfit.hasMultiAngle && (
                  <div className="flex items-center gap-0.5 border border-white/12 bg-black/20 p-0.5">
                    {CHARACTER_VIEWS.map((view) => (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => onSelectView(view.id)}
                        className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          activeView === view.id
                            ? 'bg-white/16 text-[#FAF4F0]'
                            : 'text-[#A89A92] hover:text-[#FAF4F0]'
                        }`}
                      >
                        {view.shortLabel}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onToggleMotion}
                  className={`hidden sm:flex items-center gap-1 px-2 py-1 text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                    motionEnabled
                      ? 'text-[#F2B5A0]'
                      : 'text-[#A89A92] hover:text-[#FAF4F0]'
                  }`}
                  title="Toggle breathing & parallax motion"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>{motionEnabled ? 'Motion' : 'Still'}</span>
                </button>

                <button
                  type="button"
                  onClick={onResetStarter}
                  className="flex items-center gap-1 px-2 py-1 text-[11px] text-[#CFC3BD] transition-colors hover:text-[#FAF4F0] whitespace-nowrap cursor-pointer"
                  title="Reset to starter outfit"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Starter</span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="px-4 py-3">
              {activeTab === 'wardrobe' && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#CFC3BD]">
                    <span>
                      <strong className="font-medium text-[#FAF4F0]">
                        {activeOutfit.name}
                      </strong>
                      <span aria-hidden="true" className="mx-2 text-white/25">
                        ·
                      </span>
                      <span className="text-[#B8AAA2]">{activeOutfit.pieces}</span>
                    </span>
                    {compareMode ? (
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="text-[#B8AAA2]">Compare with:</span>
                        <select
                          aria-label="Compare outfit"
                          value={compareOutfitId}
                          onChange={(e) =>
                            onSelectCompareOutfit(e.target.value as OutfitId)
                          }
                          className="border border-white/15 bg-[#2A2124] px-2 py-0.5 text-[11px] text-[#FAF4F0] focus:border-[#D96B4B] focus:outline-none"
                        >
                          {WARDROBE_OUTFITS.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#A89A92]">
                        {activeOutfit.hasMultiAngle
                          ? '4 angles · Drag horizontally to turn'
                          : 'Front look · Toggle Split to compare'}
                      </span>
                    )}
                  </div>

                  {/* Outfit Thumbnail Strip */}
                  <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
                    {WARDROBE_OUTFITS.map((item) => {
                      const isSelected = activeOutfit.id === item.id;
                      const isFav = favorites.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className={`group relative flex w-[132px] shrink-0 flex-col overflow-hidden border transition-colors ${
                            isSelected
                              ? 'border-[#D96B4B] bg-[#2D2123]'
                              : 'border-white/10 bg-[#251D20] hover:border-white/30'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectOutfit(item.id)}
                            className="flex flex-col text-left cursor-pointer"
                          >
                            <div className="relative h-[86px] w-full overflow-hidden bg-[#F3ECE4]">
                              <Image
                                src={item.imageSrc}
                                alt={item.name}
                                fill
                                sizes="132px"
                                referrerPolicy="no-referrer"
                                className="object-cover object-top"
                              />
                            </div>
                            <div className="px-2 py-1.5">
                              <div className="truncate font-display text-xs font-semibold text-[#FAF4F0]">
                                {item.name}
                              </div>
                              <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#B8AAA2]">
                                <span>{item.isStarter ? 'Starter · 4 views' : item.tag}</span>
                                <span className="flex items-center gap-0.5">
                                  {item.swatches.map((hex) => (
                                    <span
                                      key={hex}
                                      className="h-2 w-2 border border-black/25"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </span>
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleFavorite(item.id)}
                            aria-label={
                              isFav
                                ? `Remove ${item.name} from favorites`
                                : `Save ${item.name} to favorites`
                            }
                            className="absolute right-1.5 top-1.5 bg-[#1C1618]/72 p-1 text-[#FAF4F0] transition-colors hover:bg-[#1C1618] cursor-pointer"
                          >
                            <Heart
                              className={`h-3 w-3 ${
                                isFav ? 'fill-[#D96B4B] text-[#D96B4B]' : 'text-[#E9DFD9]'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'mood' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-2 text-[11px] font-medium text-[#B8AAA2]">
                      Studio Lighting Backdrop
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDIO_MOODS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onMoodChange(m.id)}
                          className={`flex items-center gap-2 border px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                            moodId === m.id
                              ? 'border-[#D96B4B] bg-[#D96B4B]/20 text-[#FAF4F0]'
                              : 'border-white/12 bg-[#261E21] text-[#CFC3BD] hover:text-[#FAF4F0]'
                          }`}
                        >
                          <span
                            className="h-3 w-3 border border-black/20"
                            style={{ backgroundColor: m.baseHex }}
                          />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-[11px] font-medium text-[#B8AAA2]">
                      Color Grade
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FILM_TONES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onFilmToneChange(t.id)}
                          className={`border px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                            filmTone === t.id
                              ? 'border-[#D96B4B] bg-[#D96B4B]/20 text-[#FAF4F0]'
                              : 'border-white/12 bg-[#261E21] text-[#CFC3BD] hover:text-[#FAF4F0]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'stylist' && (
                <div className="flex flex-col gap-2.5">
                  <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Describe the scene or vibe (e.g. rooftop dinner on Ocean Drive at dusk)..."
                      maxLength={320}
                      disabled={isStyling}
                      className="flex-1 border border-white/15 bg-[#261E21] px-3 py-2 text-sm text-[#FAF4F0] placeholder:text-[#9A8C84] focus:border-[#D96B4B] focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={isStyling || prompt.trim().length < 3}
                      className="flex items-center justify-center gap-2 bg-[#D96B4B] px-5 py-2 text-sm font-semibold text-[#FAF4F0] transition-colors hover:bg-[#E27B5C] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isStyling ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Styling...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>Style Me</span>
                        </>
                      )}
                    </button>
                  </form>

                  {stylistError && (
                    <div
                      role="alert"
                      className="border border-[#F87171]/40 bg-[#3B1E21] px-3 py-2 text-xs text-[#FECACA]"
                    >
                      {stylistError}
                    </div>
                  )}

                  {stylistNote && !stylistError && (
                    <div className="border border-[#D96B4B]/30 bg-[#2B2021] px-3 py-2 text-xs text-[#E9DFD9]">
                      <strong className="font-medium text-[#FAF4F0]">
                        {stylistNote.headline}
                      </strong>
                      <span aria-hidden="true" className="mx-2 text-white/30">
                        ·
                      </span>
                      <span>{stylistNote.note}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <span className="mr-1 text-[11px] text-[#9A8C84] whitespace-nowrap shrink-0">
                      Try:
                    </span>
                    {STYLIST_PROMPTS.map((idea) => (
                      <button
                        key={idea}
                        type="button"
                        disabled={isStyling}
                        onClick={() => setPrompt(idea)}
                        className="border border-white/12 bg-[#261E21] px-2.5 py-1 text-[11px] text-[#CFC3BD] transition-colors hover:border-[#D96B4B]/70 hover:text-[#FAF4F0] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {idea}
                      </button>
                    ))}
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
