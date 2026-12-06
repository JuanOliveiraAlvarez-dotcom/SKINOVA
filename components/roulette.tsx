"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { sfx } from "@/components/fx";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { formatMoney } from "@/lib/economy";
import type { CaseRoll, CashOutcome } from "@/lib/odds";

// Geometry: every card is CARD_WIDTH wide with CARD_GAP between cards.
export const CARD_WIDTH = 152;
export const CARD_GAP = 10;
export const WINNER_INDEX = 42;
export const STRIP_LENGTH = 50;

/**
 * Horizontal roulette. The strip is padded so card 0 starts centred under the marker; moving it by
 * WINNER_INDEX * (width + gap) centres the winner, and `stopOffset` (always < half a card) only moves
 * the stop point inside that same card. The item under the marker is therefore always the awarded item.
 */
/** Demo-balance card shown on the reel for refund and bonus outcomes. */
export function CashCard({ cash, className = "h-24" }: { cash: CashOutcome; className?: string }) {
  return (
    <div className={`relative grid w-full place-items-center overflow-hidden rounded-md ${className}`} style={{ background: `radial-gradient(circle at 50% 55%, ${cash.color}55, #0f1017 72%)` }}>
      <div className="text-center">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full border-2 text-xl font-black" style={{ borderColor: cash.color, color: cash.color, boxShadow: `0 0 18px ${cash.color}66` }}>$</div>
        <div className="mt-1 text-[11px] font-black tabular-nums text-white">{formatMoney(cash.amount)}</div>
      </div>
    </div>
  );
}

export const reelColor = (r: CaseRoll) => (r.kind === "cash" ? r.cash.color : r.skin.goldTier ? "#f6d477" : rarityHex(r.skin.rarity));
export const reelLabel = (r: CaseRoll) => (r.kind === "cash" ? `${r.cash.label} · ${formatMoney(r.cash.amount)}` : `${r.skin.weapon} | ${r.skin.name}`);

export function Roulette({ strip, stopOffset, durationMs, onDone }: { strip: CaseRoll[]; stopOffset: number; durationMs: number; onDone: () => void }) {
  const distance = WINNER_INDEX * (CARD_WIDTH + CARD_GAP) + stopOffset;
  const lastCard = useRef(0);
  const [stopped, setStopped] = useState(false);
  // One tick each time a new card crosses the marker.
  const onUpdate = (latest: { x?: number | string }) => {
    const card = Math.floor((-Number(latest.x ?? 0) + CARD_WIDTH / 2) / (CARD_WIDTH + CARD_GAP));
    if (card !== lastCard.current) { lastCard.current = card; sfx.tick(); }
  };
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0b0c12] py-3" aria-hidden="true">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-16 bg-gradient-to-r from-[#0b0c12] to-transparent sm:w-28" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-16 bg-gradient-to-l from-[#0b0c12] to-transparent sm:w-28" />
      <div data-roulette-marker className="absolute inset-y-0 left-1/2 z-30 w-[3px] -translate-x-1/2 bg-[#ffa31a] shadow-[0_0_18px_4px_rgba(255,163,26,.5)]" />
      <div className="absolute left-1/2 top-0 z-30 h-0 w-0 -translate-x-1/2 border-x-[9px] border-t-[11px] border-x-transparent border-t-[#ffa31a]" />
      <div className="absolute bottom-0 left-1/2 z-30 h-0 w-0 -translate-x-1/2 border-x-[9px] border-b-[11px] border-x-transparent border-b-[#ffa31a]" />
      <motion.div
        className="flex w-max"
        style={{ gap: CARD_GAP, paddingLeft: `calc(50% - ${CARD_WIDTH / 2}px)` }}
        initial={{ x: 0 }}
        animate={{ x: -distance }}
        transition={{ duration: durationMs / 1000, ease: [0.12, 0.8, 0.14, 1] }}
        onUpdate={onUpdate}
        onAnimationComplete={() => { setStopped(true); onDone(); }}
      >
        {strip.map((entry, index) => {
          const color = reelColor(entry);
          return (
            <div key={index} data-roulette-card data-name={reelLabel(entry)} className={`shrink-0 rounded-lg border bg-[#191b26] p-1.5 transition-transform duration-300 ${stopped && index === WINNER_INDEX ? "winner-flash scale-105 border-white/40" : "border-white/[.07]"} ${stopped && index !== WINNER_INDEX ? "opacity-40" : ""}`} style={{ width: CARD_WIDTH, boxShadow: `inset 0 -3px 0 ${color}`, ["--win" as string]: color }}>
              {entry.kind === "item" ? <ItemThumb skin={entry.skin} className="h-24 w-full" /> : <CashCard cash={entry.cash} />}
              <div className="mt-1.5 truncate px-0.5 text-xs font-semibold text-white/80">{entry.kind === "item" ? entry.skin.weapon : "Demo balance"}</div>
              <div className="truncate px-0.5 pb-1 text-xs text-white/50">{entry.kind === "item" ? entry.skin.name : entry.cash.label}</div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
