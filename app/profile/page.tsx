"use client";

import Link from "next/link";
import { useState } from "react";
import { Gift, History, RotateCcw, Trophy, User } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { CoinsWithUsd } from "@/components/price";
import { formatCoins } from "@/lib/economy";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { tierOf, tierRank, tiers } from "@/lib/odds";

export default function ProfilePage() {
  const { state, hydrated, level, value, rename, reset } = useDemo();
  const [name, setName] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  if (!hydrated) return <p className="text-white/50">Loading your demo profile…</p>;

  const best = [...state.drops].sort((a, b) => tierRank[tierOf(skinById.get(b.skinId)!) ?? "Mil-Spec"] - tierRank[tierOf(skinById.get(a.skinId)!) ?? "Mil-Spec"] || b.at - a.at)[0];
  const bestSkin = best && skinById.get(best.skinId);
  const stats = [
    ["Cases opened", state.stats.opened.toLocaleString("en-US")],
    ["Coins spent", formatCoins(state.stats.spent)],
    ["Coins earned", formatCoins(state.stats.earned)],
    ["Items sold", state.stats.sold.toLocaleString("en-US")],
    ["Upgrades won", `${state.stats.upgradesWon}/${state.stats.upgrades}`],
    ["Trade-up contracts", state.stats.contracts.toLocaleString("en-US")],
    ["Battles won", `${state.stats.battlesWon}/${state.stats.battles}`],
    ["Items in collection", state.inventory.length.toLocaleString("en-US")],
    ["Best collection value", formatCoins(Math.max(state.stats.peakValue, value))],
    ["Achievements", state.achievements.length.toLocaleString("en-US")],
    ["Check-in streak", `${state.streak.count} day${state.streak.count === 1 ? "" : "s"}`]
  ];

  return (
    <div className="space-y-5">
      <section className="grid gap-4 rounded-2xl border border-white/10 bg-[#121713] p-4 md:grid-cols-[auto_1fr_auto] md:items-center md:p-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#a3f65c]/15 text-[#a3f65c]"><User size={30} /></div>
        <div>
          {name === null ? (
            <h1 className="display text-4xl font-black">{state.name} <button type="button" onClick={() => setName(state.name)} className="ml-2 align-middle text-sm font-semibold text-[#a3f65c] hover:underline">Edit</button></h1>
          ) : (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); rename(name); setName(null); }}>
              <label className="sr-only" htmlFor="demo-name">Display name</label>
              <input id="demo-name" className="field" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoFocus />
              <button className="rounded-lg bg-[#a3f65c] px-3 text-sm font-bold text-[#101510]">Save</button>
            </form>
          )}
          <p className="text-sm text-white/50">Demo profile stored in this browser · no account, nothing leaves your device.</p>
          <div className="mt-3 max-w-md">
            <div className="flex justify-between text-sm"><span className="font-semibold">Level {level.level}</span><span className="text-white/50">{level.into}/{level.needed} XP</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#a3f65c]" style={{ width: `${(level.into / level.needed) * 100}%` }} /></div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/25 px-5 py-3 text-right">
          <div className="text-sm text-white/50">Demo balance</div>
          <div className="text-3xl font-black tabular-nums">◆ {state.coins.toLocaleString("en-US")}</div>
          <div className="text-xs text-white/40">Nova Coins · no monetary value</div>
          <div className="mt-2 border-t border-white/10 pt-2 text-sm text-white/50">Collection <CoinsWithUsd coins={value} className="font-semibold text-white" /></div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 lg:hidden">
        <Link href="/rewards" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold"><Gift size={15} className="text-[#a3f65c]" />Rewards & achievements</Link>
        <Link href="/ranking" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold"><Trophy size={15} className="text-[#a3f65c]" />Ranking</Link>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => <div key={label} className="rounded-xl border border-white/10 bg-[#121713] p-3"><div className="text-sm text-white/50">{label}</div><div className="mt-1 text-xl font-bold">{value}</div></div>)}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#121713] p-4">
          <h2 className="text-lg font-bold">Collection</h2>
          <div className="flex flex-wrap gap-2">
            {tiers.map((t) => <span key={t.tier} className="rounded-full border px-3 py-1 text-sm" style={{ borderColor: `${t.color}55`, color: t.color }}>{t.label}: {state.inventory.filter((i) => tierOf(skinById.get(i.skinId)!) === t.tier).length}</span>)}
          </div>
          {bestSkin ? (
            <div className="flex items-center gap-3 rounded-lg bg-black/20 p-2">
              <ItemThumb skin={bestSkin} className="h-16 w-20" />
              <div><div className="text-sm text-white/50">Best drop</div><div className="font-semibold">{bestSkin.weapon} | {bestSkin.name}</div><div className="text-sm" style={{ color: bestSkin.goldTier ? "#f6d477" : rarityHex(bestSkin.rarity) }}>{bestSkin.goldTier ? "★ Gold" : bestSkin.rarity} · {caseById.get(best.caseId)?.name}</div></div>
            </div>
          ) : <p className="text-sm text-white/50">No drops yet.</p>}
          <div className="grid grid-cols-5 gap-1.5">
            {state.inventory.slice(0, 10).map((i) => <ItemThumb key={i.uid} skin={skinById.get(i.skinId)!} className="h-12 w-full" />)}
          </div>
          <Link href="/collection" className="inline-block text-sm font-semibold text-[#a3f65c] hover:underline">Open full collection</Link>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#121713] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><History size={18} className="text-[#a3f65c]" />Nova Coin history</h2>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[#121713] text-left text-white/45"><tr><th className="py-1.5 font-medium">When</th><th className="font-medium">Reason</th><th className="text-right font-medium">Amount</th><th className="text-right font-medium">Balance</th></tr></thead>
              <tbody className="divide-y divide-white/[.05]">
                {state.history.map((h, i) => (
                  <tr key={`${h.at}-${i}`}>
                    <td className="whitespace-nowrap py-2 pr-2 text-white/45">{new Date(h.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="pr-2">{h.reason}</td>
                    <td className={`text-right font-semibold tabular-nums ${h.amount >= 0 ? "text-[#a3f65c]" : "text-white/70"}`}>{h.amount >= 0 ? "+" : "−"}{Math.abs(h.amount).toLocaleString("en-US")}</td>
                    <td className="text-right tabular-nums text-white/60">{h.balance.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-white/40">Showing the last {state.history.length} movements (up to 200). Nova Coins only work inside this simulator.</p>
        </section>
      </div>

      <section className="rounded-2xl border border-white/10 bg-[#121713] p-4">
        <h2 className="text-lg font-bold">Reset demo profile</h2>
        <p className="text-sm text-white/50">Clears your level, collection, missions and coin history in this browser and starts again with the starting demo balance.</p>
        {confirmReset ? (
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => { reset(); setConfirmReset(false); }} className="rounded-lg bg-red-400/90 px-4 py-2 text-sm font-bold text-black">Yes, reset everything</button>
            <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg border border-white/15 px-4 py-2 text-sm">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="mt-3 flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-sm hover:border-white/35"><RotateCcw size={15} /> Reset profile</button>
        )}
      </section>
    </div>
  );
}
