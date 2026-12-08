"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Coins, FastForward, Info, Layers, Scale, X, Zap } from "lucide-react";
import { MAX_MULTI_OPEN, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { ItemTile, PRICE_TITLE, PriceNote, Usd, priceTitleVars } from "@/components/price";
import { CashCard, Roulette, STRIP_LENGTH, WINNER_INDEX, randomStop, reelColor } from "@/components/roulette";
import { GoldReveal } from "@/components/gold-reveal";
import { wearName } from "@/lib/wear";
import { ItemThumb, SkinArt, rarityHex } from "@/components/skin-art";
import { useRotation } from "@/components/use-now";
import { cases } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import { events, eventKindLabel } from "@/lib/data/events";
import { caseOdds, categoryProfiles, formatChance, itemChance, profitChance, rollCase, tierOf, tierRank, type CaseRoll } from "@/lib/odds";

const byValue = (a: Skin, b: Skin) => itemValue(b.id) - itemValue(a.id);
import { caseValueRange, coinsToUsd, formatMoney, formatUsd, itemValue } from "@/lib/economy";
import { EVENT_XP_MULTIPLIER } from "@/lib/progression";
import type { Skin } from "@/types/catalog";
import { useT } from "@/components/i18n";

/** Several cases at once: one compact reel per case, then a summary. Results are decided before the reels move. */
type MultiPhase = { kind: "multi"; strips: CaseRoll[][]; stops: number[]; rolls: CaseRoll[]; uids: string[]; revealId: string; stopped: number; settled: boolean; sold: string[]; cost: number };
type Phase = MultiPhase | { kind: "idle" } | { kind: "spinning"; strip: CaseRoll[]; stop: number; result: CaseRoll } | { kind: "gold"; result: CaseRoll & { kind: "item" } } | { kind: "result"; result: CaseRoll; resolved: null | "kept" | "sold"; balanceBefore: number };
const rollRank = (r: CaseRoll) => (r.kind === "cash" ? (r.cash.kind === "bonus" ? 3 : 1) : tierRank[tierOf(r.skin) ?? "Mil-Spec"]);

export function CaseView({ id }: { id: string }) {
  const tx = useT();
  const item = cases.find((c) => c.id === id)!;
  const event = events.find((e) => e.id === item.eventId);
  const odds = caseOdds(item);
  const pools = odds.pools;
  const { state, hydrated, openCase, resolveDrop, openMany, settleReveal, sellOwned } = useDemo();
  const [count, setCount] = useState(1);
  const rotation = useRotation();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [fast, setFast] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const live = !!item.eventId && rotation.live.includes(item.eventId);
  const totalCost = item.coinCost * count;
  const affordable = state.coins >= totalCost;
  const freeLeft = hydrated ? state.freeCases?.[item.id] ?? 0 : 0;
  const range = caseValueRange(item);
  const ev = odds.expectedValue;
  const balanceRef = useRef(0);

  // Leaving the page mid-drop keeps the item, so nothing is lost.
  const resolveRef = useRef(resolveDrop);
  resolveRef.current = resolveDrop;
  useEffect(() => () => { if (pendingRef.current) resolveRef.current("kept"); }, []);
  // Same for a multi-open left mid-spin: its items are paid out.
  const multiRef = useRef<MultiPhase | null>(null);
  multiRef.current = phase.kind === "multi" ? phase : null;
  const settleRef = useRef(settleReveal);
  settleRef.current = settleReveal;
  useEffect(() => () => { const m = multiRef.current; if (m && !m.settled) settleRef.current(m.revealId); }, []);

  /** All reels stopped (or Skip): pay the results and show the summary. */
  const settleMulti = useCallback(() => {
    setPhase((cur) => {
      if (cur.kind !== "multi" || cur.settled) return cur;
      settleReveal(cur.revealId);
      const best = Math.max(...cur.rolls.map(rollRank));
      sfx.reveal(best);
      if (best >= 3) confetti(best === 4 ? ["#f6d477", "#ffe7a3", "#ffffff"] : ["#eb4b4b", "#ff9b9b", "#ffffff"]);
      return { ...cur, settled: true, stopped: cur.rolls.length };
    });
  }, [settleReveal]);

  const startMulti = useCallback(() => {
    setError(null);
    const res = openMany(item, count);
    if ("error" in res) { setError(res.error); return; }
    const strips = res.rolls.map((r) => Array.from({ length: STRIP_LENGTH }, (_, i) => (i === WINNER_INDEX ? r : rollCase(item))));
    setPhase({ kind: "multi", strips, stops: res.rolls.map(() => randomStop()), rolls: res.rolls, uids: res.uids, revealId: res.revealId, stopped: 0, settled: false, sold: [], cost: totalCost });
    window.setTimeout(() => document.getElementById("opening-stage")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }, [item, count, openMany, totalCost]);

  const start = useCallback((free = false) => {
    if (count > 1 && !free) { startMulti(); return; }
    setError(null);
    balanceRef.current = state.coins - (free ? 0 : item.coinCost);
    const res = openCase(item, free);
    if ("error" in res) { setError(res.error); return; }
    pendingRef.current = true;
    // The outcome is already decided; filler cards are drawn with the same odds and never change it.
    const strip = Array.from({ length: STRIP_LENGTH }, (_, i) => (i === WINNER_INDEX ? res.roll : rollCase(item)));
    setPhase({ kind: "spinning", strip, stop: randomStop(), result: res.roll });
    window.setTimeout(() => document.getElementById("opening-stage")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }, [item, openCase, state.coins, count, startMulti]);

  const resolve = (outcome: "kept" | "sold") => {
    if (phase.kind !== "result" || phase.resolved) return;
    resolveDrop(outcome);
    if (outcome === "sold") sfx.coin();
    pendingRef.current = false;
    setPhase({ ...phase, resolved: outcome });
  };

  const closeResult = () => {
    if (phase.kind === "result" && !phase.resolved) resolveDrop("kept");
    pendingRef.current = false;
    setPhase({ kind: "idle" });
  };

  const duration = reduceMotion ? 600 : fast ? 1800 : 5600;
  const busy = phase.kind !== "idle";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} />{tx(" All cases")}</Link>
        <Link href={`/compare?c=${item.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white/60 hover:border-white/30 hover:text-white"><Scale size={14} />{tx(" Compare")}</Link>
      </div>

      <section className="relative overflow-hidden rounded-2xl border border-white/[.07] bg-[#11121a]" style={event ? { borderColor: `${event.accent}44` } : undefined}>
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(520px 260px at 50% 38%, ${event?.accent ?? "#ffa31a"}26, transparent 70%)` }} />
        <div className="relative px-4 pb-6 pt-5 md:px-8">
          <div className="text-center">
            {event && <div className="text-xs font-black uppercase tracking-[.14em]" style={{ color: event.accent }}>{tx(eventKindLabel[event.kind])}{tx(" event · ")}{event.name}{live && <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#ffa31a] px-1.5 py-0.5 text-[10px] text-[#1a1206]"><Zap size={10} />{tx("XP ×")}{EVENT_XP_MULTIPLIER}</span>}</div>}
            <h1 className="display text-4xl font-black leading-none md:text-6xl">{item.name}</h1>
            <p className="mx-auto mt-1 max-w-xl text-sm text-white/50">{tx(item.description)} {item.featuredSkinIds.length}{tx(" items.")}</p>
          </div>

          <div id="opening-stage" className="scroll-mt-24 my-5 flex min-h-[230px] items-center justify-center">
            {phase.kind === "multi" ? (
              <div className="w-full space-y-1.5">
                {!phase.settled ? (
                  <>
                    {phase.strips.map((strip, i) => (
                      <Roulette key={`${phase.revealId}-${i}`} size="sm" strip={strip} stop={phase.stops[i]} durationMs={duration + i * 250} accent={event?.accent} showGold onDone={() => {
                        setPhase((cur) => (cur.kind === "multi" ? { ...cur, stopped: cur.stopped + 1 } : cur));
                        if (i === phase.strips.length - 1) window.setTimeout(settleMulti, reduceMotion ? 0 : 700);
                      }} />
                    ))}
                    <div className="text-center"><button type="button" onClick={settleMulti} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-white/50 hover:bg-white/5 hover:text-white"><FastForward size={13} />{tx(" Skip")}</button></div>
                  </>
                ) : (
                  <MultiResult
                    phase={phase}
                    item={item}
                    balance={state.coins}
                    canOpenAgain={state.coins >= phase.cost}
                    onSell={(uids) => { sellOwned(uids); sfx.coin(); setPhase((cur) => (cur.kind === "multi" ? { ...cur, sold: [...cur.sold, ...uids] } : cur)); }}
                    onClose={() => setPhase({ kind: "idle" })}
                    onAgain={() => { setPhase({ kind: "idle" }); window.setTimeout(startMulti, 0); }}
                  />
                )}
              </div>
            ) : phase.kind === "spinning" ? (
              <div className="w-full">
                <Roulette strip={phase.strip} stop={phase.stop} durationMs={duration} accent={event?.accent} onDone={() => {
                  const result = phase.result;
                  // Knives and gloves get the yellow exclusive reveal before the result window.
                  if (result.kind === "item" && result.skin.goldTier && !reduceMotion) { window.setTimeout(() => setPhase({ kind: "gold", result }), 1000); return; }
                  const rank = rollRank(result);
                  sfx.reveal(rank);
                  if (result.kind === "cash") { if (result.cash.kind !== "partial") sfx.coin(); if (result.cash.kind === "bonus") confetti(["#ffa31a", "#ffd27a", "#ffffff"]); }
                  else if (rank >= 3) confetti(rank === 4 ? ["#f6d477", "#ffe7a3", "#ffffff"] : ["#eb4b4b", "#ff9b9b", "#ffffff"]);
                  window.setTimeout(() => {
                    // Demo-balance outcomes are credited as soon as they are revealed.
                    if (result.kind === "cash") { resolveDrop("kept"); pendingRef.current = false; }
                    setPhase({ kind: "result", result, resolved: result.kind === "cash" ? "kept" : null, balanceBefore: balanceRef.current });
                  }, reduceMotion ? 0 : 650);
                }} />
              </div>
            ) : (
              <div className="relative">
                <span className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-3xl" style={{ background: event?.accent ?? "#ffa31a" }} />
                {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                <img src={item.image} alt={tx("{0} case", [item.name])} className={`float-case relative ${item.imageFit === "contain" ? "h-56 w-auto object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,.7)]" : "h-52 w-52 rounded-3xl object-cover shadow-[0_24px_40px_-10px_rgba(0,0,0,.8)] ring-1 ring-white/10"}`} />
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/30 p-1" role="group" aria-label={tx("How many cases to open")}>
              {Array.from({ length: MAX_MULTI_OPEN }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" aria-pressed={count === n} disabled={busy} onClick={() => setCount(n)} className={`min-w-[44px] rounded-lg px-3 py-1.5 text-sm font-black tabular-nums transition disabled:opacity-40 ${count === n ? "bg-[#ffa31a] text-[#1a1206]" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>×{n}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {freeLeft > 0 && (
                <button type="button" onClick={() => start(true)} disabled={!hydrated || busy} className="min-w-[240px] rounded-xl border-2 border-[#3fd18c] bg-[#3fd18c]/15 px-8 py-4 text-base font-black uppercase tracking-[.06em] text-[#7ff0b8] transition hover:bg-[#3fd18c]/25 disabled:opacity-40">
                  {tx("Open free · battle pass ({0})", [freeLeft])}
                </button>
              )}
              <button type="button" onClick={() => start()} disabled={!hydrated || busy || !affordable} className="min-w-[240px] rounded-xl bg-[#ffa31a] px-8 py-4 text-base font-black uppercase tracking-[.06em] text-[#1a1206] shadow-[0_10px_30px_-8px_rgba(255,163,26,.7)] transition hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
                {busy ? tx("Opening…") : count > 1 ? tx("Open ×{0} for {1}", [count, formatMoney(totalCost)]) : tx("Open for {0}", [formatMoney(item.coinCost)])}
              </button>
              <button type="button" onClick={() => setFast(!fast)} aria-pressed={fast} className={`flex items-center gap-1.5 rounded-xl border px-4 py-4 text-sm font-bold uppercase tracking-wide transition ${fast ? "border-[#ffa31a]/60 bg-[#ffa31a]/10 text-[#ffc670]" : "border-white/10 text-white/55 hover:border-white/25"}`}><Zap size={15} />{tx("Fast")}</button>
            </div>
            {hydrated && !affordable && !busy && <p className="text-sm text-amber-200/80">{tx("Not enough demo balance")}{count > 1 ? tx(" for ×{0} (need {1} more)", [count, formatMoney(totalCost - state.coins)]) : ""}{tx(". Get more for free in ")}<Link href="/rewards" className="font-semibold underline">{tx("Rewards")}</Link>.</p>}
            {error && <p className="text-sm text-red-300">{tx(error)}</p>}
          </div>

          <div className="mx-auto mt-6 mb-1.5 max-w-4xl text-center text-[11px] font-bold uppercase tracking-[.14em] text-white/40">{tx("Exact odds of this case · ")}{odds.category}{tx(" profile: ")}{tx(categoryProfiles[odds.category].note)}</div>
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2 sm:grid-cols-5">
            {pools.map((p) => (
              <div key={p.tier} className="rounded-lg border border-white/[.07] bg-black/25 px-3 py-2 text-center" style={{ boxShadow: `inset 0 -2px 0 ${p.color}` }}>
                <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: p.color }}>{tx(p.label)}</div>
                <div className="text-lg font-black tabular-nums">{formatChance(p.chance)}</div>
                <div className="text-[11px] text-white/40">{tx(p.fallback) ?? tx("{0} item{1}", [p.items.length, p.items.length === 1 ? "" : "s"])}</div>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-2 grid max-w-4xl grid-cols-3 gap-2">
            {[
              { label: "Drop worth ≥ price", value: formatChance(profitChance(item)), color: "#3fd18c", note: "items at or above the case price" },
              { label: "★ Knife / gloves", value: formatChance(pools.find((p) => p.tier === "Gold")?.chance ?? 0), color: "#ffd23f", note: "exclusive yellow drop" },
              { label: "Average return", value: `${(odds.returnRate * 100).toFixed(1)}%`, color: "#ffa31a", note: tx("{0} per opening", [formatMoney(ev)]) }
            ].map((x) => (
              <div key={x.label} className="rounded-lg border border-white/[.07] bg-black/25 px-3 py-2 text-center" style={{ boxShadow: `inset 0 -2px 0 ${x.color}` }}>
                <div className="truncate text-[11px] font-bold uppercase tracking-wide" style={{ color: x.color }}>{tx(x.label)}</div>
                <div className="text-lg font-black tabular-nums">{x.value}</div>
                <div className="truncate text-[11px] text-white/40">{tx(x.note)}</div>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-2 flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-white/45">
            <span title={tx(PRICE_TITLE, priceTitleVars)}>{tx("Items worth ")}<strong className="text-white/75">{formatUsd(coinsToUsd(range.min))} – {formatUsd(coinsToUsd(range.max))}</strong></span>
            <span>{tx("No refunds: every opening is an item")}</span>
          </div>
          <p className="mx-auto mt-2 flex max-w-3xl items-start justify-center gap-1.5 text-center text-[11px] text-white/40"><Info size={12} className="mt-0.5 shrink-0" />{tx("The demo balance and every item are free and fictional: they cannot be transferred and have no economic value. No deposits, purchases, withdrawals or payments exist. Each case returns a little less than its price on average (95–97 %), so the balance cannot grow without limit. The animation is decided before it starts and never changes the odds. A probability is not a guarantee: every opening is independent, so a rare item can take many tries or never appear.")}</p>
        </div>
      </section>

      <section aria-labelledby="contents-title">
        <h2 id="contents-title" className="display text-center text-3xl font-black">{tx("Case contents")}</h2>
        <PriceNote className="mb-4 text-center" />
        <div className="space-y-5">
          {[...pools].reverse().map((p) => (
            <div key={p.tier}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold" style={{ color: p.color }}>{tx(p.label)} · {p.chance.toFixed(2)}%</h3>
                <span className="text-xs text-white/45">{p.fallback ? `${tx(p.fallback)} · ` : ""}{p.weights ? tx("fixed odds per item") : tx("{0} each", [formatChance(itemChance(p))])}</span>
              </div>
              {p.fromCatalogue ? (
                <details className="rounded-lg border border-white/[.07] bg-[#171923] p-3 text-sm text-white/55">
                  <summary className="cursor-pointer">{tx("This case has no own ")}{tx(p.label)}{tx(" items — show the ")}{p.items.length}{tx(" possible catalogue items")}</summary>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">{[...p.items].sort(byValue).map((s) => <ContentItem key={s.id} skin={s} chance={itemChance(p, s)} price={item.coinCost} />)}</div>
                </details>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">{[...p.items].sort(byValue).map((s) => <ContentItem key={s.id} skin={s} chance={itemChance(p, s)} price={item.coinCost} />)}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {phase.kind === "gold" && <GoldReveal key="gold" skin={phase.result.skin} wear={phase.result.kind === "item" ? phase.result.wear : undefined} pool={pools.find((p) => p.tier === "Gold")?.items ?? []} onDone={() => setPhase({ kind: "result", result: phase.result, resolved: null, balanceBefore: balanceRef.current })} />}
      </AnimatePresence>
      <AnimatePresence>
        {phase.kind === "result" && (
          <ResultDialog
            roll={phase.result}
            balanceBefore={phase.balanceBefore}
            balance={state.coins}
            caseName={item.name}
            resolved={phase.resolved}
            canOpenAgain={state.coins >= item.coinCost}
            cost={item.coinCost}
            onKeep={() => resolve("kept")}
            onSell={() => resolve("sold")}
            onClose={closeResult}
            onAgain={() => { setPhase({ kind: "idle" }); window.setTimeout(start, 0); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ContentItem({ skin, chance, price }: { skin: Skin; chance: number; price: number }) {
  const tx = useT();
  const above = itemValue(skin.id) >= price;
  return (
    <Link href={`/skin/${skin.id}`} className="relative block rounded-lg border border-white/[.06] bg-[#171923] p-1.5 transition hover:-translate-y-0.5 hover:border-white/20">
      {above && <span className="absolute right-2 top-2 z-10 rounded bg-[#3fd18c]/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#3fd18c] ring-1 ring-[#3fd18c]/30">{tx("≥ price")}</span>}
      <SkinArt skin={skin} />
      <div className="px-1 pt-2 text-xs text-white/50">{skin.weapon} · {weaponCategory(skin.weapon)}</div>
      <div className="truncate px-1 text-sm font-semibold">{skin.name}</div>
      <div className="flex items-baseline justify-between px-1 pb-1 text-xs tabular-nums"><Usd skinId={skin.id} className="font-semibold text-white/85" /><span className="text-white/45">{formatChance(chance)}</span></div>
    </Link>
  );
}

function ResultDialog({ roll, balanceBefore, balance, caseName, resolved, canOpenAgain, cost, onKeep, onSell, onClose, onAgain }: {
  roll: CaseRoll; balanceBefore: number; balance: number; caseName: string; resolved: null | "kept" | "sold"; canOpenAgain: boolean; cost: number;
  onKeep: () => void; onSell: () => void; onClose: () => void; onAgain: () => void;
}) {
  const tx = useT();
  const color = reelColor(roll);
  const value = roll.kind === "cash" ? roll.cash.amount : itemValue(roll.skin.id, roll.wear);
  const diff = value - cost;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const skin = roll.kind === "item" ? roll.skin : null;
  const received = roll.kind === "cash" ? tx("+{0} demo balance", [formatMoney(value)]) : resolved === "sold" ? tx("Sold for {0}", [formatMoney(value)]) : resolved === "kept" ? tx("Item worth {0} kept", [formatMoney(value)]) : tx("Item worth {0}", [formatMoney(value)]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <motion.div role="dialog" aria-modal="true" aria-labelledby="result-title" initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18 }} className="relative w-full max-w-md rounded-2xl border bg-[#12131b] p-5 text-center shadow-2xl" style={{ borderColor: `${color}88`, boxShadow: `0 0 60px ${color}40` }}>
        <button type="button" onClick={onClose} aria-label={tx("Close result")} className="absolute right-3 top-3 rounded-lg p-1.5 text-white/50 hover:bg-white/5 hover:text-white"><X size={18} /></button>
        <div className="text-sm font-bold uppercase tracking-wider" style={{ color }}>{roll.kind === "cash" ? tx("Demo balance outcome") : skin!.goldTier ? tx("★ Rare gold drop") : tx("{0} drop", [skin!.rarity])}</div>
        {roll.kind === "cash" ? (
          <>
            <div className="mx-auto mt-3 max-w-[220px]"><CashCard cash={roll.cash} className="h-40" /></div>
            <h2 id="result-title" className="display mt-3 text-3xl font-black leading-tight">{tx(roll.cash.label)}</h2>
            <p className="text-sm text-white/60">{roll.cash.multiplier}{tx("× the case price, added to your demo balance.")}</p>
          </>
        ) : (
          <>
            <div className={`mt-3 ${skin!.goldTier ? "gold-drop-reveal" : ""}`}><SkinArt skin={skin!} large /></div>
            <h2 id="result-title" className="display mt-3 text-3xl font-black leading-tight" style={skin!.goldTier ? { color: "#ffe7a3" } : undefined}>{skin!.name}</h2>
            <p className="text-sm text-white/60">{skin!.weapon} · {weaponCategory(skin!.weapon)} · <span style={{ color }}>{skin!.goldTier ? tx("Gold (knife/gloves)") : skin!.rarity}</span></p>
            {roll.kind === "item" && roll.wear && <p className="mt-1 text-sm font-bold text-white/80">{tx(wearName[roll.wear])}{roll.float != null && <span className="ml-1.5 font-semibold tabular-nums text-white/45">{tx("float ")}{roll.float.toFixed(6)}</span>}</p>}
          </>
        )}

        <div className="mt-4 grid grid-cols-3 gap-1.5 text-left text-xs">
          <div className="rounded-lg bg-white/[.04] px-2.5 py-2"><div className="text-white/45">{tx("Case cost")}</div><div className="text-sm font-black tabular-nums">−{formatMoney(cost)}</div></div>
          <div className="rounded-lg bg-white/[.04] px-2.5 py-2"><div className="text-white/45">{tx("You got")}</div><div className={`text-sm font-black tabular-nums ${diff >= 0 ? "text-[#3fd18c]" : ""}`}>{formatMoney(value)}</div></div>
          <div className="rounded-lg bg-white/[.04] px-2.5 py-2"><div className="text-white/45">{tx("Balance")}</div><div className="text-sm font-black tabular-nums">{formatMoney(balance)}</div></div>
        </div>
        <p className="mt-1.5 text-xs text-white/45">{received} · {diff >= 0 ? "+" : "−"}{formatMoney(Math.abs(diff))}{tx(" vs case price · balance before opening ")}{formatMoney(balanceBefore + cost)}</p>

        {resolved === null && skin ? (
          <div className="mt-4 grid gap-2">
            <button type="button" onClick={onKeep} className="flex items-center justify-center gap-2 rounded-xl bg-[#ffa31a] px-4 py-3 text-base font-bold text-[#1a1206] hover:bg-[#ffb84d]"><Layers size={18} />{tx(" Add to collection")}</button>
            <button type="button" onClick={onSell} className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white/85 hover:border-white/35"><Coins size={16} />{tx(" Sell for ")}{formatMoney(value)}</button>
            <p className="text-xs text-white/40">{tx("From ")}{caseName}{tx(". Selling adds the fictional dollar value to your balance. Closing this window keeps the item.")}</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-2">
            <div className="grid grid-cols-2 gap-2">
              <Link href="/collection" className="rounded-xl border border-white/15 px-3 py-3 text-sm font-semibold hover:border-white/35">{tx("View collection")}</Link>
              <button type="button" onClick={onClose} className="rounded-xl border border-white/15 px-3 py-3 text-sm font-semibold hover:border-white/35">{tx("Back to case")}</button>
            </div>
            <button type="button" onClick={onAgain} disabled={!canOpenAgain} className="rounded-xl bg-[#ffa31a] px-3 py-2.5 text-sm font-bold text-[#1a1206] hover:bg-[#ffb84d] disabled:opacity-40">{tx("Open again · ")}{formatMoney(cost)}</button>
          </div>
        )}
        <p className="mt-3 text-[10px] text-white/30">{tx("Free, fictional demo balance and items · not transferable · no economic value.")}</p>
      </motion.div>
    </motion.div>
  );
}

/** Summary after opening several cases: every item, the total, sell one or all, open again. */
function MultiResult({ phase, item, balance, canOpenAgain, onSell, onClose, onAgain }: {
  phase: MultiPhase; item: { name: string; coinCost: number }; balance: number; canOpenAgain: boolean;
  onSell: (uids: string[]) => void; onClose: () => void; onAgain: () => void;
}) {
  const tx = useT();
  const value = phase.rolls.reduce((a, r) => a + (r.kind === "cash" ? r.cash.amount : itemValue(r.skin.id, r.wear)), 0);
  const diff = value - phase.cost;
  const unsold = phase.rolls.flatMap((r, i) => (r.kind === "item" && !phase.sold.includes(phase.uids[i]) ? [phase.uids[i]] : []));
  const unsoldValue = phase.rolls.reduce((a, r, i) => a + (r.kind === "item" && unsold.includes(phase.uids[i]) ? itemValue(r.skin.id, r.wear) : 0), 0);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-white/10 bg-black/30 p-3 md:p-4" role="region" aria-label={tx("Opening results")}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[.16em] text-white/45">{phase.rolls.length}× {item.name}</div>
          <div className="display text-2xl font-black">{tx("You got ")}{formatMoney(value)}</div>
          <div className={`text-xs font-bold tabular-nums ${diff >= 0 ? "text-[#3fd18c]" : "text-white/50"}`}>{diff >= 0 ? "+" : "−"}{formatMoney(Math.abs(diff))}{tx(" vs ")}{formatMoney(phase.cost)}{tx(" spent · balance ")}{formatMoney(balance)}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          {unsold.length > 0 && <button type="button" onClick={() => onSell(unsold)} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-black uppercase tracking-wide hover:border-white/40">{tx("Sell all · ")}{formatMoney(unsoldValue)}</button>}
          <button type="button" onClick={onAgain} disabled={!canOpenAgain} className="rounded-lg bg-[#ffa31a] px-3 py-2 text-xs font-black uppercase tracking-wide text-[#1a1206] disabled:opacity-40">{tx("Open again · ")}{formatMoney(phase.cost)}</button>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-xs font-bold uppercase text-white/55 hover:bg-white/5 hover:text-white">{tx("Close")}</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {phase.rolls.map((r, i) => r.kind === "cash" ? (
          <div key={i} className="rounded-xl border border-white/[.07] bg-[#171923] p-1.5">
            <CashCard cash={r.cash} className="h-24" />
            <div className="px-1 pt-2 text-sm font-semibold">{tx(r.cash.label)}</div>
            <div className="px-1 text-sm font-bold text-[#3fd18c]">+{formatMoney(r.cash.amount)}{tx(" credited")}</div>
          </div>
        ) : (
          <ItemTile key={i} skin={r.skin} wear={r.wear} float={r.float} subtitle={phase.sold.includes(phase.uids[i]) ? tx("Sold for {0}", [formatMoney(itemValue(r.skin.id, r.wear))]) : tx("In your collection")}>
            {!phase.sold.includes(phase.uids[i]) && <button type="button" onClick={() => onSell([phase.uids[i]])} className="mt-1.5 w-full rounded-md border border-white/10 py-1 text-[11px] font-bold uppercase text-white/70 hover:border-white/30 hover:text-white">{tx("Sell ")}{formatMoney(itemValue(r.skin.id, r.wear))}</button>}
          </ItemTile>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-white/40">{tx("Every result was decided before the reels started, with the case's published odds. Opening more at once does not change the odds of each case. Demo dollars only.")}</p>
    </motion.div>
  );
}
