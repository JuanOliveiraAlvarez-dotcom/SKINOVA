"use client";

import { motion, useReducedMotion } from "framer-motion";
import { SkinArt, rarityHex } from "@/components/skin-art";
import type { CaseItem, Skin } from "@/types/catalog";

// Roulette geometry: each card is w-36 (144px) plus a 12px gap.
export const CARD_WIDTH = 144;
export const CARD_GAP = 12;
export const WINNER_INDEX = 30;
export const STRIP_LENGTH = 36;
export const SPIN_MS = 5200;

export function OpeningPanel({
  caseItem,
  opening,
  strip,
  stopOffset,
  opened,
  canOpenAgain,
  onOpenAgain,
  onClose
}: {
  caseItem: CaseItem | null;
  opening: boolean;
  strip: Skin[];
  stopOffset: number;
  opened: Skin | null;
  canOpenAgain: boolean;
  onOpenAgain: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  // Card i's centre sits at i * (w + gap) from the strip start; the strip is padded so card 0 starts centred.
  const distance = WINNER_INDEX * (CARD_WIDTH + CARD_GAP) + stopOffset;
  const color = opened ? (opened.goldTier ? "#f6d477" : rarityHex(opened.rarity)) : "#a3f65c";

  return (
    <motion.div initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} className="relative mt-8 overflow-hidden rounded-2xl border bg-[#101710] p-5 text-center md:p-8" style={{ borderColor: `${color}55` }} aria-live="polite">
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse at 50% 0%, ${color}29, transparent 65%)` }} />
      {opening ? (
        <div className="relative">
          <div className="mb-2 text-[10px] font-black uppercase tracking-[.3em] text-[#a3f65c]">Opening {caseItem?.name}</div>
          <div className="display mb-6 text-4xl font-black md:text-5xl">GOOD LUCK<span className="text-[#a3f65c]">.</span></div>
          <div className="relative mx-auto max-w-4xl overflow-hidden rounded-xl border border-white/10 bg-black/30 py-4">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-24 bg-gradient-to-r from-[#101710] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-24 bg-gradient-to-l from-[#101710] to-transparent" />
            <div className="absolute bottom-0 left-1/2 top-0 z-30 w-[2px] -translate-x-1/2 bg-[#a3f65c] shadow-[0_0_16px_4px_rgba(163,246,92,.55)]" />
            <div className="absolute left-1/2 top-0 z-30 h-0 w-0 -translate-x-1/2 border-x-8 border-t-[10px] border-x-transparent border-t-[#a3f65c]" />
            <motion.div
              className="flex w-max"
              style={{ gap: CARD_GAP, paddingLeft: `calc(50% - ${CARD_WIDTH / 2}px)` }}
              initial={{ x: 0 }}
              animate={{ x: -distance }}
              transition={{ duration: reduceMotion ? 0.4 : SPIN_MS / 1000, ease: [0.1, 0.7, 0.12, 1] }}
            >
              {strip.map((item, index) => (
                <div key={`${item.id}-${index}`} className="w-36 shrink-0 rounded-lg border border-white/10 bg-[#1a211b] p-2" style={{ borderBottomColor: item.goldTier ? "#f6d477" : rarityHex(item.rarity), borderBottomWidth: 3 }}>
                  <SkinArt skin={item} />
                  <div className="mt-2 truncate text-[9px] font-bold text-white/65">{item.weapon} | {item.name}</div>
                </div>
              ))}
            </motion.div>
          </div>
          <p className="mt-4 text-[10px] uppercase tracking-[.2em] text-white/35">CS2 rarity odds · 0.26% rare gold knife or gloves · demo only</p>
        </div>
      ) : (
        opened && (
          <div className="relative mx-auto max-w-sm">
            <div className="mb-2 text-[10px] font-black uppercase tracking-[.2em]" style={{ color }}>
              {opened.goldTier ? "★ RARE GOLD DROP" : `${opened.rarity} drop`}
            </div>
            <motion.div
              initial={{ scale: 0.45, rotate: -12, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 150, damping: 11 }}
              className={opened.goldTier ? "gold-drop-reveal" : "rounded-xl"}
              style={opened.goldTier ? undefined : { boxShadow: `0 0 42px ${color}55` }}
            >
              <SkinArt skin={opened} large />
            </motion.div>
            <div className="display mt-3 text-3xl font-bold" style={{ color: opened.goldTier ? "#ffe7a3" : undefined }}>
              {opened.weapon} | {opened.name}
            </div>
            <p className="mt-1 text-[10px] text-white/40">From {caseItem?.name}. Added to your session collection. Fictional demo item — no monetary value or transferability.</p>
            <div className="mt-4 flex justify-center gap-3">
              <button type="button" onClick={onOpenAgain} disabled={!canOpenAgain} className="rounded-md bg-[#a3f65c] px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#101510] disabled:opacity-40">Open again</button>
              <button type="button" onClick={onClose} className="rounded-md border border-white/15 px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-white/60">Close</button>
            </div>
          </div>
        )
      )}
    </motion.div>
  );
}
