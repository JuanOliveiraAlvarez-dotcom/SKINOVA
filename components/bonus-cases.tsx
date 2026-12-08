"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BadgeDollarSign, FastForward, Sparkles, Trophy, X } from "lucide-react";
import { ItemThumb } from "@/components/skin-art";
import { useDemo, type BonusCaseResult } from "@/components/demo-store";
import { formatMoney, itemValue } from "@/lib/economy";
import { bonusCaseJackpotChance, bonusCaseMissChance, bonusCaseSkin, bonusCases, type BonusCase } from "@/lib/data/bonus-cases";
import type { Skin } from "@/types/catalog";
import { useT } from "@/components/i18n";

type ReelToken = { kind: "skin"; skin: Skin } | { kind: "profit"; profit: number } | { kind: "miss" };
type ActiveReveal = { item: BonusCase; result: Exclude<BonusCaseResult, { error: string }> };
const WIN_INDEX = 19;
const percent = (chance: number) => `${(chance * 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}%`;

function Token({ token }: { token: ReelToken }) {
  const tx = useT();
  if (token.kind === "miss") return <div className="grid h-[112px] w-[128px] shrink-0 place-items-center rounded-xl border border-white/10 bg-[#111c15] text-center"><div><div className="display text-lg font-black text-white/60">{tx("NO DROP")}</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.16em] text-white/30">{tx("demo result")}</div></div></div>;
  if (token.kind === "profit") {
    return <div className="grid h-[112px] w-[128px] shrink-0 place-items-center rounded-xl border border-[#e8ad3e]/35 bg-[#231a0b] text-center shadow-[0_0_24px_rgba(232,173,62,.1)]">
      <div><BadgeDollarSign className="mx-auto text-[#ffd27a]" size={28} /><div className="display mt-1 text-xl font-black text-[#ffd27a]">+${(token.profit / 100).toFixed(0)}</div><div className="text-[9px] font-bold uppercase tracking-[.16em] text-white/40">{tx("demo bonus")}</div></div>
    </div>;
  }
  return <div className="w-[128px] shrink-0 rounded-xl border border-white/10 bg-[#111c15] p-1.5">
    <ItemThumb skin={token.skin} className="h-[78px] w-full" />
    <div className="mt-1 truncate text-center text-[10px] font-bold">{token.skin.weapon}</div>
    <div className="truncate text-center text-[9px] text-white/45">{token.skin.name}</div>
  </div>;
}

function CaseVisual({ item }: { item: BonusCase }) {
  const tx = useT();
  const spotlight = bonusCaseSkin(item.jackpotSkinId)!;
  return <div className="relative mb-4 h-[166px] overflow-hidden rounded-xl border bg-[#11131b]" style={{ borderColor: `${item.accent}40`, background: `radial-gradient(ellipse at 50% 70%, ${item.accentSoft}, transparent 65%), linear-gradient(135deg,#202330,#101118 75%)` }}>
    <div className="absolute inset-0 opacity-30" style={{ backgroundImage: `linear-gradient(135deg, transparent 47%, ${item.accent}30 48%, transparent 49%), linear-gradient(45deg, transparent 47%, ${item.accent}20 48%, transparent 49%)`, backgroundSize: "34px 34px" }} />
    <div className="absolute inset-x-0 top-0 h-1" style={{ background: item.accent, boxShadow: `0 0 20px ${item.accent}` }} />
    <div className="absolute left-3 top-3 rounded border px-2 py-1 text-[9px] font-black uppercase tracking-[.2em]" style={{ color: item.accent, borderColor: `${item.accent}45`, background: "#0a120dcc" }}>{item.tier}</div>
    <div className="absolute right-3 top-3 text-[9px] font-bold uppercase tracking-[.18em] text-white/30">{tx("CS2 · BONUS DROP")}</div>
    <div className="absolute inset-x-0 bottom-2 mx-auto h-2/3 w-4/5 opacity-20 blur-2xl" style={{ background: item.accent }} />
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-center">
      <ItemThumb skin={spotlight} className="h-[122px] w-[82%] bg-transparent" />
    </div>
    <div className="absolute bottom-2 left-3 rounded bg-black/55 px-2 py-1 text-[9px] font-bold uppercase tracking-[.14em] text-white/55">{tx("Featured CS2 item")}</div>
    <div className="absolute bottom-2 right-3 rounded bg-black/55 px-2 py-1 text-[10px] font-black text-white/75">{formatMoney(itemValue(spotlight.id))}</div>
  </div>;
}

export function BonusCases({ bare = false }: { bare?: boolean } = {}) {
  const tx = useT();
  const { state, hydrated, openBonusCase, settleReveal } = useDemo();
  const [active, setActive] = useState<ActiveReveal | null>(null);
  const [stage, setStage] = useState<"spinning" | "result" | null>(null);
  const [targetX, setTargetX] = useState<number | null>(null);
  const [error, setError] = useState("");
  const viewportRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);

  const tokens = useMemo((): ReelToken[] => {
    if (!active) return [];
    const resultToken: ReelToken = active.result.kind === "profit"
      ? { kind: "profit", profit: active.result.profit }
      : active.result.kind === "miss"
        ? { kind: "miss" }
        : { kind: "skin", skin: active.result.skin };
    // Every outcome shows up several times on the strip, so the card under the marker never gives the result away.
    const fillers: ReelToken[] = [
      { kind: "profit", profit: active.item.profit },
      { kind: "skin", skin: bonusCaseSkin(active.item.jackpotSkinId)! },
      { kind: "miss" },
      { kind: "profit", profit: active.item.profit },
      { kind: "skin", skin: bonusCaseSkin(active.item.betterSkinId)! },
      { kind: "miss" },
      { kind: "profit", profit: active.item.profit }
    ];
    return Array.from({ length: 24 }, (_, index) => index === WIN_INDEX ? resultToken : fillers[(index * 3) % fillers.length]);
  }, [active]);

  useEffect(() => {
    if (!active || stage !== "spinning" || targetX !== null) return;
    const frame = window.requestAnimationFrame(() => {
      const viewport = viewportRef.current?.getBoundingClientRect();
      const target = targetRef.current?.getBoundingClientRect();
      if (viewport && target) setTargetX(viewport.width / 2 - (target.left - viewport.left) - target.width / 2);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active, stage, targetX]);

  /** Pays the result out (once) and shows it. Used when the reel stops, on Skip and on Close. */
  const reveal = () => {
    if (active) settleReveal(active.result.revealId);
    setStage("result");
  };
  const close = () => {
    if (active) settleReveal(active.result.revealId);
    setActive(null); setStage(null); setTargetX(null);
  };

  const open = (item: BonusCase) => {
    setError("");
    const result = openBonusCase(item.id);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setTargetX(null);
    setActive({ item, result });
    setStage("spinning");
  };

  const odds = (item: BonusCase) => ({
    better: bonusCaseSkin(item.betterSkinId)!,
    jackpot: bonusCaseSkin(item.jackpotSkinId)!,
    jackpotChance: bonusCaseJackpotChance(item),
    missChance: bonusCaseMissChance(item)
  });

  return <section id="bonus-cases" className="scroll-mt-28" aria-labelledby={bare ? undefined : "bonus-cases-title"} aria-label={bare ? tx("Bonus cases") : undefined}>
    {!bare && <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.24em] text-[#e8ad3e]"><span className="h-px w-6 bg-[#e8ad3e]" />{tx("New mode · Demo dollars")}</div>
        <h2 id="bonus-cases-title" className="display mt-1 text-3xl font-black tracking-[.02em] md:text-4xl">{tx("Bonus cases")}</h2>
        <p className="mt-1 max-w-2xl text-sm text-white/45">{tx("Try for a clear demo-dollar bonus or a CS2 finish. Every outcome and probability is shown before opening.")}</p>
      </div>
      <div className="rounded-lg border border-white/[.07] bg-[#111c15] px-3 py-2 text-right">
        <div className="text-[9px] font-bold uppercase tracking-[.16em] text-white/35">{tx("Demo balance")}</div>
        <div className="text-sm font-black tabular-nums text-[#e8ad3e]">{hydrated ? formatMoney(state.coins) : "—"}</div>
      </div>
    </div>}

    <div className="grid gap-3 md:grid-cols-3">
      {bonusCases.map((item) => {
        const { better, jackpot, jackpotChance, missChance } = odds(item);
        const affordable = !hydrated || state.coins >= item.cost;
        return <article key={item.id} className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#141620] p-3 transition duration-300 hover:-translate-y-1 hover:border-white/20" style={{ boxShadow: `0 18px 45px -35px ${item.accent}` }}>
          <div className="absolute -right-14 -top-14 h-40 w-40 rounded-full opacity-15 blur-3xl transition group-hover:opacity-30" style={{ background: item.accent }} />
          <CaseVisual item={item} />
          <div className="relative flex items-start justify-between gap-2">
            <div><h3 className="display text-2xl font-black">{item.name}</h3><p className="mt-0.5 min-h-9 text-xs text-white/45">{tx(item.subtitle)}</p></div>
            <div className="rounded-lg border px-2 py-1 text-right" style={{ borderColor: `${item.accent}40`, background: item.accentSoft }}>
              <div className="text-[8px] font-bold uppercase tracking-[.14em] text-white/40">{tx("Bonus")}</div>
              <div className="display text-xl font-black" style={{ color: item.accent }}>+${(item.profit / 100).toFixed(0)}</div>
            </div>
          </div>
          <div className="my-3 h-px bg-white/[.07]" />
          <div className="space-y-2 text-[11px]">
            <div className="flex items-center justify-between"><span className="text-white/50">+{(item.profit / 100).toFixed(0)}{tx(" demo dollars")}</span><strong className="text-[#e8ad3e]">68%</strong></div>
            <div className="flex items-center justify-between gap-2"><span className="truncate text-white/50">{better.weapon} | {better.name}</span><strong className="shrink-0 text-cyan-200">4%</strong></div>
            <div className="flex items-center justify-between gap-2"><span className="truncate text-white/50">{jackpot.weapon} | {jackpot.name}</span><strong className="shrink-0 text-[#f6d477]">{percent(jackpotChance)}</strong></div>
            <div className="flex items-center justify-between"><span className="text-white/50">{tx("No prize")}</span><strong className="text-white/65">{percent(missChance)}</strong></div>
            <p className="pt-1 text-[10px] leading-snug text-white/40">{tx("Odds per opening. A probability is not a guarantee.")}</p>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-white/[.035] px-2.5 py-2">
            <span className="text-[9px] font-bold uppercase tracking-[.13em] text-white/40">{tx("Demo expected return")}</span>
            <span className="text-xs font-black text-white/75">95%</span>
          </div>
          <button type="button" onClick={() => open(item)} disabled={!hydrated || !affordable || !!active} className="mt-3 flex w-full items-center justify-between rounded-lg px-3 py-3 text-xs font-black uppercase tracking-[.1em] text-[#0a120d] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45" style={{ background: item.accent }}>
            <span>{!hydrated ? tx("Loading…") : !affordable ? tx("Need {0} more", [formatMoney(item.cost - state.coins)]) : tx("Open bonus case")}</span><span>{formatMoney(item.cost)} <ArrowRight size={14} className="ml-1 inline" /></span>
          </button>
          <p className="mt-2 text-center text-[9px] leading-relaxed text-white/30">{tx("Free demo only · No cash, purchases, transfers or Steam items.")}</p>
        </article>;
      })}
    </div>

    {error && <p role="alert" className="mt-3 rounded-lg border border-red-400/20 bg-red-950/20 px-3 py-2 text-xs text-red-200">{tx(error)}</p>}

    <AnimatePresence>
      {active && <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-labelledby="bonus-reveal-title">
        <motion.div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#11131a] p-4 shadow-2xl sm:p-6" initial={{ y: 18, scale: .97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, scale: .98 }}>
          <button type="button" aria-label={tx("Close reveal")} onClick={close} className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-white/50 hover:text-white"><X size={16} /></button>
          <div className="text-center">
            <div className="text-[10px] font-black uppercase tracking-[.22em]" style={{ color: active.item.accent }}>{tx("SKINOVA · ")}{active.item.tier}</div>
            <h2 id="bonus-reveal-title" className="display mt-1 text-3xl font-black">{stage === "result" ? tx("Drop revealed") : tx("Opening case")}</h2>
          </div>
          <div ref={viewportRef} className="relative mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#090a0f] py-3">
            <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-[2px] -translate-x-1/2 bg-[#e8ad3e] shadow-[0_0_18px_#e8ad3e]" />
            <motion.div ref={reelRef} className="flex w-max gap-2 px-2" animate={{ x: targetX ?? 0 }} transition={{ duration: stage === "result" ? 0 : 3, ease: [0.08, 0.82, 0.16, 1] }} onAnimationComplete={() => { if (stage === "spinning" && targetX !== null) reveal(); }}>
              {tokens.map((token, index) => <div key={index} ref={index === WIN_INDEX ? targetRef : undefined} className="shrink-0"><Token token={token} /></div>)}
            </motion.div>
          </div>
          {stage === "spinning" && <div className="mt-3 flex items-center justify-center gap-3 text-[10px] font-bold uppercase tracking-[.18em] text-white/35"><span>{tx("The result was decided before the reel started")}</span><button type="button" onClick={reveal} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-white/55 hover:bg-white/5 hover:text-white"><FastForward size={12} />{tx(" Skip")}</button></div>}
          {stage === "result" && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-xl border p-4 text-center" style={{ borderColor: `${active.item.accent}55`, background: active.item.accentSoft }}>
            {active.result.kind === "profit" ? <>
              <Sparkles className="mx-auto text-[#ffd27a]" size={22} />
              <div className="display mt-1 text-3xl font-black text-[#ffd27a]">+${(active.result.profit / 100).toFixed(2)}{tx(" demo dollars")}</div>
              <p className="mt-1 text-xs text-white/50">{tx("Your ")}{formatMoney(active.item.cost)}{tx(" entry came back plus the bonus: ")}{formatMoney(active.item.cost + active.result.profit)}{tx(" added to your demo balance.")}</p>
            </> : active.result.kind === "miss" ? <>
              <div className="display text-2xl font-black text-white/85">{tx("No prize this time")}</div>
              <p className="mt-1 text-xs text-white/50">{tx("The demo case entry was used. You can try another case with your free demo balance.")}</p>
            </> : <>
              {active.result.kind === "jackpot" ? <Trophy className="mx-auto text-[#f6d477]" size={22} /> : <Sparkles className="mx-auto" style={{ color: active.item.accent }} size={22} />}
              <div className="display mt-1 text-2xl font-black">{active.result.skin.weapon} | {active.result.skin.name}</div>
              <div className="mx-auto mt-2 max-w-xs"><ItemThumb skin={active.result.skin} className="h-28 w-full" /></div>
              <p className="mt-2 text-xs font-bold text-white/55">{active.result.kind === "jackpot" ? tx("JACKPOT · ") : tx("CS2 ITEM · ")}{active.result.wear ? `${active.result.wear} · ` : ""}{formatMoney(itemValue(active.result.skin.id, active.result.wear))}{tx(" informational demo reference")}</p>
              <p className="mt-1 text-[10px] text-white/35">{tx("Added to your collection. Items and displayed values have no real value and cannot be transferred.")}</p>
            </>}
            <button type="button" onClick={close} autoFocus className="mt-4 rounded-lg bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[.1em] text-white/80 hover:bg-white/15">{tx("Continue")}</button>
          </motion.div>}
        </motion.div>
      </motion.div>}
    </AnimatePresence>
  </section>;
}
