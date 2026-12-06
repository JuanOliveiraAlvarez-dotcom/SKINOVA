"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Star } from "lucide-react";
import { confetti, sfx } from "@/components/fx";
import { rarityHex } from "@/components/skin-art";
import { formatMoney, itemValue } from "@/lib/economy";
import type { CaseRoll } from "@/lib/odds";
import type { Skin } from "@/types/catalog";

export const GOLD = "#ffd23f";

export const isGold = (r: CaseRoll) => r.kind === "item" && !!r.skin.goldTier;
export const rollColor = (r: CaseRoll) => (r.kind === "cash" ? r.cash.color : r.skin.goldTier ? GOLD : rarityHex(r.skin.rarity));

/** The yellow "exclusive item" card: like CS2, a knife or gloves stays hidden on the reel until revealed. */
export function GoldMystery({ compact = false }: { compact?: boolean }) {
  return (
    <div className="gold-mystery relative grid h-full w-full place-items-center overflow-hidden rounded-[10px]">
      <span className="gold-mystery-shine" aria-hidden="true" />
      <div className="relative text-center">
        <Star className={`mx-auto fill-[#3a2600] text-[#3a2600] ${compact ? "h-7 w-7" : "h-10 w-10"}`} strokeWidth={1.5} />
        <div className={`mt-1 font-black uppercase leading-tight tracking-[.12em] text-[#3a2600] ${compact ? "text-[8px]" : "text-[10px]"}`}>Exclusive<br />item</div>
      </div>
    </div>
  );
}

/**
 * Drop card used on every reel. `hideGold` shows knives/gloves as the yellow mystery card.
 * state: "win" lights the card up, "dim" fades it when another card won.
 */
export function DropCard({ entry, width, height, state = "idle", hideGold = true, compact = false }: {
  entry: CaseRoll; width: number; height: number; state?: "idle" | "win" | "dim"; hideGold?: boolean; compact?: boolean;
}) {
  const color = rollColor(entry);
  const mystery = hideGold && isGold(entry);
  return (
    <div
      className={`drop-tile relative shrink-0 overflow-hidden rounded-xl border transition-all duration-500 ${state === "win" ? "z-10 scale-[1.06] winner-flash" : ""} ${state === "dim" ? "opacity-30 saturate-50" : ""}`}
      style={{ width, height, borderColor: `${color}${state === "win" ? "cc" : "33"}`, background: `linear-gradient(180deg, #191b26 0%, #13141c 55%, ${color}2e 100%)`, ["--win" as string]: color }}
    >
      {mystery ? (
        <div className="absolute inset-1.5"><GoldMystery compact={compact} /></div>
      ) : (
        <>
          <span className="absolute left-1/2 top-[42%] h-[60%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-xl" style={{ background: color }} aria-hidden="true" />
          <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color, boxShadow: `0 0 14px ${color}` }} />
          <div className="relative flex h-full flex-col items-center px-2 pt-2">
            {entry.kind === "item" ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                <img src={entry.skin.image} alt="" draggable={false} className={`w-full flex-1 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,.65)] ${compact ? "max-h-[62%]" : "max-h-[64%]"}`} />
                <div className={`mt-auto w-full truncate text-center font-semibold text-white/55 ${compact ? "text-[9px]" : "text-[11px]"}`}>{entry.skin.weapon}</div>
                <div className={`w-full truncate pb-2 text-center font-bold ${compact ? "text-[10px]" : "text-xs"}`}>{entry.skin.name}</div>
              </>
            ) : (
              <>
                <div className="grid flex-1 place-items-center">
                  <div className={`grid place-items-center rounded-full border-2 font-black ${compact ? "h-10 w-10 text-lg" : "h-14 w-14 text-2xl"}`} style={{ borderColor: color, color, boxShadow: `0 0 22px ${color}66, inset 0 0 12px ${color}44` }}>$</div>
                </div>
                <div className={`w-full truncate text-center font-semibold text-white/55 ${compact ? "text-[9px]" : "text-[11px]"}`}>{entry.cash.label}</div>
                <div className={`w-full truncate pb-2 text-center font-black tabular-nums ${compact ? "text-[10px]" : "text-xs"}`}>{formatMoney(entry.cash.amount)}</div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Full-screen yellow reveal for knives and gloves: rays, the mystery card, then a flip to the item.
 * Click anywhere to skip. Calls onDone once.
 */
export function GoldReveal({ skin, onDone, label = "Exclusive drop" }: { skin: Skin; onDone: () => void; label?: string }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    sfx.reveal(2);
    const flip = window.setTimeout(() => {
      setFlipped(true);
      sfx.reveal(4);
      confetti([GOLD, "#fff1a8", "#ffffff", "#ffb300"], 160);
    }, 1300);
    const done = window.setTimeout(onDone, 3300);
    return () => { window.clearTimeout(flip); window.clearTimeout(done); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onDone}
      className="fixed inset-0 z-[75] grid cursor-pointer place-items-center overflow-hidden bg-black/85 backdrop-blur-sm"
      role="dialog" aria-modal="true" aria-label={`${label}: ${skin.weapon} | ${skin.name}`}
    >
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0.35] }} transition={{ duration: 1.2 }} className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, ${GOLD}55, transparent 60%)` }} />
      <div className="gold-rays pointer-events-none absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2" />
      <AnimatePresence>{flipped && <motion.div initial={{ opacity: 0.9, scale: 0.2 }} animate={{ opacity: 0, scale: 3 }} transition={{ duration: 0.9 }} className="pointer-events-none absolute h-64 w-64 rounded-full" style={{ background: GOLD }} />}</AnimatePresence>
      <div className="relative text-center">
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="display text-2xl font-black uppercase tracking-[.2em] md:text-4xl" style={{ color: GOLD, textShadow: `0 0 30px ${GOLD}` }}>★ {label} ★</motion.div>
        <div className="relative mx-auto mt-6 h-64 w-64 md:h-80 md:w-80" style={{ perspective: 1200 }}>
          <motion.div
            className="relative h-full w-full"
            style={{ transformStyle: "preserve-3d" }}
            initial={{ scale: 0.3, rotateY: 0 }}
            animate={flipped ? { scale: 1, rotateY: 180 } : { scale: [0.3, 1.05, 1], rotateY: 0, rotateZ: [0, -3, 3, -2, 2, 0] }}
            transition={flipped ? { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] } : { duration: 1.2 }}
          >
            <div className="absolute inset-0 rounded-2xl shadow-[0_0_80px_rgba(255,210,63,.6)]" style={{ backfaceVisibility: "hidden" }}><GoldMystery /></div>
            <div className="absolute inset-0 grid place-items-center rounded-2xl border-2 bg-gradient-to-b from-[#2a2410] to-[#120f06]" style={{ borderColor: GOLD, transform: "rotateY(180deg)", backfaceVisibility: "hidden", boxShadow: `0 0 90px ${GOLD}88, inset 0 0 60px ${GOLD}33` }}>
              <span className="absolute inset-8 rounded-full opacity-50 blur-3xl" style={{ background: GOLD }} />
              {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
              <img src={skin.image} alt="" className="relative w-[86%] object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,.7)]" />
            </div>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={flipped ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.35 }} className="mt-6">
          <div className="text-sm font-bold uppercase tracking-[.16em] text-white/60">★ {skin.weapon}</div>
          <div className="display text-4xl font-black" style={{ color: "#fff1a8" }}>{skin.name}</div>
          <div className="mt-1 text-lg font-black tabular-nums" style={{ color: GOLD }}>{formatMoney(itemValue(skin.id))}</div>
        </motion.div>
        <div className="mt-6 text-[11px] uppercase tracking-[.2em] text-white/30">Click to continue</div>
      </div>
    </motion.div>
  );
}
