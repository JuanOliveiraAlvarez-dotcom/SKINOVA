"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { DropCard, rollColor } from "@/components/drop-card";
import { sfx } from "@/components/fx";
import { formatMoney } from "@/lib/economy";
import type { CaseRoll, CashOutcome } from "@/lib/odds";

export const WINNER_INDEX = 42;
export const STRIP_LENGTH = 50;
const SIZES = { lg: { w: 170, h: 190, gap: 8 }, sm: { w: 122, h: 138, gap: 6 } } as const;
/** Kept for callers that size things from the large card. */
export const CARD_WIDTH = SIZES.lg.w;

/** Random stop point inside the winning card, as a fraction in [-1, 1] of the safe half-width. */
export const randomStop = () => Math.random() * 2 - 1;

/** Demo-balance card used outside the reel (result dialog). */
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

export const reelColor = rollColor;
export const reelLabel = (r: CaseRoll) => (r.kind === "cash" ? `${r.cash.label} · ${formatMoney(r.cash.amount)}` : `${r.skin.weapon} | ${r.skin.name}`);

/**
 * Horizontal roulette. The strip is padded so card 0 starts centred under the marker; moving it by
 * WINNER_INDEX * (width + gap) centres the winner, and the stop jitter always stays inside that same card,
 * so the card under the marker is always the awarded result. Knives and gloves show as the yellow
 * "exclusive item" card; with `revealWinner` the winning card turns into the real item once stopped.
 */
export function Roulette({ strip, stop, durationMs, onDone, size = "lg", muted = false, revealWinner = false, accent = "#ffa31a", showGold = false }: {
  strip: CaseRoll[]; stop: number; durationMs: number; onDone: () => void; size?: "lg" | "sm"; muted?: boolean; revealWinner?: boolean; accent?: string; showGold?: boolean;
}) {
  const { w, h, gap } = SIZES[size];
  const distance = WINNER_INDEX * (w + gap) + stop * (w / 2 - 14);
  const lastCard = useRef(0);
  const [stopped, setStopped] = useState(false);
  const onUpdate = (latest: { x?: number | string }) => {
    if (muted) return;
    const card = Math.floor((-Number(latest.x ?? 0) + w / 2) / (w + gap));
    if (card !== lastCard.current) { lastCard.current = card; sfx.tick(); }
  };
  const winColor = rollColor(strip[WINNER_INDEX]);
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/[.07] bg-[#0b0c12] ${size === "lg" ? "py-4" : "py-2.5"}`} aria-hidden="true">
      <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: "repeating-linear-gradient(90deg, transparent 0 60px, rgba(255,255,255,.015) 60px 61px)" }} />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-12 bg-gradient-to-r from-[#0b0c12] to-transparent sm:w-32" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-12 bg-gradient-to-l from-[#0b0c12] to-transparent sm:w-32" />
      <div className="absolute inset-y-0 left-1/2 z-30 w-[2px] -translate-x-1/2" style={{ background: stopped ? winColor : accent, boxShadow: `0 0 16px 3px ${stopped ? winColor : accent}88` }} />
      <div className="absolute left-1/2 top-0 z-30 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[12px] border-x-transparent" style={{ borderTopColor: stopped ? winColor : accent }} />
      <div className="absolute bottom-0 left-1/2 z-30 h-0 w-0 -translate-x-1/2 border-x-[10px] border-b-[12px] border-x-transparent" style={{ borderBottomColor: stopped ? winColor : accent }} />
      {stopped && <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-3xl" style={{ width: w * 1.6, background: winColor }} />}
      <motion.div
        className="relative flex w-max"
        style={{ gap, paddingLeft: `calc(50% - ${w / 2}px)` }}
        initial={{ x: 0 }}
        animate={{ x: -distance }}
        transition={{ duration: durationMs / 1000, ease: [0.12, 0.8, 0.14, 1] }}
        onUpdate={onUpdate}
        onAnimationComplete={() => { setStopped(true); onDone(); }}
      >
        {strip.map((entry, index) => (
          <div key={index} data-roulette-card data-name={reelLabel(entry)}>
            <DropCard entry={entry} width={w} height={h} compact={size === "sm"} state={stopped ? (index === WINNER_INDEX ? "win" : "dim") : "idle"} hideGold={!showGold && !(revealWinner && stopped && index === WINNER_INDEX)} />
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/**
 * Vertical reel for battle columns. Same rule as the horizontal one: the strip moves by
 * WINNER_INDEX cards plus a jitter that stays inside the winning card, so the card on the marker is the drop.
 */
export function VerticalReel({ strip, stop, durationMs, onDone, muted = false, revealWinner = false, accent = "#ffa31a", cardH = 112, gap = 6, windowH = 300, showGold = false }: {
  strip: CaseRoll[]; stop: number; durationMs: number; onDone: () => void; muted?: boolean; revealWinner?: boolean; accent?: string; cardH?: number; gap?: number; windowH?: number; showGold?: boolean;
}) {
  const distance = WINNER_INDEX * (cardH + gap) + stop * (cardH / 2 - 12);
  const lastCard = useRef(0);
  const [stopped, setStopped] = useState(false);
  const winColor = rollColor(strip[WINNER_INDEX]);
  const onUpdate = (latest: { y?: number | string }) => {
    if (muted) return;
    const card = Math.floor((-Number(latest.y ?? 0) + cardH / 2) / (cardH + gap));
    if (card !== lastCard.current) { lastCard.current = card; sfx.tick(); }
  };
  return (
    <div className="relative overflow-hidden rounded-xl bg-[#0b0c12]" style={{ height: windowH }} aria-hidden="true">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-[#0b0c12] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#0b0c12] to-transparent" />
      <div className="absolute inset-x-0 top-1/2 z-30 h-[2px] -translate-y-1/2" style={{ background: stopped ? winColor : accent, boxShadow: `0 0 14px 2px ${stopped ? winColor : accent}88` }} />
      <div className="absolute left-0 top-1/2 z-30 h-0 w-0 -translate-y-1/2 border-y-[8px] border-l-[10px] border-y-transparent" style={{ borderLeftColor: stopped ? winColor : accent }} />
      <div className="absolute right-0 top-1/2 z-30 h-0 w-0 -translate-y-1/2 border-y-[8px] border-r-[10px] border-y-transparent" style={{ borderRightColor: stopped ? winColor : accent }} />
      <motion.div
        className="relative flex flex-col px-2"
        style={{ gap, paddingTop: windowH / 2 - cardH / 2 }}
        initial={{ y: 0 }}
        animate={{ y: -distance }}
        transition={{ duration: durationMs / 1000, ease: [0.12, 0.8, 0.14, 1] }}
        onUpdate={onUpdate}
        onAnimationComplete={() => { setStopped(true); onDone(); }}
      >
        {strip.map((entry, index) => (
          <DropCard key={index} entry={entry} width="100%" height={cardH} compact state={stopped ? (index === WINNER_INDEX ? "win" : "dim") : "idle"} hideGold={!showGold && !(revealWinner && stopped && index === WINNER_INDEX)} />
        ))}
      </motion.div>
    </div>
  );
}
