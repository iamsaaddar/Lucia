'use client';

import Image from 'next/image';
import { Check, RotateCcw, X } from 'lucide-react';
import {
  BASE_MODEL,
  TOPS_CATALOG,
  getPlateById,
  type TopId,
} from '@/lib/topsCatalog';

interface TopsSidebarProps {
  activeTopId: TopId;
  onSelectTop: (id: TopId) => void;
  compareBase: boolean;
  onToggleCompare: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function TopsSidebar({
  activeTopId,
  onSelectTop,
  compareBase,
  onToggleCompare,
  mobileOpen,
  onCloseMobile,
}: TopsSidebarProps) {
  const activePlate = getPlateById(activeTopId);
  const isBaseSelected = activeTopId === 'base';

  const handleSelect = (id: TopId) => {
    onSelectTop(id);
    if (mobileOpen) onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop scrim */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/35 lg:hidden"
        />
      )}

      <aside
        aria-label="Tops wardrobe selector"
        className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-[380px] flex-col border-l border-[#E3E1DC] bg-white transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-[376px] xl:w-[400px] lg:max-w-none lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between border-b border-[#EAE8E3] px-6 py-5">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#141416]">
              Tops
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6B70]">
              {TOPS_CATALOG.length} tops · Default base locked
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close tops menu"
            className="flex h-9 w-9 items-center justify-center text-[#525257] hover:bg-[#F3F2EF] hover:text-[#141416] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="studio-scroll flex-1 overflow-y-auto px-6 py-5">
          {/* Default Base Layer Card */}
          <button
            type="button"
            onClick={() => handleSelect('base')}
            aria-pressed={isBaseSelected}
            className={`group flex w-full items-center gap-3.5 border p-2.5 text-left transition-colors cursor-pointer ${
              isBaseSelected
                ? 'border-[#141416] bg-[#F7F6F3]'
                : 'border-[#E6E4DF] bg-white hover:border-[#141416]/40'
            }`}
          >
            <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-[#F0EBE1]">
              <Image
                src={BASE_MODEL.imageSrc}
                alt="Default base black bra and underwear"
                fill
                quality={90}
                sizes="56px"
                referrerPolicy="no-referrer"
                className="object-cover object-[50%_22%]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-display text-sm font-semibold text-[#141416]">
                  {BASE_MODEL.name}
                </span>
                {isBaseSelected && (
                  <Check className="h-4 w-4 shrink-0 text-[#141416]" />
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#6B6B70]">
                Black bra &amp; underwear · No top
              </p>
            </div>
          </button>

          {/* Selectable Tops Grid */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between text-xs text-[#6B6B70]">
              <span className="font-medium text-[#141416]">Select a top</span>
              <span className="tabular-nums">
                {TOPS_CATALOG.length} styles
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {TOPS_CATALOG.map((item) => {
                const selected = activeTopId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-pressed={selected}
                    className={`group flex flex-col border text-left transition-all duration-150 cursor-pointer ${
                      selected
                        ? 'border-[#141416] ring-1 ring-[#141416] bg-[#F8F7F4]'
                        : 'border-[#E6E4DF] bg-white hover:border-[#141416]/45'
                    }`}
                  >
                    {/* Garment focus crop centered on upper body / top */}
                    <div
                      className="relative aspect-[4/5] w-full overflow-hidden"
                      style={{ backgroundColor: item.bgHex }}
                    >
                      <Image
                        src={item.imageSrc}
                        alt={item.name}
                        fill
                        quality={95}
                        sizes="(max-width: 1024px) 45vw, 180px"
                        referrerPolicy="no-referrer"
                        className="object-cover object-[50%_20%] transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center bg-[#141416] text-white"
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1 p-2.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate font-display text-[13px] font-semibold text-[#141416]">
                          {item.name}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 border border-black/20"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                      </div>
                      <span className="truncate text-[11px] text-[#6B6B70]">
                        {item.material} · {item.fit}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Garment Detail */}
          <div className="mt-6 border-t border-[#EAE8E3] pt-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-[#141416]">
                {activePlate.name}
              </span>
              <span className="text-xs text-[#6B6B70]">
                {activePlate.category}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#525257]">
              {activePlate.description}
            </p>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleCompare}
                disabled={isBaseSelected}
                className={`flex-1 border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  compareBase && !isBaseSelected
                    ? 'border-[#141416] bg-[#141416] text-white'
                    : 'border-[#D8D6D0] bg-white text-[#141416] hover:border-[#141416]'
                }`}
              >
                {compareBase && !isBaseSelected ? 'Exit Compare' : 'Compare Base'}
              </button>
              <button
                type="button"
                onClick={() => handleSelect('base')}
                disabled={isBaseSelected}
                className="flex items-center justify-center gap-1.5 border border-[#D8D6D0] bg-white px-3 py-2 text-xs font-medium text-[#141416] transition-colors hover:border-[#141416] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quiet Scope Note Footer */}
        <div className="border-t border-[#EAE8E3] px-6 py-3.5 text-xs text-[#737378]">
          Bottoms, footwear, and accessories will be added next.
        </div>
      </aside>
    </>
  );
}
