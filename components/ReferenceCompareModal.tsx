'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import {
  CHARACTER_VIEWS,
  REFERENCE_SHEETS,
  type CharacterViewId,
} from '@/lib/character';

interface ReferenceCompareModalProps {
  open: boolean;
  activeView: CharacterViewId;
  onClose: () => void;
}

export default function ReferenceCompareModal({
  open,
  activeView,
  onClose,
}: ReferenceCompareModalProps) {
  const [selectedRef, setSelectedRef] = useState<'sheet' | 'fullbody'>('sheet');
  const activeMeta =
    CHARACTER_VIEWS.find((v) => v.id === activeView) ?? CHARACTER_VIEWS[0];
  const refMeta =
    REFERENCE_SHEETS.find((r) => r.id === selectedRef) ?? REFERENCE_SHEETS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C1618]/72 p-4 sm:p-8"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[90vh] w-full max-w-[1160px] flex-col overflow-hidden border border-[#1C1618]/18 bg-[#F6F0E9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[#1C1618]/10 px-5 py-3.5">
              <div className="flex items-center gap-3 text-sm">
                <h2 className="font-display font-semibold text-[#1C1618]">
                  Reference Comparison
                </h2>
                <span aria-hidden="true" className="text-[#1C1618]/25">
                  ·
                </span>
                <span className="text-xs text-[#6B5D55]">
                  {activeMeta.label} vs uploaded reference
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#1C1618]/12 bg-[#ECE3D8] p-0.5">
                  {REFERENCE_SHEETS.map((sheet) => (
                    <button
                      key={sheet.id}
                      type="button"
                      onClick={() => setSelectedRef(sheet.id)}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        selectedRef === sheet.id
                          ? 'bg-[#1C1618] text-[#FAF4F0]'
                          : 'text-[#5C4F48] hover:text-[#1C1618]'
                      }`}
                    >
                      {sheet.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close comparison"
                  className="p-1.5 text-[#5C4F48] transition-colors hover:bg-[#1C1618]/8 hover:text-[#1C1618] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Side-by-side comparison grid */}
            <div className="grid flex-1 grid-cols-1 gap-4 overflow-auto p-5 md:grid-cols-[1fr_1.35fr]">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#5C4F48]">
                  <span className="font-medium text-[#1C1618]">Built Angle</span>
                  <span className="font-mono tabular-nums">
                    {activeMeta.indexLabel} · {activeMeta.label}
                  </span>
                </div>
                <div className="relative aspect-[3/4] w-full overflow-hidden border border-[#1C1618]/10 bg-[#F3ECE4]">
                  <Image
                    src={activeMeta.imageSrc}
                    alt={activeMeta.alt}
                    fill
                    referrerPolicy="no-referrer"
                    sizes="(max-width: 768px) 90vw, 420px"
                    className="object-contain"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#5C4F48]">
                  <span className="font-medium text-[#1C1618]">Original Reference</span>
                  <span>{refMeta.label}</span>
                </div>
                <div className="relative min-h-[320px] flex-1 overflow-hidden border border-[#1C1618]/10 bg-[#F3ECE4]">
                  <Image
                    src={refMeta.src}
                    alt={refMeta.alt}
                    fill
                    referrerPolicy="no-referrer"
                    sizes="(max-width: 768px) 90vw, 640px"
                    className="object-contain p-2"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
