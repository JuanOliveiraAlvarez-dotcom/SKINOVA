"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Bot, Crown, Eye, RotateCcw, Skull, Swords, User, Zap, FastForward } from "lucide-react";
import { caseById, skinById } from "@/components/demo-store";
import { GOLD } from "@/components/drop-card";
import { confetti, sfx } from "@/components/fx";
import { BotBadge, rarityColor } from "@/components/price";
import { STRIP_LENGTH, VerticalReel, WINNER_INDEX, randomStop } from "@/components/roulette";
import { formatMoney, itemValue } from "@/lib/economy";
import { cachedPools, rollDrop, tierOf, tierRank, type CaseRoll } from "@/lib/odds";
import type { BattleResult } from "@/lib/trade";
import type { Skin } from "@/types/catalog";
import { useT } from "@/components/i18n";

const playerColors = ["#e8ad3e", "#4e9dff", "#ff4d6d", "#3fd18c"];

function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatMoney(v));
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: "easeOut" }); return () => c.stop(); }, [value, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

/** Strip for one player's round: the real drop sits at WINNER_INDEX, fillers use the case's item odds. */
function buildStrip(caseId: string, drop: Skin): CaseRoll[] {
  const pools = cachedPools(caseById.get(caseId)!);
  return Array.from({ length: STRIP_LENGTH }, (_, i) => ({ kind: "item" as const, skin: i === WINNER_INDEX ? drop : rollDrop(pools) }));
}

/**
 * Plays a battle round by round: every player's roulette spins at once (like opening a case), then
 * the drops are added to the totals. A knife or gloves lands as the "rare special" card, then that
 * player's column spins a second, gold-only reel in place — several golds in a round spin side by side.
 * The result is fixed before the first spin; the animation only reveals it.
 */
export function BattleArena({ result, spectator = false, fast = false, startAtRound = 0, onRecreate, onNew, recreateLabel, recreateDisabled, onFinished }: {
  result: BattleResult; spectator?: boolean; fast?: boolean; startAtRound?: number;
  /** Called once the winner is on screen (or on Skip / leaving): pays the pending prize. */
  onFinished?: () => void;
  onRecreate?: () => void; onNew: () => void; recreateLabel?: string; recreateDisabled?: boolean;
}) {
  const tx = useT();
  const reduce = useReducedMotion();
  const rounds = result.caseIds.length;
  const n = result.players.length;
  const spinMs = reduce ? 300 : fast ? 1800 : 4200;
  const [round, setRound] = useState(Math.min(startAtRound, rounds)); // round on the reels (=== rounds when finished)
  const [revealed, setRevealed] = useState(Math.min(startAtRound, rounds));
  const [goldRound, setGoldRound] = useState(-1); // round whose gold reels are spinning
  const goldLeft = useRef(0);
  const finished = revealed >= rounds;
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;
  // The prize lands with the winner reveal, never before. Leaving mid-battle also settles it.
  useEffect(() => { if (finished && !spectator) finishedRef.current?.(); }, [finished, spectator]);
  useEffect(() => () => { if (!spectator) finishedRef.current?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const runId = useRef(Math.random().toString(36).slice(2));
  const stops = useMemo(() => result.drops.map(() => result.players.map(() => randomStop())), [result]);
  const strips = useMemo(() => (round < rounds ? result.players.map((_, p) => buildStrip(result.caseIds[round], skinById.get(result.drops[round][p])!)) : []), [round, rounds, result]);
  /** Gold-only strips for the players who hit a knife/gloves this round (null for the others). */
  const goldStrips = useMemo(() => {
    if (round >= rounds) return [];
    const pool = cachedPools(caseById.get(result.caseIds[round])!).find((t) => t.tier === "Gold")?.items ?? [];
    return result.drops[round].map((id) => {
      const drop = skinById.get(id)!;
      if (!drop.goldTier) return null;
      const list = pool.length ? pool : [drop];
      return Array.from({ length: STRIP_LENGTH }, (_, i): CaseRoll => ({ kind: "item", skin: i === WINNER_INDEX ? drop : list[Math.floor(Math.random() * list.length)] }));
    });
  }, [round, rounds, result]);
  const goldStops = useMemo(() => result.players.map(() => randomStop()), [round]); // eslint-disable-line react-hooks/exhaustive-deps

  // Round flow: spin → reveal (optional exclusive reveal) → next round.
  const [spunRound, setSpunRound] = useState(-1);
  useEffect(() => {
    if (round >= rounds || spunRound !== round) return;
    const drops = result.drops[round].map((id) => skinById.get(id)!);
    const goldIndex = drops.findIndex((s) => s.goldTier);
    if (goldIndex >= 0 && !reduce) {
      const t = window.setTimeout(() => { goldLeft.current = drops.filter((s) => s.goldTier).length; sfx.reveal(3); setGoldRound(round); }, 1100);
      return () => window.clearTimeout(t);
    }
    setRevealed(round + 1);
    sfx.reveal(Math.max(...drops.map((s) => tierRank[tierOf(s) ?? "Mil-Spec"])));
    const next = window.setTimeout(() => setRound(round + 1), reduce ? 400 : 1100);
    return () => window.clearTimeout(next);
  }, [spunRound, round, rounds, result, reduce]);

  // Skip: reveal every remaining round at once (the result was decided before the first spin).
  const skip = () => { setGoldRound(-1); setRound(rounds); setRevealed(rounds); setSpunRound(rounds); };
  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = trackRef.current?.querySelector<HTMLElement>(`[data-round="${round}"]`);
    if (el && trackRef.current) trackRef.current.scrollTo({ left: el.offsetLeft - trackRef.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [round]);

  /** One gold reel stopped; when the last one does, the round is revealed and the battle moves on. */
  const goldStopped = () => {
    goldLeft.current -= 1;
    if (goldLeft.current > 0) return;
    const r = round;
    sfx.reveal(4);
    confetti([GOLD, "#fff1a8", "#ffffff"], 90);
    setRevealed(r + 1);
    window.setTimeout(() => { setGoldRound(-1); setRound(r + 1); }, 1800);
  };

  useEffect(() => {
    if (!finished || startAtRound >= rounds) return;
    const t = window.setTimeout(() => {
      if (spectator) { sfx.click(); return; }
      if (result.winner === 0) { sfx.win(); confetti(["#e8ad3e", GOLD, "#ffffff"], 160); } else sfx.lose();
    }, 300);
    return () => window.clearTimeout(t);
  }, [finished, spectator, result.winner, startAtRound, rounds]);

  const totals = result.players.map((_, p) => result.drops.slice(0, revealed).reduce((a, r, i) => a + itemValue(r[p], result.wears?.[i]?.[p]?.wear), 0));
  const leader = revealed === 0 ? -1 : totals.indexOf(result.mode === "crazy" ? Math.min(...totals) : Math.max(...totals));
  const pot = result.totals.reduce((a, b) => a + b, 0);
  const potSoFar = totals.reduce((a, b) => a + b, 0);
  const cost = result.caseIds.reduce((a, id) => a + caseById.get(id)!.coinCost, 0);
  const currentCase = caseById.get(result.caseIds[Math.min(round, rounds - 1)])!;
  const spinning = round < rounds && spunRound !== round;
  const borrow = spectator ? 0 : result.borrow ?? 0;
  const payout = borrow ? Math.round(pot * (1 - borrow)) : pot;
  const stake = Math.round(cost * (1 - borrow));

  return (
    <section className="space-y-3">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[.07] bg-[#0f1913]">
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(600px 200px at 50% 0%, ${result.mode === "crazy" ? "#ff4d6d" : "#e8ad3e"}1f, transparent 70%)` }} />
        <div className="relative flex flex-wrap items-center gap-3 p-3 md:p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: result.mode === "crazy" ? "#ff4d6d22" : "#e8ad3e22" }}>{result.mode === "crazy" ? <Skull className="text-[#ff4d6d]" /> : <Swords className="text-[#e8ad3e]" />}</span>
            <div>
              <div className="display text-2xl font-black leading-none">{result.mode === "crazy" ? tx("Crazy battle") : tx("Case battle")} · {result.players.map(() => "1").join("v")}</div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/45">{result.mode === "crazy" ? tx("Lowest total takes every item") : tx("Highest total takes every item")}{spectator ? tx(" · simulated bots, watching only") : ""}{borrow > 0 && <span className="rounded bg-[#3fd18c]/15 px-1.5 py-0.5 text-[10px] font-black uppercase text-[#3fd18c]">{tx("Borrow ")}{Math.round(borrow * 100)}{tx("% · you paid ")}{formatMoney(stake)}</span>}</div>
            </div>
          </div>
          {!finished && <button type="button" onClick={skip} className="order-last ml-auto flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold uppercase tracking-wide text-white/60 hover:border-white/30 hover:text-white sm:order-none"><FastForward size={13} />{tx(" Skip")}</button>}
          <div className="ml-auto grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-black/30 px-3 py-1.5"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{tx("Round")}</div><div className="text-lg font-black tabular-nums">{Math.min(round + 1, rounds)}<span className="text-white/35">/{rounds}</span></div></div>
            <div className="rounded-lg bg-black/30 px-3 py-1.5"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{tx("Pot")}</div><div className="text-lg font-black tabular-nums text-[#e8ad3e]"><CountUp value={potSoFar} /></div></div>
            <div className="rounded-lg bg-black/30 px-3 py-1.5"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{tx("Per player")}</div><div className="text-lg font-black tabular-nums">{formatMoney(cost)}</div></div>
          </div>
        </div>
        <div ref={trackRef} className="relative flex gap-1.5 overflow-x-auto px-3 pb-3 md:px-4" style={{ scrollbarWidth: "none" }}>
          {result.caseIds.map((id, r) => {
            const c = caseById.get(id)!;
            const st = r < revealed ? "done" : r === round ? "live" : "next";
            return (
              <div key={r} data-round={r} className={`relative flex w-[78px] shrink-0 flex-col items-center rounded-xl border px-1 pb-1 pt-1.5 transition ${st === "live" ? "border-[#e8ad3e] bg-[#e8ad3e]/10 shadow-[0_0_18px_rgba(232,173,62,.25)]" : st === "done" ? "border-white/10 opacity-45" : "border-white/[.06] bg-black/20"}`}>
                <span className="absolute left-1.5 top-1 text-[9px] font-black text-white/35">{r + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                <img src={c.image} alt={c.name} className={`h-10 w-auto object-contain ${st === "live" && !finished ? "float-case" : ""}`} />
                <div className="w-full truncate text-center text-[9px] font-bold uppercase text-white/60">{c.name}</div>
                {st === "live" && !finished && <motion.span layoutId={`live-${runId.current}`} className="absolute -bottom-[3px] left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-[#e8ad3e]" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Current case banner */}
      {!finished && (
        <div className="flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/15" />
          <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[.12em]">
            {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
            <img src={currentCase.image} alt="" className="h-7 w-auto object-contain" />{tx("Round ")}{round + 1} · {currentCase.name}
          </div>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/15" />
        </div>
      )}

      {/* One column per player, each with its own vertical reel (battle-site layout) */}
      <div className={`grid gap-2 ${n === 2 ? "grid-cols-2" : n === 3 ? "grid-cols-3" : "grid-cols-2 md:grid-cols-4"}`}>
        {result.players.map((name, p) => {
          const isYou = !spectator && p === 0;
          const won = finished && result.winner === p;
          const lost = finished && result.winner !== p;
          const color = playerColors[p];
          const goldHere = goldRound === round && !!goldStrips[p];
          const leading = !finished && leader === p;
          const mine = result.drops.slice(0, revealed).map((r, i) => ({ skin: skinById.get(r[p])!, round: i, wear: result.wears?.[i]?.[p]?.wear })).reverse();
          return (
            <motion.div layout key={p} className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-[#0f1913] transition duration-500 ${won ? "border-[#ffd23f]/70 shadow-[0_0_50px_rgba(255,210,63,.2)]" : leading ? "border-white/20" : "border-white/[.07]"} ${lost ? "opacity-55" : ""} ${goldHere ? "gold-pulse" : ""}`}>
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
              {won && <div className="absolute right-0 top-3 z-10 rounded-l-md bg-[#ffd23f] px-2 py-0.5 text-[10px] font-black uppercase text-[#2a1d00]">{tx("Winner")}</div>}
              {/* player header */}
              <div className="flex flex-col items-center gap-1 px-2 pb-2 pt-4 text-center">
                <span className="relative grid h-11 w-11 place-items-center rounded-xl" style={{ background: `${color}22`, color, boxShadow: `inset 0 0 0 1px ${color}66, 0 0 22px ${color}33` }}>
                  {isYou ? <User size={20} /> : <Bot size={20} />}
                  {(won || leading) && <Crown size={16} className="absolute -top-3 left-1/2 -translate-x-1/2 text-[#ffd23f] drop-shadow" />}
                </span>
                <div className="flex max-w-full items-center gap-1"><span className="truncate text-sm font-bold">{isYou ? tx("{0} (you)", [name]) : name}</span></div>
                {!isYou && <BotBadge />}
                <CountUp value={totals[p]} className={`text-xl font-black tabular-nums md:text-2xl ${won ? "text-[#ffd23f]" : ""}`} />
              </div>
              {/* reel or final summary */}
              <div className="px-1.5 sm:px-2">
                {goldHere && goldStrips[p] ? (
                  <div className="gold-frame">
                    <div className="relative overflow-hidden rounded-xl">
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="gold-text absolute inset-x-0 top-1.5 z-40 text-center text-[11px] font-black uppercase tracking-[.2em]">{tx("★ Rare special ★")}</motion.div>
                      <VerticalReel
                        key={`gold-${runId.current}-${round}`}
                        strip={goldStrips[p]!}
                        stop={goldStops[p]}
                        durationMs={reduce ? 300 : 4600 + p * 150}
                        muted={goldStrips.findIndex(Boolean) !== p}
                        revealWinner
                        showGold
                        accent={GOLD}
                        cardH={n === 4 ? 96 : 108}
                        windowH={(n === 4 ? 250 : 280) - 4}
                        onDone={goldStopped}
                      />
                    </div>
                  </div>
                ) : !finished && strips[p] ? (
                  <VerticalReel
                    key={`${runId.current}-${round}`}
                    strip={strips[p]}
                    stop={stops[round][p]}
                    durationMs={spinMs + p * 120}
                    muted={p !== 0}
                    revealWinner={revealed > round}
                    accent={color}
                    cardH={n === 4 ? 96 : 108}
                    windowH={n === 4 ? 250 : 280}
                    onDone={() => { if (p === n - 1) setSpunRound(round); }}
                  />
                ) : finished ? (
                  <div className="grid h-[120px] place-items-center rounded-xl text-center" style={{ background: won ? "radial-gradient(circle at 50% 40%, rgba(255,210,63,.22), #08100b 70%)" : "#08100b" }}>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-[.16em] text-white/40">{won ? (isYou && borrow ? tx("Payout") : tx("Takes the pot")) : tx("Total")}</div>
                      <div className={`text-2xl font-black tabular-nums ${won ? "text-[#ffd23f]" : "text-white/70"}`}>{formatMoney(won ? (isYou ? payout : pot) : result.totals[p])}</div>
                    </div>
                  </div>
                ) : <div className="h-[250px] rounded-xl bg-[#08100b]" />}
              </div>
              {/* drops won so far */}
              <div className="grid max-h-[340px] grid-cols-1 gap-1.5 overflow-y-auto p-1.5 sm:grid-cols-2 sm:p-2" style={{ scrollbarWidth: "thin" }}>
                <AnimatePresence initial={false}>
                  {mine.map(({ skin: s, round: r, wear: w }) => (
                    <motion.div key={r} layout initial={{ opacity: 0, scale: 0.85, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="relative rounded-lg border p-1.5" style={{ borderColor: `${rarityColor(s)}55`, background: `linear-gradient(180deg,#16231c,${rarityColor(s)}26)` }} title={`${s.weapon} | ${s.name}`}>
                      <span className="absolute left-1.5 top-1 text-[9px] font-black text-white/30">{r + 1}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                      <img src={s.image} alt={`${s.weapon} | ${s.name}`} className="mx-auto h-10 w-full object-contain" />
                      <div className="truncate text-center text-[10px] text-white/55">{s.name}</div>
                      <div className="text-center text-[11px] font-black tabular-nums" style={{ color: s.goldTier ? GOLD : undefined }}>{formatMoney(itemValue(s.id, w))}{w && <span className="ml-1 text-[9px] font-black text-white/45">{w}</span>}</div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>



      {/* Result banner */}
      <AnimatePresence>
        {finished && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className={`relative overflow-hidden rounded-2xl border p-5 text-center ${!spectator && result.winner === 0 ? "border-[#ffd23f]/50" : "border-white/10 bg-[#0f1913]"}`} style={!spectator && result.winner === 0 ? { background: "radial-gradient(500px 160px at 50% 0%, rgba(255,210,63,.18), #0f1913 70%)" } : undefined}>
            <Crown className="mx-auto text-[#ffd23f]" size={30} />
            <div className="display mt-1 text-4xl font-black">
              {spectator ? tx("{0} wins", [result.players[result.winner]]) : result.winner === 0 ? tx("You win the battle!") : tx("{0} wins", [result.players[result.winner]])}
            </div>
            <p className="mt-1 text-sm text-white/60">
              {spectator
                ? <>{tx("Simulated battle between bots ")}<BotBadge /> — {formatMoney(pot)}{tx(" in items. Nothing was added to your collection.")}</>
                : result.winner === 0
                  ? borrow > 0
                    ? <>{tx("With ")}{Math.round(borrow * 100)}{tx("% borrowed you get ")}{Math.round((1 - borrow) * 100)}{tx("% of the ")}{formatMoney(pot)}{tx(" pot: ")}<strong className="text-[#3fd18c]">+{formatMoney(payout)}</strong>{tx(" demo balance.")}</>
                    : <>{tx("All ")}{result.drops.flat().length}{tx(" items — ")}{formatMoney(pot)}{tx(" in demo value — were added to your collection.")}</>
                  : <>{tx("The simulated bot takes the ")}{result.drops.flat().length}{tx(" items this time.")}</>}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={onNew} className="flex items-center gap-1.5 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-bold hover:border-white/35">{spectator ? <Eye size={15} /> : <Swords size={15} />} {spectator ? tx("Back to lobby") : tx("New battle")}</button>
              {onRecreate && <button type="button" onClick={onRecreate} disabled={recreateDisabled} className="flex items-center gap-1.5 rounded-xl bg-[#e8ad3e] px-5 py-2.5 text-sm font-black text-[#1a1306] hover:bg-[#f2c264] disabled:opacity-40"><RotateCcw size={15} /> {recreateLabel}</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {spinning && <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-white/35"><Zap size={11} />{tx("Results are decided before the reels start; the animation only reveals them.")}</p>}
    </section>
  );
}
