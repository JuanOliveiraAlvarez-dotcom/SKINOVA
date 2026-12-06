"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpCircle, FileSignature, Info, Search, Zap } from "lucide-react";
import { inventoryValue, skinById, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { CoinsWithUsd, ItemTile, PriceNote, Usd, rarityColor } from "@/components/price";
import { SkinArt } from "@/components/skin-art";
import { BOOST, DEFUSE, UpgradeWheel, WIN, type WheelSpin } from "@/components/upgrade-wheel";
import { formatMoney, itemValue } from "@/lib/economy";
import { formatChance, tierOf, tierRank, tiers, type Tier } from "@/lib/odds";
import {
  CONTRACT_SIZE, MAX_UPGRADE_CHANCE, MAX_UPGRADE_INPUTS, NEXT_TIER, UPGRADE_BOOST_MULT, UPGRADE_BOOST_ZONE, UPGRADE_DEFUSE_BACK, UPGRADE_DEFUSE_ZONE, UPGRADE_EDGE,
  boostedChance, contractOutcomes, upgradeChance, upgradeTargets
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
function Upgrader() {
  const { state, hydrated, upgrade } = useDemo();
  const [inputs, setInputs] = useState<string[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [spin, setSpin] = useState<WheelSpin | null>(null);
  const [error, setError] = useState<string | null>(null);

  const owned = useMemo(() => state.inventory.map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId) })).sort((a, b) => b.value - a.value), [state.inventory]);
  const inputValue = inventoryValue(state.inventory.filter((i) => inputs.includes(i.uid)));
  const targets = useMemo(() => (inputValue > 0 ? upgradeTargets(inputValue) : []), [inputValue]);
  const filteredTargets = targets.filter((t) => `${t.skin.weapon} ${t.skin.name}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 60);
  const target = targetId ? targets.find((t) => t.skin.id === targetId) ?? null : null;
  const boost = !!state.upgradeBoost;
  const baseChance = target ? upgradeChance(inputValue, target.value) : 0;
  const chance = boost ? boostedChance(baseChance) : baseChance;
  const spinning = !!spin && !spin.done;
  const selected = owned.filter((i) => inputs.includes(i.uid));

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
    if (best) { setTargetId(best.skin.id); setSpin(null); sfx.click(); }
  };
  const go = () => {
    if (!target) return;
    setError(null);
    const res = upgrade(inputs, target.skin.id);
    if ("error" in res) { setError(res.error); return; }
    setInputs([]);
    setSpin({ ...res, done: false });
  };
  const finish = () => {
    if (!spin || spin.done) return;
    if (spin.outcome === "win") { sfx.win(); confetti([WIN, "#a8ffd6", "#ffffff"], 140); }
    else if (spin.outcome === "boost") { sfx.reveal(3); confetti([BOOST, "#a9d0ff", "#ffffff"], 70); }
    else if (spin.outcome === "defuse") { sfx.coin(); confetti([DEFUSE, "#fff1a8", "#ffffff"], 70); }
    else sfx.lose();
    setSpin({ ...spin, done: true });
  };

  if (!hydrated) return <p className="text-white/50">Loading…</p>;
  if (!state.inventory.length && !spin) return <EmptyCollection />;

  const zones = [
    { label: "Win", value: spin ? spin.chance : chance, color: WIN, note: spin ? `${spin.target.weapon} | ${spin.target.name}` : target ? `${target.skin.weapon} | ${target.skin.name}` : "the target item" },
    { label: "Boost", value: UPGRADE_BOOST_ZONE, color: BOOST, note: `next upgrade ×${UPGRADE_BOOST_MULT} chance` },
    { label: "Defuse kit", value: UPGRADE_DEFUSE_ZONE, color: DEFUSE, note: `${UPGRADE_DEFUSE_BACK * 100}% of your items back` }
  ];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
        <h2 className="font-bold">1 · Your items <span className="text-sm font-normal text-white/45">(up to {MAX_UPGRADE_INPUTS})</span></h2>
        <p className="mb-3 text-sm text-white/50">Selected: <CoinsWithUsd coins={inputValue} className="font-semibold text-white" /></p>
        <div className="grid max-h-[560px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {owned.map((i) => <ItemTile key={i.uid} skin={i.skin} compact selected={inputs.includes(i.uid)} onClick={() => toggle(i.uid)} disabled={spinning || (!inputs.includes(i.uid) && inputs.length >= MAX_UPGRADE_INPUTS)} />)}
        </div>
      </section>

      <section className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-white/10 bg-[#12131b] p-4 text-center">
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(400px 220px at 50% 30%, rgba(63,209,140,.10), transparent 70%)" }} />
        <div className="relative mb-2 flex w-full items-center justify-between">
          <h2 className="font-bold">3 · Upgrade</h2>
          {boost && !spin && <motion.span initial={{ scale: 0.8 }} animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 1.6 }} className="flex items-center gap-1 rounded-full bg-[#4e9dff]/15 px-2.5 py-1 text-[11px] font-black uppercase text-[#4e9dff] ring-1 ring-[#4e9dff]/40"><Zap size={12} className="fill-[#4e9dff]" /> Boost ×{UPGRADE_BOOST_MULT} active</motion.span>}
        </div>

        {/* input → target strip */}
        <div className="relative mb-3 flex w-full items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-xl bg-black/30 p-2">
            {selected.length ? selected.slice(0, 3).map((i) => (
              // eslint-disable-next-line @next/next/no-img-element -- local item render
              <img key={i.uid} src={i.skin.image} alt={`${i.skin.weapon} | ${i.skin.name}`} className="h-9 w-12 object-contain" />
            )) : <span className="py-2 text-xs text-white/35">your items</span>}
            {selected.length > 3 && <span className="text-xs font-bold text-white/50">+{selected.length - 3}</span>}
          </div>
          <ArrowRight size={18} className="shrink-0 text-white/35" />
          <div className="flex min-w-0 flex-1 items-center justify-center rounded-xl p-2" style={{ background: target ? `${rarityColor(target.skin)}1f` : "rgba(0,0,0,.3)" }}>
            {target ? (
              // eslint-disable-next-line @next/next/no-img-element -- local item render
              <img src={target.skin.image} alt={`${target.skin.weapon} | ${target.skin.name}`} className="h-9 w-12 object-contain" />
            ) : <span className="py-2 text-xs text-white/35">target</span>}
          </div>
        </div>

        <UpgradeWheel chance={chance} target={target?.skin ?? spin?.target ?? null} spin={spin} onDone={finish} />

        <div className="relative mt-3 grid w-full grid-cols-3 gap-1.5">
          {zones.map((z) => (
            <div key={z.label} className="rounded-lg bg-black/30 px-2 py-1.5 text-left" style={{ boxShadow: `inset 0 -2px 0 ${z.color}` }} title={z.note}>
              <div className="text-[10px] font-black uppercase tracking-wide" style={{ color: z.color }}>{z.label}</div>
              <div className="text-sm font-black tabular-nums">{z.value > 0 ? `${z.value.toFixed(2)}%` : "—"}</div>
              <div className="truncate text-[10px] text-white/40">{z.note}</div>
            </div>
          ))}
        </div>

        {spin?.done ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-4 w-full">
            {spin.outcome === "win" && <><div className="text-lg font-black" style={{ color: WIN }}>Upgrade won!</div><div className="mt-1 font-semibold">{spin.target.weapon} | {spin.target.name} · <Usd skinId={spin.target.id} /></div><p className="text-sm text-white/50">Added to your collection.</p></>}
            {spin.outcome === "boost" && <><div className="text-lg font-black" style={{ color: BOOST }}>Boost!</div><p className="text-sm text-white/55">The items are gone, but your next upgrade gets ×{UPGRADE_BOOST_MULT} chance (max {MAX_UPGRADE_CHANCE}%).</p></>}
            {spin.outcome === "defuse" && <><div className="text-lg font-black" style={{ color: DEFUSE }}>Defuse kit!</div><p className="text-sm text-white/55">The upgrade missed, but the kit saved {formatMoney(spin.defuseAmount)} — added to your demo balance.</p></>}
            {spin.outcome === "lose" && <><div className="text-lg font-black text-white/80">Not this time</div><p className="text-sm text-white/50">The needle stopped at {spin.roll.toFixed(2)} — outside every zone. The items used were lost.</p></>}
            {spin.boosted && <p className="mt-1 text-[11px] text-[#4e9dff]">This spin used your Boost.</p>}
            <button type="button" onClick={() => setSpin(null)} className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/35">New upgrade</button>
          </motion.div>
        ) : (
          <>
            <div className="relative mt-3 grid w-full grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">You put in</div><div className="font-semibold">{formatMoney(inputValue)}</div></div>
              <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">Target</div><div className="font-semibold">{target ? formatMoney(target.value) : "—"}</div></div>
            </div>
            <button type="button" onClick={go} disabled={!target || spinning} className="relative mt-3 w-full rounded-xl px-4 py-3.5 font-black uppercase tracking-[.05em] text-[#04150c] shadow-[0_10px_30px_-10px_rgba(63,209,140,.8)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none" style={{ background: `linear-gradient(180deg, #6ff0b0, ${WIN})` }}>
              {spinning ? "Rolling…" : target ? `Upgrade · ${chance.toFixed(2)}%` : "Choose items and a target"}
            </button>
            {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
          </>
        )}
        <p className="relative mt-4 flex items-start gap-1.5 text-left text-xs text-white/45"><Info size={13} className="mt-0.5 shrink-0" />Win chance = your value ÷ target value × {UPGRADE_EDGE} (max {MAX_UPGRADE_CHANCE}%). Right after the green zone sit two bonus zones in the losing part — Boost ({UPGRADE_BOOST_ZONE}%) and Defuse kit ({UPGRADE_DEFUSE_ZONE}%) — so they never lower your win chance. On average you get back about 91–92% of what you put in.</p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
        <h2 className="font-bold">2 · Target item</h2>
        {inputValue === 0 ? <p className="mt-2 text-sm text-white/50">Select items first to see what you can aim for.</p> : (
          <>
            <div className="my-3 grid grid-cols-4 gap-1.5">
              {[1.5, 2, 5, 10].map((m) => <button key={m} type="button" onClick={() => pickMultiplier(m)} className="rounded-lg border border-white/10 bg-black/20 py-1.5 text-sm font-black text-white/80 transition hover:border-[#3fd18c]/60 hover:text-[#3fd18c]">×{m}</button>)}
            </div>
            <label className="relative mb-3 block"><span className="sr-only">Search targets</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full pl-9" placeholder="Search targets…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <div className="grid max-h-[480px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {filteredTargets.map((t) => <ItemTile key={t.skin.id} skin={t.skin} compact selected={targetId === t.skin.id} onClick={() => { setTargetId(t.skin.id); setSpin(null); }} disabled={spinning} subtitle={`${(boost ? boostedChance(t.chance) : t.chance).toFixed(2)}% chance`} />)}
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
