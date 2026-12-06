"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { GOLD, GoldMystery } from "@/components/drop-card";
import { confetti, sfx } from "@/components/fx";
import { Roulette, STRIP_LENGTH, WINNER_INDEX, randomStop } from "@/components/roulette";
import { formatMoney, itemValue } from "@/lib/economy";
import type { CaseRoll } from "@/lib/odds";
import type { Skin } from "@/types/catalog";
import type { Wear } from "@/lib/wear";
import { useT } from "@/components/i18n";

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

/**
 * Exclusive drop, CS2 style: the yellow card opens a second case that holds only the knives and gloves
 * this case can give. Its reel spins and stops on the item that was already decided (`skin`), then the
 * item is shown. `pool` = every knife/glove of the case (the reel's filler cards; the winner is `skin`).
 */
export function GoldReveal({ skin, pool, onDone, label = "Exclusive drop", wear }: { skin: Skin; pool: Skin[]; onDone: () => void; label?: string; wear?: Wear }) {
  const tx = useT();
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<"open" | "spin" | "won">(reduce ? "won" : "open");
  const doneRef = useRef(false);
  const finish = () => { if (doneRef.current) return; doneRef.current = true; onDone(); };
  const options = useMemo(() => {
    const list = pool.length ? pool : [skin];
    return [...new Map([...list, skin].map((s) => [s.id, s])).values()].sort((a, b) => itemValue(b.id) - itemValue(a.id));
  }, [pool, skin]);
  const strip = useMemo<CaseRoll[]>(() => Array.from({ length: STRIP_LENGTH }, (_, i) => ({ kind: "item" as const, skin: i === WINNER_INDEX ? skin : options[Math.floor(Math.random() * options.length)] })), [options, skin]);
  const stop = useMemo(() => randomStop(), []);
  const price = useCountUp(itemValue(skin.id, wear), stage === "won", 1000);

  useEffect(() => {
    if (stage !== "open") return;
    sfx.reveal(2);
    const t = window.setTimeout(() => setStage("spin"), 1300);
    return () => window.clearTimeout(t);
  }, [stage]);
  useEffect(() => {
    if (stage !== "won") return;
    sfx.reveal(4);
    confetti([GOLD, "#fff1a8", "#ffffff"], 90);
    const t = window.setTimeout(finish, 4200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#070604]/92 px-3 py-6 backdrop-blur-md"
      role="dialog" aria-modal="true" aria-label={`${label}: ${skin.weapon} | ${skin.name}`}
    >
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${GOLD}2e, transparent 60%)` }} />
      <div className={`gold-rays pointer-events-none absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 ${stage === "won" ? "opacity-60" : "opacity-20"}`} />

      <div className="relative w-full max-w-5xl text-center">
        <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="display text-2xl font-black uppercase tracking-[.18em] md:text-4xl" style={{ color: GOLD, textShadow: `0 0 24px ${GOLD}aa` }}>
          ★ {tx(label)} ★
        </motion.div>
        <div className="mt-1 text-xs font-semibold uppercase tracking-[.18em] text-white/45">
          {stage === "open" ? tx("Opening the exclusive case…") : stage === "spin" ? tx("{0} possible item{1}", [options.length, options.length === 1 ? "" : "s"]) : tx("Exclusive item unlocked")}
        </div>

        {/* stage 1: the yellow card lifts open */}
        {stage === "open" && (
          <div className="relative mx-auto mt-8 h-56 w-48" style={{ perspective: 900 }}>
            <motion.div className="absolute inset-0" initial={{ scale: 0.6, rotateX: 0 }} animate={{ scale: [0.6, 1.05, 1], rotateX: [0, 0, -75], y: [0, 0, -40], opacity: [1, 1, 0] }} transition={{ duration: 1.3, times: [0, 0.45, 1], ease: "easeInOut" }} style={{ transformOrigin: "50% 0%" }}>
              <div className="h-full w-full rounded-2xl shadow-[0_0_70px_rgba(255,210,63,.6)]"><GoldMystery /></div>
            </motion.div>
          </div>
        )}

        {/* stage 2/3: the exclusive reel */}
        {stage !== "open" && (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mt-5">
            <div className="rounded-2xl p-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }}>
              <Roulette strip={strip} stop={stop} durationMs={reduce ? 300 : 5200} accent={GOLD} showGold onDone={() => setStage("won")} />
            </div>
            {/* the options of the exclusive case */}
            <div className="mx-auto mt-3 flex max-w-3xl flex-wrap justify-center gap-1.5">
              {options.slice(0, 12).map((s) => (
                <div key={s.id} className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 transition ${stage === "won" && s.id === skin.id ? "border-[#ffd23f] bg-[#ffd23f]/15" : "border-white/[.07] bg-black/30"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                  <img src={s.image} alt="" className="h-6 w-9 object-contain" />
                  <span className="text-[10px] font-bold text-white/70">{s.weapon}</span>
                  <span className="text-[10px] font-black tabular-nums" style={{ color: GOLD }}>{formatMoney(itemValue(s.id))}</span>
                </div>
              ))}
              {options.length > 12 && <span className="self-center text-[11px] font-bold text-white/40">+{options.length - 12}{tx(" more")}</span>}
            </div>
          </motion.div>
        )}

        {stage === "won" && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-5">
            <div className="flex items-center justify-center gap-1.5 text-sm font-bold uppercase tracking-[.18em] text-white/60"><Star size={14} className="fill-[#ffd23f] text-[#ffd23f]" /> {skin.weapon}</div>
            <div className="display text-4xl font-black md:text-5xl" style={{ color: "#fff1a8", textShadow: `0 0 24px ${GOLD}88` }}>{skin.name}</div>
            <div className="mx-auto mt-2 inline-flex rounded-full border px-4 py-1.5 text-xl font-black tabular-nums" style={{ borderColor: `${GOLD}66`, color: GOLD, background: `${GOLD}14` }}>{formatMoney(price)}</div>
            <div><button type="button" onClick={finish} className="mt-4 rounded-xl px-8 py-3 text-sm font-black uppercase tracking-[.1em] text-[#2a1c00] shadow-[0_10px_30px_-8px_rgba(255,210,63,.8)] transition hover:brightness-110" style={{ background: `linear-gradient(180deg, #ffe680, ${GOLD} 50%, #e0a800)` }}>{tx("Continue")}</button></div>
          </motion.div>
        )}
        {stage !== "won" && <button type="button" onClick={() => setStage("won")} className="mt-6 text-[11px] uppercase tracking-[.2em] text-white/30 hover:text-white/60">{tx("Skip animation")}</button>}
      </div>
    </motion.div>
  );
}
