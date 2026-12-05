"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Coins, Info, Layers, X, Zap } from "lucide-react";
import { useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { PriceNote, Usd, priceTitle } from "@/components/price";
import { CARD_WIDTH, Roulette, STRIP_LENGTH, WINNER_INDEX } from "@/components/roulette";
import { CaseArt, ItemThumb, SkinArt, rarityHex } from "@/components/skin-art";
import { useRotation } from "@/components/use-now";
import { cases } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import { events, eventKindLabel } from "@/lib/data/events";
import { cachedPools, formatChance, itemChance, rollDrop, tierOf, tierRank } from "@/lib/odds";

const byValue = (a: Skin, b: Skin) => itemValue(b.id) - itemValue(a.id);
import { CASE_MARGIN, caseExpectedValue, caseValueRange, coinsToUsd, formatCoins, formatUsd, itemValue } from "@/lib/economy";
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

      <section className="grid gap-5 rounded-2xl border border-white/10 bg-[#111612] p-4 md:grid-cols-[minmax(0,320px)_1fr] md:p-6" style={event ? { borderColor: `${event.accent}55` } : undefined}>
        <CaseArt item={item} accent={event?.accent} height="h-56 md:h-64" showMeta={false} />
        <div className="flex flex-col">
          {event && <div className="text-sm font-bold" style={{ color: event.accent }}>{eventKindLabel[event.kind]} event · {event.name}{live && <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#a3f65c] px-1.5 py-0.5 text-xs text-[#101510]"><Zap size={11} />XP ×{EVENT_XP_MULTIPLIER} this week</span>}</div>}
          <h1 className="display text-4xl font-black leading-none md:text-5xl">{item.name}</h1>
          <p className="mt-2 text-sm text-white/55">{item.description} {item.featuredSkinIds.length} items in this case.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {pools.map((p) => (
              <div key={p.tier} className="rounded-lg border border-white/10 bg-black/25 px-3 py-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: p.color }}><i className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.label}</div>
                <div className="text-lg font-bold tabular-nums">{p.chance.toFixed(2)}%</div>
                <div className="text-xs text-white/40">{p.fallback ?? `${p.items.length} item${p.items.length === 1 ? "" : "s"}`}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-lg bg-white/[.04] px-3 py-2"><div className="text-xs text-white/45">Items worth</div><div className="font-semibold tabular-nums" title={priceTitle}>{formatUsd(coinsToUsd(range.min))} – {formatUsd(coinsToUsd(range.max))}</div></div>
            <div className="rounded-lg bg-white/[.04] px-3 py-2"><div className="text-xs text-white/45">Average drop value</div><div className="font-semibold tabular-nums">{formatCoins(ev)}</div></div>
            <div className="col-span-2 rounded-lg bg-white/[.04] px-3 py-2 sm:col-span-1"><div className="text-xs text-white/45">Case price</div><div className="font-semibold tabular-nums">average × {CASE_MARGIN} → {formatCoins(item.coinCost)}</div></div>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-white/45"><Info size={13} className="mt-0.5 shrink-0" />Rarity odds are identical in every SKINOVA case; the price only reflects the value of the items inside and does not improve the odds. On average a case returns less than it costs.</p>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
            <button type="button" onClick={start} disabled={!hydrated || busy || !affordable} className="rounded-xl bg-[#a3f65c] px-6 py-3.5 text-base font-black text-[#101510] shadow-[0_0_30px_rgba(163,246,92,.25)] transition hover:bg-[#bdff86] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
              {busy ? "Opening…" : `Open for ◆ ${item.coinCost.toLocaleString("en-US")}`}
            </button>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-white/60"><input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} className="h-4 w-4 accent-[#a3f65c]" /> Fast spin</label>
            <span className="text-sm text-white/50">Balance: <strong className="text-white">◆ {hydrated ? state.coins.toLocaleString("en-US") : "—"}</strong></span>
          </div>
          {hydrated && !affordable && !busy && <p className="mt-2 text-sm text-amber-200/80">Not enough Nova Coins. Earn more for free in <Link href="/rewards" className="font-semibold underline">Rewards</Link>.</p>}
          {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
        </div>
      </section>

      <div id="opening-stage" className="scroll-mt-24">
        {phase.kind === "spinning" && (
          <div>
            <p className="mb-2 text-center text-sm font-semibold text-white/60">Opening {item.name}…</p>
            <Roulette strip={phase.strip} stopOffset={phase.offset} durationMs={duration} onDone={() => {
              const rank = tierRank[tierOf(phase.result) ?? "Mil-Spec"];
              sfx.reveal(rank);
              if (rank >= 3) confetti(rank === 4 ? ["#f6d477", "#ffe7a3", "#ffffff"] : ["#eb4b4b", "#ff9b9b", "#ffffff"]);
              window.setTimeout(() => setPhase({ kind: "result", result: phase.result, resolved: null }), reduceMotion ? 0 : 650);
            }} />
          </div>
        )}
      </div>

      <section aria-labelledby="contents-title">
        <h2 id="contents-title" className="text-lg font-bold">Case contents</h2>
        <PriceNote className="mb-3" />
        <div className="space-y-5">
          {[...pools].reverse().map((p) => (
            <div key={p.tier}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold" style={{ color: p.color }}>{p.label} · {p.chance.toFixed(2)}%</h3>
                <span className="text-xs text-white/45">{p.fallback ? `${p.fallback} · ` : ""}{formatChance(itemChance(p))} each</span>
              </div>
              {p.fromCatalogue ? (
                <details className="rounded-lg border border-white/[.07] bg-[#121713] p-3 text-sm text-white/55">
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
    <Link href={`/skin/${skin.id}`} className="block rounded-lg border border-white/[.06] bg-[#121713] p-1.5 transition hover:border-white/20">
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
          <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${diff >= 0 ? "bg-[#a3f65c]/15 text-[#c9ff9c]" : "bg-white/[.06] text-white/55"}`}>{diff >= 0 ? "+" : "−"}{formatCoins(Math.abs(diff)).replace("◆ ", "◆")} vs case price</span>
        </div>
        <p className="mt-1 text-xs text-white/40">From {caseName}. Approximate market reference, informational only only.</p>

        {resolved === null ? (
          <div className="mt-5 grid gap-2">
            <button type="button" onClick={onKeep} className="flex items-center justify-center gap-2 rounded-xl bg-[#a3f65c] px-4 py-3 text-base font-bold text-[#101510] hover:bg-[#bdff86]"><Layers size={18} /> Add to collection</button>
            <button type="button" onClick={onSell} className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white/85 hover:border-white/35"><Coins size={16} /> Sell for {formatCoins(value)}</button>
            <p className="text-xs text-white/40">Selling pays Nova Coins to open more cases. Closing this window keeps the item.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-2">
            <p className="rounded-lg bg-white/[.04] px-3 py-2 text-sm text-white/70">{resolved === "kept" ? "Added to your collection." : `Sold for ${formatCoins(value)} Nova Coins.`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/collection" className="rounded-xl border border-white/15 px-3 py-3 text-sm font-semibold hover:border-white/35">View collection</Link>
              <button type="button" onClick={onClose} className="rounded-xl border border-white/15 px-3 py-3 text-sm font-semibold hover:border-white/35">Back to case</button>
            </div>
            <button type="button" onClick={onAgain} disabled={!canOpenAgain} className="rounded-xl bg-white/[.07] px-3 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10 disabled:opacity-40">Open again · ◆ {cost.toLocaleString("en-US")}</button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
