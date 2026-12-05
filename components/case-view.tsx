"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Coins, Info, Layers, X, Zap } from "lucide-react";
import { useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { PriceNote, Usd, priceTitle } from "@/components/price";
import { CARD_WIDTH, Roulette, STRIP_LENGTH, WINNER_INDEX } from "@/components/roulette";
import { ItemThumb, SkinArt, rarityHex } from "@/components/skin-art";
import { useRotation } from "@/components/use-now";
import { cases } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import { events, eventKindLabel } from "@/lib/data/events";
import { cachedPools, formatChance, itemChance, rollDrop, tierOf, tierRank } from "@/lib/odds";

const byValue = (a: Skin, b: Skin) => itemValue(b.id) - itemValue(a.id);
import { caseExpectedValue, caseReturnPercent, caseValueRange, coinsToUsd, formatMoney, formatUsd, itemValue } from "@/lib/economy";
import { EVENT_XP_MULTIPLIER } from "@/lib/progression";
import type { Skin } from "@/types/catalog";

type Phase = { kind: "idle" } | { kind: "spinning"; strip: Skin[]; offset: number; result: Skin } | { kind: "result"; result: Skin; resolved: null | "kept" | "sold" };

export function CaseView({ id }: { id: string }) {
  const item = cases.find((c) => c.id === id)!;
  const event = events.find((e) => e.id === item.eventId);
  const pools = cachedPools(item);
  const { state, hydrated, openCase, resolveDrop } = useDemo();
  const rotation = useRotation();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [fast, setFast] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const live = !!item.eventId && rotation.live.includes(item.eventId);
  const affordable = state.coins >= item.coinCost;
  const range = caseValueRange(item);
  const ev = caseExpectedValue(item);

  // Leaving the page mid-drop keeps the item, so nothing is lost.
  const resolveRef = useRef(resolveDrop);
  resolveRef.current = resolveDrop;
  useEffect(() => () => { if (pendingRef.current) resolveRef.current("kept"); }, []);

  const start = useCallback(() => {
    setError(null);
    const res = openCase(item);
    if ("error" in res) { setError(res.error); return; }
    pendingRef.current = true;
    const strip = Array.from({ length: STRIP_LENGTH }, (_, i) => (i === WINNER_INDEX ? res.skin : rollDrop(pools)));
    setPhase({ kind: "spinning", strip, offset: Math.round((Math.random() * 2 - 1) * (CARD_WIDTH / 2 - 16)), result: res.skin });
    window.setTimeout(() => document.getElementById("opening-stage")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }, [item, openCase, pools]);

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
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} /> All cases</Link>

      <section className="relative overflow-hidden rounded-2xl border border-white/[.07] bg-[#11121a]" style={event ? { borderColor: `${event.accent}44` } : undefined}>
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(520px 260px at 50% 38%, ${event?.accent ?? "#ffa31a"}26, transparent 70%)` }} />
        <div className="relative px-4 pb-6 pt-5 md:px-8">
          <div className="text-center">
            {event && <div className="text-xs font-black uppercase tracking-[.14em]" style={{ color: event.accent }}>{eventKindLabel[event.kind]} event · {event.name}{live && <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#ffa31a] px-1.5 py-0.5 text-[10px] text-[#1a1206]"><Zap size={10} />XP ×{EVENT_XP_MULTIPLIER}</span>}</div>}
            <h1 className="display text-4xl font-black leading-none md:text-6xl">{item.name}</h1>
            <p className="mx-auto mt-1 max-w-xl text-sm text-white/50">{item.description} {item.featuredSkinIds.length} items.</p>
          </div>

          <div id="opening-stage" className="scroll-mt-24 my-5 flex min-h-[230px] items-center justify-center">
            {phase.kind === "spinning" ? (
              <div className="w-full">
                <Roulette strip={phase.strip} stopOffset={phase.offset} durationMs={duration} onDone={() => {
                  const rank = tierRank[tierOf(phase.result) ?? "Mil-Spec"];
                  sfx.reveal(rank);
                  if (rank >= 3) confetti(rank === 4 ? ["#f6d477", "#ffe7a3", "#ffffff"] : ["#eb4b4b", "#ff9b9b", "#ffffff"]);
                  window.setTimeout(() => setPhase({ kind: "result", result: phase.result, resolved: null }), reduceMotion ? 0 : 650);
                }} />
              </div>
            ) : (
              <div className="relative">
                <span className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-3xl" style={{ background: event?.accent ?? "#ffa31a" }} />
                {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                <img src={item.image} alt={`${item.name} case`} className={`float-case relative ${item.imageFit === "contain" ? "h-56 w-auto object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,.7)]" : "h-52 w-52 rounded-3xl object-cover shadow-[0_24px_40px_-10px_rgba(0,0,0,.8)] ring-1 ring-white/10"}`} />
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={start} disabled={!hydrated || busy || !affordable} className="min-w-[240px] rounded-xl bg-[#ffa31a] px-8 py-4 text-base font-black uppercase tracking-[.06em] text-[#1a1206] shadow-[0_10px_30px_-8px_rgba(255,163,26,.7)] transition hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
                {busy ? "Opening…" : `Open for ${formatMoney(item.coinCost)}`}
              </button>
              <button type="button" onClick={() => setFast(!fast)} aria-pressed={fast} className={`flex items-center gap-1.5 rounded-xl border px-4 py-4 text-sm font-bold uppercase tracking-wide transition ${fast ? "border-[#ffa31a]/60 bg-[#ffa31a]/10 text-[#ffc670]" : "border-white/10 text-white/55 hover:border-white/25"}`}><Zap size={15} />Fast</button>
            </div>
            {hydrated && !affordable && !busy && <p className="text-sm text-amber-200/80">Not enough demo balance. Get more for free in <Link href="/rewards" className="font-semibold underline">Rewards</Link>.</p>}
            {error && <p className="text-sm text-red-300">{error}</p>}
          </div>

          <div className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-2 sm:grid-cols-5">
            {pools.map((p) => (
              <div key={p.tier} className="rounded-lg border border-white/[.07] bg-black/25 px-3 py-2 text-center" style={{ boxShadow: `inset 0 -2px 0 ${p.color}` }}>
                <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: p.color }}>{p.label}</div>
                <div className="text-lg font-black tabular-nums">{p.chance.toFixed(2)}%</div>
                <div className="text-[11px] text-white/40">{p.fallback ?? `${p.items.length} item${p.items.length === 1 ? "" : "s"}`}</div>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-2 flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-white/45">
            <span title={priceTitle}>Items worth <strong className="text-white/75">{formatUsd(coinsToUsd(range.min))} – {formatUsd(coinsToUsd(range.max))}</strong></span>
            <span>Average drop <strong className="text-white/75">{formatMoney(ev)}</strong></span>
            <span>Average return <strong className="text-white/75">{caseReturnPercent(item).toFixed(1)}%</strong> of case cost</span>
          </div>
          <p className="mx-auto mt-2 flex max-w-3xl items-start justify-center gap-1.5 text-center text-[11px] text-white/35"><Info size={12} className="mt-0.5 shrink-0" />The average is calculated across many simulated openings; one opening can return more or less. Rarity odds stay the same across cases, so a higher price never improves them. Demo dollars and item values are fictional and cannot be withdrawn or transferred. The average does not guarantee any single result.</p>
        </div>
      </section>

      <section aria-labelledby="contents-title">
        <h2 id="contents-title" className="display text-center text-3xl font-black">Case contents</h2>
        <PriceNote className="mb-4 text-center" />
        <div className="space-y-5">
          {[...pools].reverse().map((p) => (
            <div key={p.tier}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold" style={{ color: p.color }}>{p.label} · {p.chance.toFixed(2)}%</h3>
                <span className="text-xs text-white/45">{p.fallback ? `${p.fallback} · ` : ""}{formatChance(itemChance(p))} each</span>
              </div>
              {p.fromCatalogue ? (
                <details className="rounded-lg border border-white/[.07] bg-[#171923] p-3 text-sm text-white/55">
                  <summary className="cursor-pointer">This case has no own {p.label} items — show the {p.items.length} possible catalogue items</summary>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">{[...p.items].sort(byValue).map((s) => <ContentItem key={s.id} skin={s} chance={itemChance(p)} />)}</div>
                </details>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">{[...p.items].sort(byValue).map((s) => <ContentItem key={s.id} skin={s} chance={itemChance(p)} />)}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {phase.kind === "result" && (
          <ResultDialog
            skin={phase.result}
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

function ContentItem({ skin, chance }: { skin: Skin; chance: number }) {
  return (
    <Link href={`/skin/${skin.id}`} className="block rounded-lg border border-white/[.06] bg-[#171923] p-1.5 transition hover:border-white/20">
      <SkinArt skin={skin} />
      <div className="px-1 pt-2 text-xs text-white/50">{skin.weapon} · {weaponCategory(skin.weapon)}</div>
      <div className="truncate px-1 text-sm font-semibold">{skin.name}</div>
      <div className="flex items-baseline justify-between px-1 pb-1 text-xs tabular-nums"><Usd skinId={skin.id} className="font-semibold text-white/85" /><span className="text-white/45">{formatChance(chance)}</span></div>
    </Link>
  );
}

function ResultDialog({ skin, caseName, resolved, canOpenAgain, cost, onKeep, onSell, onClose, onAgain }: {
  skin: Skin; caseName: string; resolved: null | "kept" | "sold"; canOpenAgain: boolean; cost: number;
  onKeep: () => void; onSell: () => void; onClose: () => void; onAgain: () => void;
}) {
  const color = skin.goldTier ? "#f6d477" : rarityHex(skin.rarity);
  const value = itemValue(skin.id);
  const diff = value - cost;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <motion.div role="dialog" aria-modal="true" aria-labelledby="result-title" initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18 }} className="relative w-full max-w-md rounded-2xl border bg-[#101511] p-5 text-center shadow-2xl" style={{ borderColor: `${color}88`, boxShadow: `0 0 60px ${color}40` }}>
        <button type="button" onClick={onClose} aria-label="Close result" className="absolute right-3 top-3 rounded-lg p-1.5 text-white/50 hover:bg-white/5 hover:text-white"><X size={18} /></button>
        <div className="text-sm font-bold uppercase tracking-wider" style={{ color }}>{skin.goldTier ? "★ Rare gold drop" : `${skin.rarity} drop`}</div>
        <div className={`mt-3 ${skin.goldTier ? "gold-drop-reveal" : ""}`}><SkinArt skin={skin} large /></div>
        <h2 id="result-title" className="display mt-3 text-3xl font-black leading-tight" style={skin.goldTier ? { color: "#ffe7a3" } : undefined}>{skin.name}</h2>
        <p className="text-sm text-white/60">{skin.weapon} · {weaponCategory(skin.weapon)} · <span style={{ color }}>{skin.goldTier ? "Gold (knife/gloves)" : skin.rarity}</span></p>
        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="text-2xl font-black"><Usd skinId={skin.id} /></span>
          <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${diff >= 0 ? "bg-[#ffa31a]/15 text-[#ffc670]" : "bg-white/[.06] text-white/55"}`}>{diff >= 0 ? "+" : "−"}{formatMoney(Math.abs(diff))} vs case price</span>
        </div>
        <p className="mt-1 text-xs text-white/40">From {caseName}. Approximate market reference for information only; this drop has no cash value.</p>

        {resolved === null ? (
          <div className="mt-5 grid gap-2">
            <button type="button" onClick={onKeep} className="flex items-center justify-center gap-2 rounded-xl bg-[#ffa31a] px-4 py-3 text-base font-bold text-[#1a1206] hover:bg-[#ffb84d]"><Layers size={18} /> Add to collection</button>
            <button type="button" onClick={onSell} className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white/85 hover:border-white/35"><Coins size={16} /> Sell for {formatMoney(value)}</button>
            <p className="text-xs text-white/40">Selling adds the fictional dollar value to your balance. Closing this window keeps the item.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-2">
            <p className="rounded-lg bg-white/[.04] px-3 py-2 text-sm text-white/70">{resolved === "kept" ? "Added to your collection." : `Sold for ${formatMoney(value)}.`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/collection" className="rounded-xl border border-white/15 px-3 py-3 text-sm font-semibold hover:border-white/35">View collection</Link>
              <button type="button" onClick={onClose} className="rounded-xl border border-white/15 px-3 py-3 text-sm font-semibold hover:border-white/35">Back to case</button>
            </div>
            <button type="button" onClick={onAgain} disabled={!canOpenAgain} className="rounded-xl bg-white/[.07] px-3 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10 disabled:opacity-40">Open again · {formatMoney(cost)}</button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
