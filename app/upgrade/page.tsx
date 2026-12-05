"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpCircle, FileSignature, Info, Search } from "lucide-react";
import { inventoryValue, skinById, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { CoinsWithUsd, ItemTile, PriceNote, Usd, rarityColor } from "@/components/price";
import { SkinArt } from "@/components/skin-art";
import { formatMoney, itemValue } from "@/lib/economy";
import { formatChance, tierOf, tierRank, tiers, type Tier } from "@/lib/odds";
import {
  CONTRACT_SIZE, MAX_UPGRADE_CHANCE, MAX_UPGRADE_INPUTS, NEXT_TIER, UPGRADE_EDGE, contractOutcomes, upgradeChance, upgradeTargets
} from "@/lib/trade";
import type { Skin } from "@/types/catalog";

type Tab = "upgrader" | "contracts";

export default function UpgradePage() {
  const [tab, setTab] = useState<Tab>("upgrader");
  useEffect(() => { if (window.location.hash === "#contracts") setTab("contracts"); }, []);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-black">Upgrade</h1>
        <p className="text-sm text-white/55">Turn items from your collection into better ones — every chance is shown before you commit.</p>
      </div>
      <div className="flex gap-1 rounded-xl border border-white/10 bg-[#171923] p-1" role="tablist">
        {([["upgrader", "Upgrader", ArrowUpCircle], ["contracts", "Trade-up contracts", FileSignature]] as const).map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-white/[.08] text-white" : "text-white/55 hover:text-white"}`}><Icon size={16} />{label}</button>
        ))}
      </div>
      {tab === "upgrader" ? <Upgrader /> : <Contracts />}
      <PriceNote />
    </div>
  );
}

function EmptyCollection() {
  return (
    <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
      <p className="font-semibold text-white/70">You need items in your collection first.</p>
      <Link href="/" className="mt-3 inline-block rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-bold text-[#1a1206]">Open a case</Link>
    </div>
  );
}

// ---------------- Upgrader ----------------
type Spin = { chance: number; roll: number; won: boolean; target: Skin; done: boolean };

function Dial({ chance, spin, onDone }: { chance: number; spin: Spin | null; onDone: () => void }) {
  const reduce = useReducedMotion();
  const r = 70;
  const c = 2 * Math.PI * r;
  const shown = spin ? spin.chance : chance;
  const angle = spin ? 360 * 4 + (spin.roll / 100) * 360 : 0;
  return (
    <div className="relative mx-auto h-48 w-48">
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="90" cy="90" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="16" />
        <circle cx="90" cy="90" r={r} fill="none" stroke="#ffa31a" strokeWidth="16" strokeDasharray={`${(shown / 100) * c} ${c}`} />
      </svg>
      <motion.div
        key={spin ? `${spin.roll}` : "idle"}
        className="absolute inset-0"
        initial={{ rotate: 0 }}
        animate={{ rotate: angle }}
        transition={{ duration: spin ? (reduce ? 0.3 : 3.2) : 0, ease: [0.15, 0.85, 0.25, 1] }}
        onAnimationComplete={() => spin && !spin.done && onDone()}
      >
        <div className="absolute left-1/2 top-1 h-7 w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_white]" />
      </motion.div>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-3xl font-black tabular-nums">{shown.toFixed(2)}%</div>
          <div className="text-xs text-white/45">{spin?.done ? (spin.won ? "Upgrade won" : "Upgrade lost") : "chance"}</div>
        </div>
      </div>
    </div>
  );
}

function Upgrader() {
  const { state, hydrated, upgrade } = useDemo();
  const [inputs, setInputs] = useState<string[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [spin, setSpin] = useState<Spin | null>(null);
  const [error, setError] = useState<string | null>(null);

  const owned = useMemo(() => state.inventory.map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId) })).sort((a, b) => b.value - a.value), [state.inventory]);
  const inputValue = inventoryValue(state.inventory.filter((i) => inputs.includes(i.uid)));
  const targets = useMemo(() => (inputValue > 0 ? upgradeTargets(inputValue) : []), [inputValue]);
  const filteredTargets = targets.filter((t) => `${t.skin.weapon} ${t.skin.name}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 60);
  const target = targetId ? targets.find((t) => t.skin.id === targetId) ?? null : null;
  const chance = target ? upgradeChance(inputValue, target.value) : 0;
  const spinning = !!spin && !spin.done;

  // A changed selection invalidates a target that is no longer valid.
  useEffect(() => { if (targetId && !targets.some((t) => t.skin.id === targetId)) setTargetId(null); }, [targets, targetId]);

  const toggle = (uid: string) => {
    if (spinning) return;
    setSpin(null);
    setInputs((cur) => (cur.includes(uid) ? cur.filter((x) => x !== uid) : cur.length >= MAX_UPGRADE_INPUTS ? cur : [...cur, uid]));
  };
  const pickMultiplier = (m: number) => {
    const goal = inputValue * m;
    const best = [...targets].sort((a, b) => Math.abs(a.value - goal) - Math.abs(b.value - goal))[0];
    if (best) { setTargetId(best.skin.id); setSpin(null); }
  };
  const go = () => {
    if (!target) return;
    setError(null);
    const res = upgrade(inputs, target.skin.id);
    if ("error" in res) { setError(res.error); return; }
    setInputs([]);
    setSpin({ ...res, done: false });
  };

  if (!hydrated) return <p className="text-white/50">Loading…</p>;
  if (!state.inventory.length && !spin) return <EmptyCollection />;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
        <h2 className="font-bold">1 · Your items <span className="text-sm font-normal text-white/45">(up to {MAX_UPGRADE_INPUTS})</span></h2>
        <p className="mb-3 text-sm text-white/50">Selected: <CoinsWithUsd coins={inputValue} className="font-semibold text-white" /></p>
        <div className="grid max-h-[520px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {owned.map((i) => <ItemTile key={i.uid} skin={i.skin} compact selected={inputs.includes(i.uid)} onClick={() => toggle(i.uid)} disabled={spinning || (!inputs.includes(i.uid) && inputs.length >= MAX_UPGRADE_INPUTS)} />)}
        </div>
      </section>

      <section className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#171923] p-4 text-center">
        <h2 className="mb-3 self-start font-bold">3 · Upgrade</h2>
        <Dial chance={chance} spin={spin} onDone={() => {
          if (!spin || spin.done) return;
          if (spin.won) { sfx.win(); confetti(); } else sfx.lose();
          setSpin({ ...spin, done: true });
        }} />
        {spin?.done ? (
          <div className="mt-4 w-full">
            {spin.won ? (
              <>
                <div className="text-lg font-black text-[#ffc670]">You won the upgrade!</div>
                <div className="mx-auto mt-2 w-40"><SkinArt skin={spin.target} /></div>
                <div className="mt-1 font-semibold">{spin.target.weapon} | {spin.target.name} · <Usd skinId={spin.target.id} /></div>
                <p className="text-sm text-white/50">Added to your collection.</p>
              </>
            ) : (
              <>
                <div className="text-lg font-black text-white/80">Not this time</div>
                <p className="text-sm text-white/50">The pointer stopped outside the green zone ({spin.roll.toFixed(2)} vs {spin.chance.toFixed(2)}). The items used were lost.</p>
              </>
            )}
            <button type="button" onClick={() => setSpin(null)} className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/35">New upgrade</button>
          </div>
        ) : (
          <>
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">You put in</div><div className="font-semibold">{formatMoney(inputValue)}</div></div>
              <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">Target</div><div className="font-semibold">{target ? formatMoney(target.value) : "—"}</div></div>
            </div>
            <button type="button" onClick={go} disabled={!target || spinning} className="mt-4 w-full rounded-xl bg-[#ffa31a] px-4 py-3 font-black text-[#1a1206] transition hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:opacity-40">
              {spinning ? "Rolling…" : target ? `Upgrade · ${chance.toFixed(2)}% chance` : "Choose items and a target"}
            </button>
            {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
          </>
        )}
        <p className="mt-4 flex items-start gap-1.5 text-left text-xs text-white/45"><Info size={13} className="mt-0.5 shrink-0" />Chance = your value ÷ target value × {UPGRADE_EDGE} (max {MAX_UPGRADE_CHANCE}%). If you lose, the items you put in are gone. On average you get back {UPGRADE_EDGE * 100}% of what you put in.</p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
        <h2 className="font-bold">2 · Target item</h2>
        {inputValue === 0 ? <p className="mt-2 text-sm text-white/50">Select items first to see what you can aim for.</p> : (
          <>
            <div className="my-3 flex flex-wrap gap-1.5">
              {[1.5, 2, 5, 10].map((m) => <button key={m} type="button" onClick={() => pickMultiplier(m)} className="rounded-md border border-white/10 px-2.5 py-1 text-sm font-semibold text-white/75 hover:border-white/30">×{m}</button>)}
            </div>
            <label className="relative mb-3 block"><span className="sr-only">Search targets</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full pl-9" placeholder="Search targets…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <div className="grid max-h-[440px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {filteredTargets.map((t) => <ItemTile key={t.skin.id} skin={t.skin} compact selected={targetId === t.skin.id} onClick={() => { setTargetId(t.skin.id); setSpin(null); }} disabled={spinning} subtitle={`${t.chance.toFixed(2)}% chance`} />)}
            </div>
            {targets.length === 0 && <p className="text-sm text-white/50">Nothing in the catalogue is in range for this value.</p>}
          </>
        )}
      </section>
    </div>
  );
}

// ---------------- Trade-up contracts ----------------
const contractTiers = tiers.filter((t) => CONTRACT_SIZE[t.tier]);

function Contracts() {
  const { state, hydrated, contract } = useDemo();
  const [tier, setTier] = useState<Tier>("Mil-Spec");
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<Skin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const size = CONTRACT_SIZE[tier]!;

  const eligible = useMemo(() => state.inventory.filter((i) => tierOf(skinById.get(i.skinId)!) === tier).map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId) })).sort((a, b) => a.value - b.value), [state.inventory, tier]);
  const inputs = state.inventory.filter((i) => picked.includes(i.uid));
  const outcomes = useMemo(() => (inputs.length === size ? contractOutcomes(inputs) : []), [inputs, size]);
  const inputValue = inventoryValue(inputs);
  const avgOut = outcomes.reduce((a, o) => a + (o.chance / 100) * itemValue(o.skin.id), 0);

  useEffect(() => setPicked((p) => p.filter((id) => state.inventory.some((i) => i.uid === id))), [state.inventory]);

  const toggle = (uid: string) => { setResult(null); setPicked((cur) => (cur.includes(uid) ? cur.filter((x) => x !== uid) : cur.length >= size ? cur : [...cur, uid])); };
  const sign = () => {
    setError(null);
    const res = contract(picked);
    if ("error" in res) { setError(res.error); return; }
    setPicked([]);
    setResult(res.skin);
    const rank = tierRank[tierOf(res.skin) ?? "Mil-Spec"];
    sfx.reveal(rank);
    if (rank >= 3) confetti();
  };

  if (!hydrated) return <p className="text-white/50">Loading…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {contractTiers.map((t) => (
          <button key={t.tier} type="button" aria-pressed={tier === t.tier} onClick={() => { setTier(t.tier); setPicked([]); setResult(null); }} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${tier === t.tier ? "bg-white/[.06]" : "text-white/60 hover:border-white/30"}`} style={{ borderColor: tier === t.tier ? `${t.color}99` : "rgba(255,255,255,.1)", color: tier === t.tier ? t.color : undefined }}>
            {CONTRACT_SIZE[t.tier]} × {t.label} → {tiers.find((x) => x.tier === NEXT_TIER[t.tier])!.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-white/55">Put in exactly {size} {tier} items. You get one {tiers.find((x) => x.tier === NEXT_TIER[tier])!.label} item from the cases your inputs came from (level rewards and upgrades count as “any catalogue item”). Each input gives an equal share of the odds.</p>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Your {tier} items <span className="text-sm font-normal text-white/45">{picked.length}/{size} selected</span></h2>
            <button type="button" onClick={() => { setResult(null); setPicked(eligible.slice(0, size).map((i) => i.uid)); }} disabled={eligible.length < size} className="rounded-md border border-white/10 px-2.5 py-1 text-sm text-white/70 hover:border-white/30 disabled:opacity-40">Fill with cheapest</button>
          </div>
          {eligible.length === 0 ? <p className="py-6 text-center text-sm text-white/50">You have no {tier} items yet. Keep some drops instead of selling them.</p> : (
            <div className="grid max-h-[520px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-4">
              {eligible.map((i) => <ItemTile key={i.uid} skin={i.skin} compact selected={picked.includes(i.uid)} onClick={() => toggle(i.uid)} disabled={!picked.includes(i.uid) && picked.length >= size} />)}
            </div>
          )}
          {eligible.length > 0 && eligible.length < size && <p className="mt-3 text-sm text-amber-200/75">You need {size - eligible.length} more {tier} item{size - eligible.length === 1 ? "" : "s"}.</p>}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
          {result ? (
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
              <div className="text-sm font-bold uppercase tracking-wider" style={{ color: rarityColor(result) }}>Contract result</div>
              <div className="mx-auto mt-2 max-w-[240px]"><SkinArt skin={result} large /></div>
              <div className="mt-2 text-lg font-bold">{result.weapon} | {result.name}</div>
              <div className="text-xl font-black"><Usd skinId={result.id} /></div>
              <p className="text-sm text-white/50">Added to your collection.</p>
              <button type="button" onClick={() => setResult(null)} className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/35">New contract</button>
            </motion.div>
          ) : (
            <>
              <h2 className="font-bold">Possible results</h2>
              {outcomes.length === 0 ? <p className="mt-2 text-sm text-white/50">Select {size} items to see every possible result and its chance.</p> : (
                <>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">You put in</div><div className="font-semibold">{formatMoney(inputValue)}</div></div>
                    <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">Average result</div><div className="font-semibold">{formatMoney(avgOut)}</div></div>
                  </div>
                  <ul className="mt-3 max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
                    {outcomes.map((o) => (
                      <li key={o.skin.id} className="flex items-center gap-2 rounded-lg bg-black/20 p-1.5 text-sm" style={{ boxShadow: `inset 3px 0 0 ${rarityColor(o.skin)}` }}>
                        <span className="min-w-0 flex-1 truncate">{o.skin.weapon} | {o.skin.name}</span>
                        <Usd skinId={o.skin.id} className="font-semibold" />
                        <span className="w-16 text-right tabular-nums text-white/50">{formatChance(o.chance)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <button type="button" onClick={sign} disabled={picked.length !== size} className="mt-4 w-full rounded-xl bg-[#ffa31a] px-4 py-3 font-black text-[#1a1206] hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:opacity-40">Sign contract ({picked.length}/{size})</button>
              {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
