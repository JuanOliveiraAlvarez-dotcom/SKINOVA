"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpCircle, FileSignature, Flame } from "lucide-react";
import { inventoryValue, skinById, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { ItemTile, PriceNote, Usd, rarityColor , WearTag } from "@/components/price";
import { SkinArt } from "@/components/skin-art";
import { Upgrader } from "@/components/upgrader";
import { StreakUpgrader } from "@/components/streak-upgrader";
import { formatMoney, itemValue } from "@/lib/economy";
import { formatChance, tierOf, tierRank, tiers, type Tier } from "@/lib/odds";
import { CONTRACT_SIZE, NEXT_TIER, contractOutcomes } from "@/lib/trade";
import type { Skin } from "@/types/catalog";
import type { Wear } from "@/lib/wear";
import { useT } from "@/components/i18n";

type Tab = "upgrader" | "streak" | "contracts";

export default function UpgradePage() {
  const tx = useT();
  const [tab, setTab] = useState<Tab>("upgrader");
  useEffect(() => { if (window.location.hash === "#contracts") setTab("contracts"); if (window.location.hash === "#streak") setTab("streak"); }, []);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-black">{tx("Upgrade")}</h1>
        <p className="text-sm text-white/55">{tx("Turn items from your collection into better ones — every chance is shown before you commit.")}</p>
      </div>
      <div className="flex gap-1 rounded-xl border border-white/10 bg-[#171923] p-1" role="tablist">
        {([["upgrader", "Upgrader", ArrowUpCircle], ["streak", "Streak", Flame], ["contracts", "Trade-up contracts", FileSignature]] as const).map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-white/[.08] text-white" : "text-white/55 hover:text-white"}`}><Icon size={16} />{tx(label)}</button>
        ))}
      </div>
      {tab === "upgrader" ? <Upgrader /> : tab === "streak" ? <StreakUpgrader /> : <Contracts />}
      <PriceNote />
    </div>
  );
}

// ---------------- Trade-up contracts ----------------
const contractTiers = tiers.filter((t) => CONTRACT_SIZE[t.tier]);

function Contracts() {
  const tx = useT();
  const { state, hydrated, contract } = useDemo();
  const [tier, setTier] = useState<Tier>("Mil-Spec");
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<Skin | null>(null);
  const [resultWear, setResultWear] = useState<{ wear?: Wear; float?: number }>({});
  const [error, setError] = useState<string | null>(null);
  const size = CONTRACT_SIZE[tier]!;

  const eligible = useMemo(() => state.inventory.filter((i) => tierOf(skinById.get(i.skinId)!) === tier).map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId, i.wear) })).sort((a, b) => a.value - b.value), [state.inventory, tier]);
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
    setResultWear({ wear: res.wear, float: res.float });
    const rank = tierRank[tierOf(res.skin) ?? "Mil-Spec"];
    sfx.reveal(rank);
    if (rank >= 3) confetti();
  };

  if (!hydrated) return <p className="text-white/50">{tx("Loading…")}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {contractTiers.map((t) => (
          <button key={t.tier} type="button" aria-pressed={tier === t.tier} onClick={() => { setTier(t.tier); setPicked([]); setResult(null); }} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${tier === t.tier ? "bg-white/[.06]" : "text-white/60 hover:border-white/30"}`} style={{ borderColor: tier === t.tier ? `${t.color}99` : "rgba(255,255,255,.1)", color: tier === t.tier ? t.color : undefined }}>
            {CONTRACT_SIZE[t.tier]} × {tx(t.label)} → {tx(tiers.find((x) => x.tier === NEXT_TIER[t.tier])!.label)}
          </button>
        ))}
      </div>
      <p className="text-sm text-white/55">{tx("Put in exactly ")}{size} {tier}{tx(" items. You get one ")}{tx(tiers.find((x) => x.tier === NEXT_TIER[tier])!.label)}{tx(" item from the cases your inputs came from (level rewards and upgrades count as “any catalogue item”). Each input gives an equal share of the odds.")}</p>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{tx("Your ")}{tier}{tx(" items ")}<span className="text-sm font-normal text-white/45">{picked.length}/{size}{tx(" selected")}</span></h2>
            <button type="button" onClick={() => { setResult(null); setPicked(eligible.slice(0, size).map((i) => i.uid)); }} disabled={eligible.length < size} className="rounded-md border border-white/10 px-2.5 py-1 text-sm text-white/70 hover:border-white/30 disabled:opacity-40">{tx("Fill with cheapest")}</button>
          </div>
          {eligible.length === 0 ? <p className="py-6 text-center text-sm text-white/50">{tx("You have no ")}{tier}{tx(" items yet. Keep some drops instead of selling them.")}</p> : (
            <div className="grid max-h-[520px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-4">
              {eligible.map((i) => <ItemTile key={i.uid} skin={i.skin} wear={i.wear} float={i.float} compact selected={picked.includes(i.uid)} onClick={() => toggle(i.uid)} disabled={!picked.includes(i.uid) && picked.length >= size} />)}
            </div>
          )}
          {eligible.length > 0 && eligible.length < size && <p className="mt-3 text-sm text-amber-200/75">{tx("You need ")}{size - eligible.length}{tx(" more ")}{tier}{tx(" item")}{size - eligible.length === 1 ? "" : "s"}.</p>}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
          {result ? (
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
              <div className="text-sm font-bold uppercase tracking-wider" style={{ color: rarityColor(result) }}>{tx("Contract result")}</div>
              <div className="mx-auto mt-2 max-w-[240px]"><SkinArt skin={result} large /></div>
              <div className="mt-2 text-lg font-bold">{result.weapon} | {result.name}</div>
              <div className="flex items-center justify-center gap-2 text-xl font-black"><Usd skinId={result.id} wear={resultWear.wear} /><WearTag wear={resultWear.wear} float={resultWear.float} /></div>
              <p className="text-sm text-white/50">{tx("Added to your collection.")}</p>
              <button type="button" onClick={() => setResult(null)} className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/35">{tx("New contract")}</button>
            </motion.div>
          ) : (
            <>
              <h2 className="font-bold">{tx("Possible results")}</h2>
              {outcomes.length === 0 ? <p className="mt-2 text-sm text-white/50">{tx("Select ")}{size}{tx(" items to see every possible result and its chance.")}</p> : (
                <>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">{tx("You put in")}</div><div className="font-semibold">{formatMoney(inputValue)}</div></div>
                    <div className="rounded-lg bg-black/25 p-2"><div className="text-xs text-white/45">{tx("Average result")}</div><div className="font-semibold">{formatMoney(avgOut)}</div></div>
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
              <button type="button" onClick={sign} disabled={picked.length !== size} className="mt-4 w-full rounded-xl bg-[#ffa31a] px-4 py-3 font-black text-[#1a1206] hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:opacity-40">{tx("Sign contract (")}{picked.length}/{size})</button>
              {error && <p className="mt-2 text-sm text-red-300">{tx(error)}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
