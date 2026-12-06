"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Bot, Crown, Eye, RotateCcw, Skull, Swords, User, Zap } from "lucide-react";
import { caseById, skinById } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { BotBadge, rarityColor } from "@/components/price";
import { formatMoney, itemValue } from "@/lib/economy";
import { cachedPools, rollDrop, tierOf, tierRank } from "@/lib/odds";
import type { BattleResult } from "@/lib/trade";
import type { Skin } from "@/types/catalog";

// Vertical reel geometry. The strip is built so the drop sits at WIN_INDEX; moving it by
// WIN_INDEX * ITEM_H (minus the centring offset) puts the drop under the marker. The jitter stays
// inside that same card, so the card under the marker is always the real drop.
const ITEM_H = 104;
const VIEW_H = 250;
const STRIP = 34;
const WIN_INDEX = 28;
const CENTER = VIEW_H / 2 - ITEM_H / 2;

const playerColors = ["#ffa31a", "#4e9dff", "#ff4d6d", "#3fd18c"];

function VerticalReel({ caseId, drop, spinKey, durationMs, delayMs, muted, done }: { caseId: string; drop: Skin; spinKey: string; durationMs: number; delayMs: number; muted: boolean; done: boolean }) {
  const strip = useMemo(() => {
    const pools = cachedPools(caseById.get(caseId)!);
    return Array.from({ length: STRIP }, (_, i) => (i === WIN_INDEX ? drop : rollDrop(pools)));
    // spinKey changes every round: a fresh strip per spin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinKey]);
  const jitter = useMemo(() => Math.round((Math.random() * 2 - 1) * (ITEM_H / 2 - 14)), [spinKey]);
  const y = useMotionValue(CENTER);
  const last = useRef(-1);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    setStopped(false);
    y.set(CENTER);
    last.current = -1;
    const target = CENTER - WIN_INDEX * ITEM_H + jitter;
    const controls = animate(y, target, {
      duration: durationMs / 1000,
      delay: delayMs / 1000,
      ease: [0.15, 0.85, 0.2, 1],
      onUpdate: (v) => {
        if (muted) return;
        const card = Math.floor((CENTER - v + ITEM_H / 2) / ITEM_H);
        if (card !== last.current) { last.current = card; sfx.tick(); }
      },
      onComplete: () => setStopped(true)
    });
    return () => controls.stop();
  }, [spinKey, durationMs, delayMs, jitter, muted, y]);

  const color = rarityColor(drop);
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[.06] bg-[#0c0d13]" style={{ height: VIEW_H }} aria-hidden="true">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-[#0c0d13] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-[#0c0d13] to-transparent" />
      <motion.div style={{ y }} className="absolute inset-x-0 top-0">
        {strip.map((s, i) => {
          const c = rarityColor(s);
          const win = i === WIN_INDEX;
          return (
            <div key={i} className="flex items-center justify-center px-2" style={{ height: ITEM_H }}>
              <div className={`relative flex h-[92px] w-full flex-col items-center justify-center rounded-lg transition duration-300 ${stopped && !win ? "opacity-25" : ""}`} style={{ background: `radial-gradient(ellipse at 50% 60%, ${c}33, transparent 70%)` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                <img src={s.image} alt="" className={`h-16 w-full max-w-[150px] object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,.6)] transition duration-300 ${stopped && win ? "scale-110" : ""}`} />
                <div className="mt-0.5 w-full truncate text-center text-[10px] font-semibold text-white/70">{s.name}</div>
                <span className="absolute inset-x-3 bottom-0 h-[2px] rounded" style={{ background: c }} />
              </div>
            </div>
          );
        })}
      </motion.div>
      <div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: VIEW_H / 2 }}>
        <span className="absolute left-0 h-0 w-0 -translate-y-1/2 border-y-[7px] border-l-[9px] border-y-transparent border-l-[#ffa31a]" />
        <span className="absolute right-0 h-0 w-0 -translate-y-1/2 border-y-[7px] border-r-[9px] border-y-transparent border-r-[#ffa31a]" />
      </div>
      {done && <div className="absolute inset-x-2 z-20 rounded-lg winner-flash" style={{ top: CENTER + 6, height: ITEM_H - 12, ["--win" as string]: color }} />}
    </div>
  );
}

function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatMoney(v));
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: "easeOut" }); return () => c.stop(); }, [value, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

/**
 * Plays a battle round by round: every player's reel spins at once, then the drops are added to the
 * totals. The result is fixed before the first spin; the animation only reveals it.
 */
export function BattleArena({ result, spectator = false, fast = false, startAtRound = 0, onRecreate, onNew, recreateLabel, recreateDisabled }: {
  result: BattleResult; spectator?: boolean; fast?: boolean; startAtRound?: number;
  onRecreate?: () => void; onNew: () => void; recreateLabel?: string; recreateDisabled?: boolean;
}) {
  const reduce = useReducedMotion();
  const rounds = result.caseIds.length;
  const spinMs = reduce ? 250 : fast ? 1300 : 3400;
  const [round, setRound] = useState(Math.min(startAtRound, rounds)); // round currently spinning (=== rounds when finished)
  const [revealed, setRevealed] = useState(Math.min(startAtRound, rounds));
  const finished = revealed >= rounds;
  const runId = useRef(Math.random().toString(36).slice(2));

  useEffect(() => {
    if (round >= rounds) return;
    const reveal = window.setTimeout(() => {
      setRevealed(round + 1);
      const best = Math.max(...result.drops[round].map((id) => tierRank[tierOf(skinById.get(id)!) ?? "Mil-Spec"]));
      sfx.reveal(best);
    }, spinMs + 300 + (result.players.length - 1) * 90);
    const next = window.setTimeout(() => setRound(round + 1), spinMs + (reduce ? 500 : 1300));
    return () => { window.clearTimeout(reveal); window.clearTimeout(next); };
  }, [round, rounds, spinMs, reduce, result]);

  useEffect(() => {
    if (!finished || startAtRound >= rounds) return;
    const t = window.setTimeout(() => {
      if (spectator) { sfx.click(); return; }
      if (result.winner === 0) { sfx.win(); confetti(["#ffa31a", "#f6d477", "#ffffff"], 140); } else sfx.lose();
    }, 250);
    return () => window.clearTimeout(t);
  }, [finished, spectator, result.winner, startAtRound, rounds]);

  const totals = result.players.map((_, p) => result.drops.slice(0, revealed).reduce((a, r) => a + itemValue(r[p]), 0));
  const leader = revealed === 0 ? -1 : totals.indexOf(result.mode === "crazy" ? Math.min(...totals) : Math.max(...totals));
  const pot = result.totals.reduce((a, b) => a + b, 0);
  const potSoFar = totals.reduce((a, b) => a + b, 0);
  const cost = result.caseIds.reduce((a, id) => a + caseById.get(id)!.coinCost, 0);
  const n = result.players.length;

  return (
    <section className="space-y-3">
      {/* Header: mode, round tracker, pot */}
      <div className="rounded-2xl border border-white/[.07] bg-[#12131b] p-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            {result.mode === "crazy" ? <Skull size={18} className="text-[#ff4d6d]" /> : <Swords size={18} className="text-[#ffa31a]" />}
            <div>
              <div className="text-sm font-black uppercase tracking-[.08em]">{result.mode === "crazy" ? "Crazy mode" : "Classic battle"} · {result.players.map(() => "1").join("v")}</div>
              <div className="text-[11px] text-white/45">{result.mode === "crazy" ? "Lowest total takes every item" : "Highest total takes every item"}{spectator ? " · simulated bots" : ""}</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-4 text-right">
            <div><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">Round</div><div className="text-lg font-black tabular-nums">{Math.min(round + 1, rounds)}<span className="text-white/35">/{rounds}</span></div></div>
            <div><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">Pot</div><div className="text-lg font-black tabular-nums text-[#ffa31a]"><CountUp value={potSoFar} /></div></div>
            <div className="hidden sm:block"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">Cost / player</div><div className="text-lg font-black tabular-nums">{formatMoney(cost)}</div></div>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {result.caseIds.map((id, r) => {
            const c = caseById.get(id)!;
            const state = r < revealed ? "done" : r === round ? "live" : "next";
            return (
              <div key={r} className={`relative flex w-[74px] shrink-0 flex-col items-center rounded-lg border px-1 pb-1 pt-1.5 transition ${state === "live" ? "border-[#ffa31a] bg-[#ffa31a]/10" : state === "done" ? "border-white/10 opacity-50" : "border-white/[.06]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                <img src={c.image} alt={c.name} className="h-9 w-auto object-contain" />
                <div className="w-full truncate text-center text-[9px] font-bold uppercase text-white/60">{c.name}</div>
                {state === "live" && !finished && <motion.span layoutId={`live-${runId.current}`} className="absolute -bottom-1 left-1/2 h-1 w-6 -translate-x-1/2 rounded-full bg-[#ffa31a]" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Player columns */}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {result.players.map((name, p) => {
          const isYou = !spectator && p === 0;
          const won = finished && result.winner === p;
          const lost = finished && result.winner !== p;
          const color = playerColors[p];
          return (
            <div key={p} className={`relative rounded-2xl border bg-[#12131b] p-1.5 transition duration-500 sm:p-2 ${won ? "border-[#f6d477]/70 shadow-[0_0_40px_rgba(246,212,119,.18)]" : "border-white/[.07]"} ${lost ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-2 px-1 pb-2 pt-1">
                <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `${color}22`, color, boxShadow: `inset 0 0 0 1px ${color}55` }}>
                  {isYou ? <User size={16} /> : <Bot size={16} />}
                  {(won || (!finished && leader === p)) && <Crown size={13} className="absolute -right-1.5 -top-2 text-[#f6d477] drop-shadow" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold sm:text-sm">{isYou ? `${name} (you)` : name}</div>
                  {!isYou && <BotBadge />}
                </div>
              </div>
              <div className="mb-2 rounded-lg bg-black/30 px-2 py-1.5 text-center">
                <CountUp value={totals[p]} className={`text-sm font-black tabular-nums sm:text-lg ${won ? "text-[#f6d477]" : ""}`} />
              </div>
              {!finished ? (
                <VerticalReel key={`${round}`} caseId={result.caseIds[Math.min(round, rounds - 1)]} drop={skinById.get(result.drops[Math.min(round, rounds - 1)][p])!} spinKey={`${runId.current}-${round}`} durationMs={spinMs} delayMs={p * 90} muted={p !== 0} done={revealed > round} />
              ) : (
                <div className="grid place-items-center rounded-xl border border-white/[.06] bg-[#0c0d13] text-center" style={{ height: VIEW_H }}>
                  <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.15 }}>
                    {won ? <Crown size={40} className="mx-auto text-[#f6d477]" /> : <span className="text-2xl font-black text-white/25">—</span>}
                    <div className={`mt-1 text-xs font-black uppercase tracking-[.12em] ${won ? "text-[#f6d477]" : "text-white/35"}`}>{won ? "Winner" : "Lost"}</div>
                    {won && <div className="mt-1 text-sm font-black tabular-nums sm:text-lg">{formatMoney(pot)}</div>}
                  </motion.div>
                </div>
              )}
              {/* Drops so far */}
              <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                <AnimatePresence initial={false}>
                  {result.drops.slice(0, revealed).map((r, i) => {
                    const s = skinById.get(r[p])!;
                    return (
                      <motion.div key={i} initial={{ opacity: 0, y: -12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="rounded-lg border border-white/[.06] bg-[#171923] p-1" style={{ boxShadow: `inset 0 -2px 0 ${rarityColor(s)}` }} title={`${s.weapon} | ${s.name}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                        <img src={s.image} alt={`${s.weapon} | ${s.name}`} className="h-9 w-full object-contain" />
                        <div className="truncate text-center text-[10px] font-bold tabular-nums text-white/75">{formatMoney(itemValue(s.id))}</div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      {/* Result banner */}
      <AnimatePresence>
        {finished && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl border p-4 text-center ${!spectator && result.winner === 0 ? "border-[#f6d477]/50 bg-gradient-to-b from-[#f6d477]/10 to-transparent" : "border-white/10 bg-[#12131b]"}`}>
            <div className="display text-3xl font-black">
              {spectator ? `${result.players[result.winner]} wins` : result.winner === 0 ? "You win the battle!" : `${result.players[result.winner]} wins`}
            </div>
            <p className="mt-1 text-sm text-white/60">
              {spectator
                ? <>Simulated battle between bots <BotBadge /> — {formatMoney(pot)} in items. Nothing was added to your collection.</>
                : result.winner === 0
                  ? <>All {result.drops.flat().length} items — {formatMoney(pot)} in demo value — were added to your collection.</>
                  : <>The simulated bot takes the {result.drops.flat().length} items this time.</>}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={onNew} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/35">{spectator ? <Eye size={15} /> : <Swords size={15} />} {spectator ? "Back to lobby" : "New battle"}</button>
              {onRecreate && <button type="button" onClick={onRecreate} disabled={recreateDisabled} className="flex items-center gap-1.5 rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-black text-[#1a1206] hover:bg-[#ffb84d] disabled:opacity-40"><RotateCcw size={15} /> {recreateLabel}</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!finished && <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-white/35"><Zap size={11} />Results are decided before the reels start; the animation only reveals them.</p>}
    </section>
  );
}
