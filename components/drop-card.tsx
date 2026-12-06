"use client";

import { useEffect, useRef, useState } from "react";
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
      className={`drop-tile relative shrink-0 overflow-hidden rounded-xl border transition-all duration-500 ${state === "win" ? `z-10 scale-[1.06] ${mystery ? "gold-charge" : "winner-flash"}` : ""} ${state === "dim" ? "opacity-30 saturate-50" : ""}`}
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

/** Counts up to a cents value once `run` turns true. */
function useCountUp(target: number, run: boolean, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t0 = performance.now(); let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / ms); setV(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}

const SPARKS = Array.from({ length: 26 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 0.23) % 2.4, size: 3 + (i % 4), dur: 2.2 + (i % 5) * 0.35 }));

/**
 * Full-screen yellow reveal for knives and gloves, in three beats:
 * charge (the mystery card shakes harder while light gathers), burst (white-gold flash, shockwave
 * rings, screen shake, confetti) and showcase (item floats on rotating beams, holo sweep, value counts up).
 * Click anywhere or "Continue" to skip. Calls onDone once.
 */
export function GoldReveal({ skin, onDone, label = "Exclusive drop" }: { skin: Skin; onDone: () => void; label?: string }) {
  const [stage, setStage] = useState<"charge" | "burst" | "show">("charge");
  const doneRef = useRef(false);
  const finish = () => { if (doneRef.current) return; doneRef.current = true; onDone(); };
  const shown = stage !== "charge";
  const price = useCountUp(itemValue(skin.id), shown, 1100);
  useEffect(() => {
    sfx.charge();
    const burst = window.setTimeout(() => {
      setStage("burst");
      sfx.boom(); sfx.reveal(4);
      confetti([GOLD, "#fff1a8", "#ffffff", "#ffb300"], 200);
    }, 1500);
    const show = window.setTimeout(() => setStage("show"), 1900);
    const more = window.setTimeout(() => confetti([GOLD, "#fff1a8", "#ffb300"], 90), 2500);
    const done = window.setTimeout(finish, 5200);
    return () => { [burst, show, more, done].forEach((t) => window.clearTimeout(t)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}
      onClick={finish}
      className={`fixed inset-0 z-[75] grid cursor-pointer place-items-center overflow-hidden bg-[#070604]/90 backdrop-blur-md ${stage === "burst" ? "gold-shake" : ""}`}
      role="dialog" aria-modal="true" aria-label={`${label}: ${skin.weapon} | ${skin.name}`}
    >
      {/* gathering light, then full glow */}
      <motion.div className="pointer-events-none absolute inset-0" animate={{ opacity: shown ? 0.55 : [0, 0.35] }} transition={{ duration: shown ? 0.4 : 1.5 }} style={{ background: `radial-gradient(circle at 50% 48%, ${GOLD}66, transparent 58%)` }} />
      <div className={`gold-rays pointer-events-none absolute left-1/2 top-1/2 h-[170vmax] w-[170vmax] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-30"}`} />
      <div className={`gold-rays gold-rays-rev pointer-events-none absolute left-1/2 top-1/2 h-[120vmax] w-[120vmax] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 ${shown ? "opacity-70" : "opacity-0"}`} />
      {/* rising sparks */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {SPARKS.map((p, i) => <span key={i} className="gold-spark" style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />)}
      </div>
      {/* burst: flash + shockwaves */}
      <AnimatePresence>
        {stage === "burst" && <motion.div key="flash" initial={{ opacity: 1 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pointer-events-none absolute inset-0 bg-[#fff6cf]" />}
      </AnimatePresence>
      {shown && [0, 0.15, 0.3].map((d) => (
        <motion.span key={d} initial={{ scale: 0.2, opacity: 0.9 }} animate={{ scale: 4.5, opacity: 0 }} transition={{ duration: 1.1, delay: d, ease: "easeOut" }} className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border-4" style={{ borderColor: GOLD }} />
      ))}

      <div className="relative px-4 text-center">
        <div className="display flex justify-center gap-[0.04em] text-2xl font-black uppercase tracking-[.18em] md:text-5xl" style={{ color: GOLD, textShadow: `0 0 26px ${GOLD}, 0 0 60px ${GOLD}88` }}>
          {`★ ${label} ★`.split("").map((ch, i) => (
            <motion.span key={i} initial={{ opacity: 0, y: -24, scale: 1.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15 + i * 0.03, type: "spring", stiffness: 400, damping: 18 }}>{ch === " " ? "\u00a0" : ch}</motion.span>
          ))}
        </div>
        <div className="relative mx-auto mt-6 h-64 w-64 md:h-80 md:w-80" style={{ perspective: 1200 }}>
          <motion.div
            className="relative h-full w-full"
            style={{ transformStyle: "preserve-3d" }}
            initial={{ scale: 0.3, rotateY: 0 }}
            animate={shown ? { scale: 1, rotateY: 180, rotateZ: 0, y: [0, -10, 0] } : { scale: [0.3, 1.04, 0.96, 1.05], rotateZ: [0, -2, 2, -4, 4, -6, 6, -3, 0] }}
            transition={shown ? { rotateY: { duration: 0.75, ease: [0.2, 0.8, 0.2, 1] }, scale: { duration: 0.5 }, y: { duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.8 } } : { duration: 1.5, ease: "easeIn" }}
          >
            <div className="absolute inset-0 rounded-2xl" style={{ backfaceVisibility: "hidden", boxShadow: `0 0 ${shown ? 120 : 70}px ${GOLD}aa` }}><GoldMystery /></div>
            <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-2xl border-2 bg-[radial-gradient(circle_at_50%_40%,#3a2f0c,#120f06_70%)]" style={{ borderColor: GOLD, transform: "rotateY(180deg)", backfaceVisibility: "hidden", boxShadow: `0 0 110px ${GOLD}99, inset 0 0 60px ${GOLD}33` }}>
              <span className="absolute inset-8 rounded-full opacity-60 blur-3xl" style={{ background: GOLD }} />
              {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
              <img src={skin.image} alt="" className="relative w-[86%] object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,.7)]" />
              {shown && <span className="gold-holo pointer-events-none absolute inset-0" />}
              <span className="absolute left-3 top-3 rounded bg-black/40 px-2 py-0.5 text-[10px] font-black uppercase tracking-[.16em]" style={{ color: GOLD }}>★ Exclusive</span>
            </div>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={shown ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.45 }} className="mt-6">
          <div className="text-sm font-bold uppercase tracking-[.18em] text-white/60">★ {skin.weapon}</div>
          <div className="display text-4xl font-black md:text-5xl" style={{ color: "#fff1a8", textShadow: `0 0 24px ${GOLD}88` }}>{skin.name}</div>
          <div className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xl font-black tabular-nums" style={{ borderColor: `${GOLD}66`, color: GOLD, background: `${GOLD}14` }}>{formatMoney(price)}</div>
          <div><button type="button" onClick={(e) => { e.stopPropagation(); finish(); }} className="mt-5 rounded-xl px-8 py-3 text-sm font-black uppercase tracking-[.1em] text-[#2a1c00] shadow-[0_10px_30px_-8px_rgba(255,210,63,.8)] transition hover:brightness-110" style={{ background: `linear-gradient(180deg, #ffe680, ${GOLD} 50%, #e0a800)` }}>Continue</button></div>
        </motion.div>
        {!shown && <div className="mt-8 text-[11px] uppercase tracking-[.2em] text-white/30">Click to skip</div>}
      </div>
    </motion.div>
  );
}
