"use client";

import Link from "next/link";
import { useState } from "react";
import { Gift, History, RotateCcw, Trophy, User } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { CoinsWithUsd } from "@/components/price";
import { formatMoney } from "@/lib/economy";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { tierOf, tierRank, tiers } from "@/lib/odds";
import { useT } from "@/components/i18n";
import { SyncLabel, useAccount } from "@/components/account";

export default function ProfilePage() {
  const tx = useT();
  const { state, hydrated, level, value, rename, reset } = useDemo();
  const account = useAccount();
  const [name, setName] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  if (!hydrated) return <p className="text-white/50">{tx("Loading…")}</p>;

  const best = [...state.drops].sort((a, b) => tierRank[tierOf(skinById.get(b.skinId)!) ?? "Mil-Spec"] - tierRank[tierOf(skinById.get(a.skinId)!) ?? "Mil-Spec"] || b.at - a.at)[0];
  const bestSkin = best && skinById.get(best.skinId);
  const stats = [
    [tx("Cases opened"), state.stats.opened.toLocaleString("en-US")],
    [tx("Spent"), formatMoney(state.stats.spent)],
    [tx("Earned"), formatMoney(state.stats.earned)],
    [tx("Items sold"), state.stats.sold.toLocaleString("en-US")],
    [tx("Upgrades won"), `${state.stats.upgradesWon}/${state.stats.upgrades}`],
    [tx("Trade-up contracts"), state.stats.contracts.toLocaleString("en-US")],
    [tx("Battles won"), `${state.stats.battlesWon}/${state.stats.battles}`],
    [tx("Items in collection"), state.inventory.length.toLocaleString("en-US")],
    [tx("Best collection value"), formatMoney(Math.max(state.stats.peakValue, value))],
    [tx("Achievements"), state.achievements.length.toLocaleString("en-US")],
    [tx("Check-in streak"), tx(state.streak.count === 1 ? "{0} day" : "{0} days", [state.streak.count])]
  ];

  return (
    <div className="space-y-5">
      <section className="grid gap-4 rounded-2xl border border-white/10 bg-[#171923] p-4 md:grid-cols-[auto_1fr_auto] md:items-center md:p-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#ffa31a]/15 text-[#ffa31a]"><User size={30} /></div>
        <div>
          {name === null ? (
            <h1 className="display text-4xl font-black">{state.name} <button type="button" onClick={() => setName(state.name)} className="ml-2 align-middle text-sm font-semibold text-[#ffa31a] hover:underline">{tx("Edit")}</button></h1>
          ) : (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); rename(name); setName(null); }}>
              <label className="sr-only" htmlFor="demo-name">{tx("Display name")}</label>
              <input id="demo-name" className="field" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoFocus />
              <button className="rounded-lg bg-[#ffa31a] px-3 text-sm font-bold text-[#1a1206]">{tx("Save")}</button>
            </form>
          )}
          {state.title && <p className="text-sm font-bold text-[#c9a7ff]">«{tx(state.title)}» <Link href="/pass" className="font-normal text-white/40 hover:text-white">{tx("change")}</Link></p>}
          {account.user ? (
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-white/50"><span>{account.user.email}</span><SyncLabel status={account.sync} /></p>
          ) : (
            <p className="text-sm text-white/50">{tx("Saved in this browser only.")}{account.enabled && <> <Link href="/account" className="font-semibold text-[#ffa31a] hover:underline">{tx("Create a free account to keep it safe")}</Link></>}</p>
          )}
          <div className="mt-3 max-w-md">
            <div className="flex justify-between text-sm"><span className="font-semibold">{tx("Level ")}{level.level}</span><span className="text-white/50">{level.into}/{level.needed}{tx(" XP")}</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ffa31a]" style={{ width: `${(level.into / level.needed) * 100}%` }} /></div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/25 px-5 py-3 text-right">
          <div className="text-sm text-white/50">{tx("Balance")}</div>
          <div className="text-3xl font-black tabular-nums">{formatMoney(state.coins)}</div>
          <div className="text-xs text-white/40">{tx("Demo dollars · no cash value")}</div>
          <div className="mt-2 border-t border-white/10 pt-2 text-sm text-white/50">{tx("Collection ")}<CoinsWithUsd coins={value} className="font-semibold text-white" /></div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 lg:hidden">
        <Link href="/rewards" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold"><Gift size={15} className="text-[#ffa31a]" />{tx("Rewards & achievements")}</Link>
        <Link href="/ranking" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold"><Trophy size={15} className="text-[#ffa31a]" />{tx("Ranking")}</Link>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => <div key={label} className="rounded-xl border border-white/10 bg-[#171923] p-3"><div className="text-sm text-white/50">{tx(label)}</div><div className="mt-1 text-xl font-bold">{value}</div></div>)}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#171923] p-4">
          <h2 className="text-lg font-bold">{tx("Collection")}</h2>
          <div className="flex flex-wrap gap-2">
            {tiers.map((t) => <span key={t.tier} className="rounded-full border px-3 py-1 text-sm" style={{ borderColor: `${t.color}55`, color: t.color }}>{tx(t.label)}: {state.inventory.filter((i) => tierOf(skinById.get(i.skinId)!) === t.tier).length}</span>)}
          </div>
          {bestSkin ? (
            <div className="flex items-center gap-3 rounded-lg bg-black/20 p-2">
              <ItemThumb skin={bestSkin} className="h-16 w-20" />
              <div><div className="text-sm text-white/50">{tx("Best drop")}</div><div className="font-semibold">{bestSkin.weapon} | {bestSkin.name}</div><div className="text-sm" style={{ color: bestSkin.goldTier ? "#f6d477" : rarityHex(bestSkin.rarity) }}>{bestSkin.goldTier ? tx("★ Gold") : bestSkin.rarity} · {caseById.get(best.caseId)?.name}</div></div>
            </div>
          ) : <p className="text-sm text-white/50">{tx("No drops yet.")}</p>}
          <div className="grid grid-cols-5 gap-1.5">
            {state.inventory.slice(0, 10).map((i) => <ItemThumb key={i.uid} skin={skinById.get(i.skinId)!} className="h-12 w-full" />)}
          </div>
          <Link href="/collection" className="inline-block text-sm font-semibold text-[#ffa31a] hover:underline">{tx("Open full collection")}</Link>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><History size={18} className="text-[#ffa31a]" />{tx("Balance history")}</h2>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[#171923] text-left text-white/45"><tr><th className="py-1.5 font-medium">{tx("When")}</th><th className="font-medium">{tx("Reason")}</th><th className="text-right font-medium">{tx("Amount")}</th><th className="text-right font-medium">{tx("Balance")}</th></tr></thead>
              <tbody className="divide-y divide-white/[.05]">
                {state.history.map((h, i) => (
                  <tr key={`${h.at}-${i}`}>
                    <td className="whitespace-nowrap py-2 pr-2 text-white/45">{new Date(h.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="pr-2">{tx(h.reason)}</td>
                    <td className={`text-right font-semibold tabular-nums ${h.amount >= 0 ? "text-[#ffa31a]" : "text-white/70"}`}>{h.amount >= 0 ? "+" : "−"}{formatMoney(Math.abs(h.amount))}</td>
                    <td className="text-right tabular-nums text-white/60">{formatMoney(h.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-white/40">{tx("Showing the last ")}{state.history.length}{tx(" movements (up to 200). The demo balance only works inside this simulator.")}</p>
        </section>
      </div>

      <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
        <h2 className="text-lg font-bold">{tx("Reset profile")}</h2>
        <p className="text-sm text-white/50">{tx("Clears your level, collection, missions and balance history in this browser and starts again with the starting balance.")}</p>
        {confirmReset ? (
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => { reset(); setConfirmReset(false); }} className="rounded-lg bg-red-400/90 px-4 py-2 text-sm font-bold text-black">{tx("Yes, reset everything")}</button>
            <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg border border-white/15 px-4 py-2 text-sm">{tx("Cancel")}</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="mt-3 flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-sm hover:border-white/35"><RotateCcw size={15} />{tx(" Reset profile")}</button>
        )}
      </section>
    </div>
  );
}
