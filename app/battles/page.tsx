"use client";

import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Bot, Crown, Info, Minus, Plus, Swords, Trash2, User } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { BotBadge, CoinsWithUsd, PriceNote, Usd, rarityColor } from "@/components/price";
import { SkinArt } from "@/components/skin-art";
import { cases } from "@/lib/data/catalog";
import { formatMoney, itemValue } from "@/lib/economy";
import { cachedPools, rollDrop } from "@/lib/odds";
import { BATTLE_MAX_ROUNDS, type BattleResult } from "@/lib/trade";
import type { Skin } from "@/types/catalog";

const REVEAL_MS = 1500;

/** One player's slot for one round: cycles through the case's possible items, then shows the real drop. */
function Reel({ caseId, skin, spinning, revealed }: { caseId: string; skin: Skin; spinning: boolean; revealed: boolean }) {
  const [shown, setShown] = useState<Skin | null>(null);
  useEffect(() => {
    if (!spinning) return;
    const pools = cachedPools(caseById.get(caseId)!);
    const t = window.setInterval(() => setShown(rollDrop(pools)), 85);
    return () => window.clearInterval(t);
  }, [spinning, caseId]);
  if (!spinning && !revealed) return <div className="grid aspect-[4/3] place-items-center rounded-lg border border-dashed border-white/10 text-xs text-white/30">waiting</div>;
  const s = revealed ? skin : shown ?? skin;
  return (
    <div className={`rounded-lg border p-1 transition ${revealed ? "border-white/15" : "border-white/[.05] opacity-70 blur-[1px]"}`} style={revealed ? { boxShadow: `inset 0 -2px 0 ${rarityColor(skin)}` } : undefined}>
      <SkinArt skin={s} />
      {revealed && (
        <div className="px-1 pt-1 text-left">
          <div className="truncate text-xs font-semibold">{skin.weapon} | {skin.name}</div>
          <Usd skinId={skin.id} className="text-xs font-bold" />
        </div>
      )}
    </div>
  );
}

export default function BattlesPage() {
  const { state, hydrated, battle } = useDemo();
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState<string[]>([]);
  const [bots, setBots] = useState(1);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [step, setStep] = useState(0); // 2 × round (+1 while that round spins)
  const [error, setError] = useState<string | null>(null);
  const cost = picked.reduce((a, id) => a + caseById.get(id)!.coinCost, 0);
  const sorted = useMemo(() => [...cases].sort((a, b) => a.coinCost - b.coinCost), []);

  const rounds = result?.caseIds.length ?? 0;
  const finished = !!result && step >= rounds * 2;
  // Sound per revealed round, and a win/lose cue at the end.
  useEffect(() => {
    if (!result || step === 0) return;
    if (step >= rounds * 2) { if (result.winner === 0) { sfx.win(); confetti(); } else sfx.lose(); return; }
    if (step % 2 === 0) sfx.reveal(1); else sfx.click();
  }, [step, result, rounds]);
  useEffect(() => {
    if (!result || step >= rounds * 2) return;
    const t = window.setTimeout(() => setStep((s) => s + 1), step % 2 === 0 ? 250 : reduce ? 200 : REVEAL_MS);
    return () => window.clearTimeout(t);
  }, [result, step, rounds, reduce]);

  const start = () => {
    setError(null);
    const res = battle(picked, bots);
    if ("error" in res) { setError(res.error); return; }
    setResult(res);
    setStep(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const revealedTotals = result ? result.players.map((_, p) => result.drops.reduce((sum, round, r) => sum + (step > r * 2 + 1 || finished ? itemValue(round[p]) : 0), 0)) : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display flex items-center gap-2 text-4xl font-black"><Swords className="text-[#ffa31a]" /> Case battles</h1>
        <p className="mt-1 text-sm text-white/55">Everyone opens the same cases — the highest total value takes every item. Opponents are simulated <BotBadge />, not real players.</p>
      </div>

      {result ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{finished ? "Battle finished" : `Round ${Math.min(Math.floor(step / 2) + 1, rounds)} of ${rounds}`}</h2>
            <div className="text-sm text-white/50">{result.caseIds.map((id) => caseById.get(id)!.name).join(" · ")}</div>
          </div>
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${result.players.length}, minmax(0, 1fr))` }}>
            {result.players.map((name, p) => {
              const winner = finished && result.winner === p;
              return (
                <div key={p} className={`rounded-2xl border bg-[#171923] p-2 sm:p-3 ${winner ? "border-[#ffa31a]/70 shadow-[0_0_30px_rgba(255,163,26,.15)]" : "border-white/10"}`}>
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                    {p === 0 ? <User size={15} className="shrink-0 text-[#ffa31a]" /> : <Bot size={15} className="shrink-0 text-amber-200/75" />}
                    <span className="truncate">{p === 0 ? `${name} (you)` : name}</span>
                    {winner && <Crown size={15} className="ml-auto shrink-0 text-[#f6d477]" />}
                  </div>
                  {p > 0 && <div className="-mt-1 mb-2"><BotBadge /></div>}
                  <div className="text-lg font-black tabular-nums">{formatMoney(revealedTotals[p])}</div>
                  <div className="mt-2 space-y-2">
                    {result.drops.map((round, r) => (
                      <Reel key={r} caseId={result.caseIds[r]} skin={skinById.get(round[p])!} spinning={!finished && step === r * 2 + 1} revealed={finished || step > r * 2 + 1} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {finished && (
            <div className={`rounded-2xl border p-4 text-center ${result.winner === 0 ? "border-[#ffa31a]/50 bg-[#ffa31a]/[.07]" : "border-white/10 bg-[#171923]"}`}>
              <div className="text-xl font-black">{result.winner === 0 ? "You win the battle!" : `${result.players[result.winner]} (sim bot) wins`}</div>
              <p className="text-sm text-white/60">
                {result.winner === 0
                  ? <>All {result.drops.flat().length} items — <CoinsWithUsd coins={result.totals.reduce((a, b) => a + b, 0)} /> — were added to your collection.</>
                  : "The bot takes the items this time."}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => { setResult(null); setStep(0); }} className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/35">Change setup</button>
                <button type="button" onClick={start} disabled={state.coins < cost} className="rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-bold text-[#1a1206] disabled:opacity-40">Same battle again · {formatMoney(cost)}</button>
              </div>
              {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
            </div>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
            <h2 className="font-bold">1 · Add cases <span className="text-sm font-normal text-white/45">(up to {BATTLE_MAX_ROUNDS} rounds)</span></h2>
            <div className="mt-3 grid max-h-[560px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-4">
              {sorted.map((c) => (
                <button key={c.id} type="button" onClick={() => picked.length < BATTLE_MAX_ROUNDS && setPicked([...picked, c.id])} disabled={picked.length >= BATTLE_MAX_ROUNDS} className="rounded-xl border border-white/[.07] bg-black/20 p-2 text-left transition hover:border-white/25 disabled:opacity-40">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                  <img src={c.image} alt="" className="h-20 w-full object-contain" />
                  <div className="mt-1 truncate text-sm font-semibold">{c.name}</div>
                  <div className="flex items-center justify-between text-xs"><span className="font-bold text-[#ffc670]">{formatMoney(c.coinCost)}</span><Plus size={14} className="text-white/45" /></div>
                </button>
              ))}
            </div>
          </section>
          <section className="space-y-4 rounded-2xl border border-white/10 bg-[#171923] p-4 lg:sticky lg:top-20 lg:self-start">
            <div>
              <h2 className="font-bold">2 · Opponents</h2>
              <div className="mt-2 flex items-center gap-3">
                <button type="button" aria-label="Fewer bots" onClick={() => setBots(Math.max(1, bots - 1))} className="rounded-lg border border-white/15 p-2 hover:border-white/35"><Minus size={16} /></button>
                <span className="text-lg font-bold">{bots} bot{bots > 1 ? "s" : ""}</span>
                <button type="button" aria-label="More bots" onClick={() => setBots(Math.min(3, bots + 1))} className="rounded-lg border border-white/15 p-2 hover:border-white/35"><Plus size={16} /></button>
              </div>
              <p className="mt-1 text-xs text-white/45">{bots + 1} players · you win about 1 in {bots + 1} battles, but a win takes {bots + 1}× the items.</p>
            </div>
            <div>
              <h2 className="font-bold">3 · Rounds</h2>
              {picked.length === 0 ? <p className="mt-1 text-sm text-white/50">No cases yet — add some from the list.</p> : (
                <ol className="mt-2 space-y-1.5">
                  {picked.map((id, i) => (
                    <li key={`${id}-${i}`} className="flex items-center gap-2 rounded-lg bg-black/25 px-2 py-1.5 text-sm">
                      <span className="w-5 text-white/40">{i + 1}</span><span className="flex-1 truncate font-semibold">{caseById.get(id)!.name}</span>
                      <span className="tabular-nums text-white/60">{formatMoney(caseById.get(id)!.coinCost)}</span>
                      <button type="button" aria-label={`Remove round ${i + 1}`} onClick={() => setPicked(picked.filter((_, j) => j !== i))} className="text-white/40 hover:text-white"><Trash2 size={14} /></button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <button type="button" onClick={start} disabled={!hydrated || picked.length === 0 || state.coins < cost} className="w-full rounded-xl bg-[#ffa31a] px-4 py-3 font-black text-[#1a1206] hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:opacity-40">
              Start battle · {formatMoney(cost)}
            </button>
            {hydrated && cost > state.coins && <p className="text-sm text-amber-200/80">Not enough demo balance (balance {formatMoney(state.coins)}).</p>}
            {error && <p className="text-sm text-red-300">{error}</p>}
            <p className="flex items-start gap-1.5 text-xs text-white/45"><Info size={13} className="mt-0.5 shrink-0" />Each case uses its normal published odds. Ties go to a random tied player.</p>
          </section>
        </div>
      )}
      <PriceNote />
    </div>
  );
}
