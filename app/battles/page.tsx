"use client";

import { useEffect, useMemo, useState } from "react";
import { Bot, Eye, Info, Minus, Plus, Search, Skull, Swords, Trash2, User, Users, Zap } from "lucide-react";
import { BattleArena } from "@/components/battle-arena";
import { caseById, useDemo } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { BotBadge, PriceNote } from "@/components/price";
import { useNow } from "@/components/use-now";
import { cases } from "@/lib/data/catalog";
import { BOT_BATTLE_ROUND_MS, botBattles, type BotBattle } from "@/lib/demo-activity";
import { formatMoney } from "@/lib/economy";
import { BATTLE_BORROW_STEPS, BATTLE_MAX_ROUNDS, battleStake, type BattleMode, type BattleResult } from "@/lib/trade";
import { useT } from "@/components/i18n";
import { BattleModeTabs } from "@/components/online-battles";

type View =
  | { kind: "setup" }
  | { kind: "mine"; result: BattleResult; key: number }
  | { kind: "watch"; battle: BotBattle; startAtRound: number; key: number };

const modes: { id: BattleMode; title: string; note: string; icon: typeof Swords; color: string }[] = [
  { id: "classic", title: "Classic", note: "Highest total value takes every item", icon: Swords, color: "#e8ad3e" },
  { id: "crazy", title: "Crazy", note: "Lowest total value takes every item", icon: Skull, color: "#ff4d6d" }
];

function PlayerDots({ n, filled = 1 }: { n: number; filled?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`grid h-5 w-5 place-items-center rounded ${i < filled ? "bg-[#e8ad3e] text-[#1a1306]" : "bg-white/10 text-white/50"}`}>{i < filled ? <User size={11} /> : <Bot size={11} />}</span>
      ))}
    </span>
  );
}

export default function BattlesPage() {
  const tx = useT();
  const { state, hydrated, battle, settleReveal } = useDemo();
  const now = useNow(5000);
  const [view, setView] = useState<View>({ kind: "setup" });
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [players, setPlayers] = useState(2);
  const [mode, setMode] = useState<BattleMode>("classic");
  const [fast, setFast] = useState(false);
  const [borrow, setBorrow] = useState(0);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const caseIds = useMemo(() => Object.entries(picked).flatMap(([id, n]) => Array(n).fill(id) as string[]), [picked]);
  const rounds = caseIds.length;
  const fullCost = caseIds.reduce((a, id) => a + caseById.get(id)!.coinCost, 0);
  const cost = battleStake(fullCost, borrow);
  const groups = useMemo(() => Object.entries(picked).filter(([, n]) => n > 0), [picked]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...cases].filter((c) => !q || c.name.toLowerCase().includes(q)).sort((a, b) => a.coinCost - b.coinCost);
  }, [query]);
  const lobby = useMemo(() => (now === null ? [] : botBattles(now, 6)), [now]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [view.kind]);

  const add = (id: string, d: number) => {
    const cur = picked[id] ?? 0;
    const next = Math.max(0, cur + d);
    if (d > 0 && rounds >= BATTLE_MAX_ROUNDS) return;
    sfx.click();
    const copy = { ...picked };
    if (next === 0) delete copy[id]; else copy[id] = next;
    setPicked(copy);
  };

  const start = (ids = caseIds, bots = players - 1, m = mode, b = borrow) => {
    setError(null);
    const res = battle(ids, bots, m, ids.length * ((fast ? 1800 : 4200) + bots * 120 + 1300) + 800, b);
    if ("error" in res) { setError(res.error); return; }
    setView({ kind: "mine", result: res, key: Date.now() });
  };

  const watch = (b: BotBattle) => {
    const rounds = b.result.caseIds.length;
    const elapsed = now === null ? 0 : now - b.startsAt;
    const startAtRound = elapsed >= b.endsAt - b.startsAt ? 0 : Math.max(0, Math.min(rounds - 1, Math.floor(elapsed / BOT_BATTLE_ROUND_MS)));
    setView({ kind: "watch", battle: b, startAtRound, key: Date.now() });
  };

  if (view.kind === "mine") {
    const r = view.result;
    const again = battleStake(r.caseIds.reduce((a, id) => a + caseById.get(id)!.coinCost, 0), r.borrow ?? 0);
    return (
      <div className="space-y-4">
        <BattleArena
          key={view.key}
          result={r}
          fast={fast}
          onFinished={() => { if (r.revealId) settleReveal(r.revealId); }}
          onNew={() => setView({ kind: "setup" })}
          onRecreate={() => start(r.caseIds, r.players.length - 1, r.mode, r.borrow ?? 0)}
          recreateLabel={`Recreate · ${formatMoney(again)}`}
          recreateDisabled={state.coins < again}
        />
        {error && <p className="text-center text-sm text-red-300">{tx(error)}</p>}
      </div>
    );
  }

  if (view.kind === "watch") {
    return (
      <BattleArena
        key={view.key}
        result={view.battle.result}
        spectator
        fast={fast}
        startAtRound={view.startAtRound}
        onNew={() => setView({ kind: "setup" })}
        onRecreate={() => { setPicked(view.battle.result.caseIds.reduce<Record<string, number>>((a, id) => ({ ...a, [id]: (a[id] ?? 0) + 1 }), {})); setPlayers(view.battle.result.players.length); setMode(view.battle.result.mode); setView({ kind: "setup" }); }}
        recreateLabel="Copy this battle"
      />
    );
  }

  return (
    <div className="space-y-6">
      <BattleModeTabs active="bots" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display flex items-center gap-2 text-5xl font-black"><Swords className="text-[#e8ad3e]" size={36} />{tx(" Case battles")}</h1>
          <p className="mt-1 text-sm text-white/55">{tx("Open the same cases as your opponents — the winner takes every item. Opponents are simulated bots ")}<BotBadge />{tx(", never real players.")}</p>
        </div>
        <button type="button" onClick={() => setFast(!fast)} aria-pressed={fast} className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold uppercase tracking-wide ${fast ? "border-[#e8ad3e]/60 bg-[#e8ad3e]/10 text-[#f5cf80]" : "border-white/10 text-white/55"}`}><Zap size={14} />{tx(" Fast reels")}</button>
      </div>

      {/* Lobby */}
      <section aria-labelledby="lobby-title">
        <div className="mb-2 flex items-center gap-2">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e8ad3e] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#e8ad3e]" /></span>
          <h2 id="lobby-title" className="text-sm font-black uppercase tracking-[.12em]">{tx("Battle lobby")}</h2>
          <span className="text-xs text-white/40">{tx("Simulated battles between bots · watch any of them for free")}</span>
        </div>
        <div className="space-y-1.5">
          {lobby.map((b) => {
            const live = now !== null && now < b.endsAt;
            const r = b.result;
            return (
              <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[.06] bg-[#0f1913] px-3 py-2">
                <div className="flex w-24 shrink-0 items-center gap-1.5">
                  {r.mode === "crazy" ? <Skull size={15} className="text-[#ff4d6d]" /> : <Swords size={15} className="text-[#e8ad3e]" />}
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${live ? "bg-[#3fd18c]/15 text-[#3fd18c]" : "bg-white/[.06] text-white/45"}`}>{live ? tx("Live") : tx("Ended")}</span>
                </div>
                <div className="order-last flex min-w-0 basis-full gap-1 overflow-hidden sm:order-none sm:basis-0 sm:flex-1">
                  {r.caseIds.slice(0, 7).map((id, i) => (
                    // eslint-disable-next-line @next/next/no-img-element -- local case art
                    <img key={i} src={caseById.get(id)!.image} alt={caseById.get(id)!.name} title={caseById.get(id)!.name} className="h-9 w-9 shrink-0 rounded object-contain" />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/55"><Users size={14} />{r.players.map(() => "1").join("v")}<BotBadge /></div>
                <div className="ml-auto w-20 text-right text-sm font-black tabular-nums sm:ml-0">{formatMoney(b.cost)}</div>
                <button type="button" onClick={() => watch(b)} className="flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold uppercase hover:border-[#e8ad3e]/60 hover:text-[#f5cf80]"><Eye size={13} />{tx(" Watch")}</button>
              </div>
            );
          })}
          {lobby.length === 0 && <div className="h-40 animate-pulse rounded-xl bg-white/[.03]" />}
        </div>
      </section>

      {/* Create */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/[.07] bg-[#0f1913] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-black uppercase tracking-[.1em]">{tx("Add cases")}</h2>
            <span className="text-xs text-white/40">{rounds}/{BATTLE_MAX_ROUNDS}{tx(" rounds")}</span>
            <label className="relative ml-auto w-full sm:w-56">
              <span className="sr-only">{tx("Search cases")}</span>
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx("Search cases…")} className="field w-full py-2 pl-8" />
            </label>
          </div>
          <div className="mt-3 grid max-h-[620px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-4">
            {list.map((c) => {
              const n = picked[c.id] ?? 0;
              return (
                <div key={c.id} className={`group relative rounded-xl border p-2 text-center transition ${n ? "border-[#e8ad3e]/60 bg-[#e8ad3e]/[.06]" : "border-white/[.06] bg-black/20 hover:border-white/20"}`}>
                  {n > 0 && <span className="absolute right-2 top-2 grid h-6 min-w-6 place-items-center rounded-md bg-[#e8ad3e] px-1 text-xs font-black text-[#1a1306]">×{n}</span>}
                  <button type="button" onClick={() => add(c.id, 1)} disabled={rounds >= BATTLE_MAX_ROUNDS} className="block w-full disabled:cursor-not-allowed" aria-label={tx("Add {0}", [c.name])}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                    <img src={c.image} alt="" className="mx-auto h-20 w-auto max-w-full object-contain transition group-hover:scale-105" />
                    <div className="mt-1 truncate text-xs font-black uppercase tracking-wide">{c.name}</div>
                  </button>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <button type="button" onClick={() => add(c.id, -1)} disabled={!n} aria-label={tx("Remove one {0}", [c.name])} className="grid h-7 w-7 place-items-center rounded-md bg-white/[.06] text-white/70 disabled:opacity-30"><Minus size={13} /></button>
                    <span className="text-xs font-black tabular-nums text-[#f5cf80]">{formatMoney(c.coinCost)}</span>
                    <button type="button" onClick={() => add(c.id, 1)} disabled={rounds >= BATTLE_MAX_ROUNDS} aria-label={tx("Add one {0}", [c.name])} className="grid h-7 w-7 place-items-center rounded-md bg-white/[.06] text-white/70 disabled:opacity-30"><Plus size={13} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-white/[.07] bg-[#0f1913] p-4 lg:sticky lg:top-20 lg:self-start">
          <div>
            <h2 className="mb-2 text-sm font-black uppercase tracking-[.1em]">{tx("Mode")}</h2>
            <div className="grid grid-cols-2 gap-2">
              {modes.map(({ id, title, note, icon: Icon, color }) => (
                <button key={id} type="button" onClick={() => setMode(id)} aria-pressed={mode === id} className={`rounded-xl border p-3 text-left transition ${mode === id ? "bg-white/[.04]" : "border-white/[.07] hover:border-white/20"}`} style={mode === id ? { borderColor: color } : undefined}>
                  <Icon size={18} style={{ color }} />
                  <div className="mt-1 text-sm font-black uppercase">{tx(title)}</div>
                  <div className="text-[11px] leading-snug text-white/45">{tx(note)}</div>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-sm font-black uppercase tracking-[.1em]">{tx("Players")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {[2, 3, 4].map((n) => (
                <button key={n} type="button" onClick={() => setPlayers(n)} aria-pressed={players === n} className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 transition ${players === n ? "border-[#e8ad3e] bg-[#e8ad3e]/[.07]" : "border-white/[.07] hover:border-white/20"}`}>
                  <span className="text-sm font-black">{Array(n).fill("1").join("v")}</span>
                  <PlayerDots n={n} />
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-white/45">{tx("You + ")}{players - 1}{tx(" sim bot")}{players > 2 ? "s" : ""}{tx(". You win about 1 in ")}{players}{tx(" battles, and a win takes ")}{players}{tx("× the items.")}</p>
          </div>
          <div>
            <h2 className="mb-2 text-sm font-black uppercase tracking-[.1em]">{tx("Rounds")}</h2>
            {rounds === 0 ? <p className="rounded-lg border border-dashed border-white/10 py-4 text-center text-sm text-white/45">{tx("Add cases from the list")}</p> : (
              <ol className="flex flex-wrap gap-1.5">
                {groups.map(([id, count]) => (
                  <li key={id} className="group relative rounded-lg border border-white/[.07] bg-black/25 p-1">
                    {count > 1 && <span className="absolute -right-1.5 -top-1.5 z-10 rounded-full bg-[#e8ad3e] px-1.5 text-[10px] font-black text-[#1a1306]">×{count}</span>}
                    {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                    <img src={caseById.get(id)!.image} alt={caseById.get(id)!.name} className="h-10 w-10 object-contain" />
                    <button type="button" onClick={() => add(id, -1)} aria-label={tx("Remove one {0}", [caseById.get(id)!.name])} className="absolute inset-0 grid place-items-center rounded-lg bg-black/70 text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"><Minus size={14} /></button>
                  </li>
                ))}
                <li><button type="button" onClick={() => setPicked({})} aria-label={tx("Clear rounds")} className="grid h-12 w-12 place-items-center rounded-lg border border-white/[.07] text-white/40 hover:text-white"><Trash2 size={15} /></button></li>
              </ol>
            )}
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-black uppercase tracking-[.1em]">{tx("Borrow")}</h2>
              <span className="text-[11px] text-white/45">{borrow ? tx("pay {0}% · win {1}% of the pot", [Math.round((1 - borrow) * 100), Math.round((1 - borrow) * 100)]) : tx("full entry · win the items")}</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={tx("Borrow")}>
              {BATTLE_BORROW_STEPS.map((b) => (
                <button key={b} type="button" role="radio" aria-checked={borrow === b} onClick={() => setBorrow(b)} className={`rounded-lg border py-2 text-xs font-black tabular-nums transition ${borrow === b ? "border-[#3fd18c] bg-[#3fd18c]/10 text-[#3fd18c]" : "border-white/[.07] text-white/55 hover:border-white/20"}`}>{b === 0 ? tx("Off") : `${Math.round(b * 100)}%`}</button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-white/45">{tx("Join for less: with borrow you pay part of the price, and if you win you get the same part of the pot as demo balance (not the items). Nothing is owed afterwards.")}</p>
          </div>
          <div className="rounded-xl bg-black/25 p-3">
            {borrow > 0 && <div className="flex justify-between text-sm"><span className="text-white/55">{tx("Cases price")}</span><span className="font-bold tabular-nums text-white/45 line-through">{formatMoney(fullCost)}</span></div>}
            <div className="flex justify-between text-sm"><span className="text-white/55">{tx("Your cost")}</span><span className="font-black tabular-nums">{formatMoney(cost)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-white/55">{tx("Rounds")}</span><span className="font-bold tabular-nums">{rounds}/{BATTLE_MAX_ROUNDS}</span></div>
            <div className="flex justify-between text-sm"><span className="text-white/55">{tx("Total pot (avg.)")}</span><span className="font-bold tabular-nums text-white/75">{players}{tx(" × your cases")}</span></div>
            <div className="flex justify-between text-sm"><span className="text-white/55">{tx("Balance")}</span><span className="font-bold tabular-nums">{hydrated ? formatMoney(state.coins) : "—"}</span></div>
          </div>
          <button type="button" onClick={() => start()} disabled={!hydrated || rounds === 0 || state.coins < cost} className="w-full rounded-xl bg-[#e8ad3e] px-4 py-3.5 text-base font-black uppercase tracking-[.06em] text-[#1a1306] shadow-[0_10px_30px_-10px_rgba(232,173,62,.8)] hover:bg-[#f2c264] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">{tx("Create battle · ")}{formatMoney(cost)}
          </button>
          {hydrated && cost > state.coins && <p className="text-sm text-amber-200/80">{tx("Not enough demo balance (balance ")}{formatMoney(state.coins)}).</p>}
          {error && <p className="text-sm text-red-300">{tx(error)}</p>}
          <p className="flex items-start gap-1.5 text-[11px] text-white/45"><Info size={13} className="mt-0.5 shrink-0" />{tx("Battles use each case's exact item odds. Results are decided before the reels spin. Ties go to a random tied player. Opponents are simulated bots, not real people. A probability is not a guarantee of any round's result. Everything is free and fictional.")}</p>
        </section>
      </div>
      <PriceNote />
    </div>
  );
}
