"use client";

import Link from "next/link";
import { useState } from "react";
import { Gift, History, Pencil, RotateCcw, Trophy, Wallet, Package } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { formatMoney } from "@/lib/economy";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { tierOf, tierRank, tiers } from "@/lib/odds";
import { useT } from "@/components/i18n";
import { SyncLabel, useAccount } from "@/components/account";
import { DefuseKit } from "@/components/upgrade-wheel";
import { UPGRADE_MAX_KITS } from "@/lib/trade";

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
    [tx("Check-in streak"), tx(state.streak.count === 1 ? "{0} day" : "{0} days", [state.streak.count])],
    [tx("Defuse kits"), `${(state.defuseKits ?? []).length}/${UPGRADE_MAX_KITS}`]
  ];
  const initial = (state.name.trim()[0] ?? "?").toUpperCase();
  const pct = Math.min(100, (level.into / level.needed) * 100);

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#171923] p-4 md:p-6">
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-[#ffa31a]/10 blur-3xl" />
        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-center">
          {/* who */}
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative shrink-0">
              <div className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-[#ffc35a] to-[#e07b00] text-4xl font-black text-[#1a1206] shadow-[0_10px_30px_-10px_rgba(255,163,26,.8)] md:h-24 md:w-24 md:text-5xl">{initial}</div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#ffa31a]/40 bg-[#0d0e14] px-2 py-0.5 text-[11px] font-black text-[#ffa31a]">{tx("Lv. {0}", [level.level])}</span>
            </div>
            <div className="min-w-0 flex-1">
              {name === null ? (
                <div className="flex min-w-0 items-center gap-2">
                  <h1 className="display truncate text-3xl font-black md:text-4xl">{state.name}</h1>
                  <button type="button" onClick={() => setName(state.name)} className="shrink-0 rounded-lg p-1.5 text-white/40 hover:bg-white/5 hover:text-[#ffa31a]" aria-label={tx("Edit")} title={tx("Edit")}><Pencil size={15} /></button>
                </div>
              ) : (
                <form className="flex min-w-0 gap-2" onSubmit={(e) => { e.preventDefault(); rename(name); setName(null); }}>
                  <label className="sr-only" htmlFor="demo-name">{tx("Display name")}</label>
                  <input id="demo-name" className="field min-w-0 flex-1" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoFocus />
                  <button className="shrink-0 rounded-lg bg-[#ffa31a] px-3 text-sm font-bold text-[#1a1206]">{tx("Save")}</button>
                </form>
              )}
              {state.title && <p className="truncate text-sm font-bold text-[#c9a7ff]">«{tx(state.title)}» <Link href="/pass" className="font-normal text-white/40 hover:text-white">{tx("change")}</Link></p>}
              {account.user ? (
                <p className="flex min-w-0 flex-wrap items-center gap-x-3 text-sm text-white/50"><span className="min-w-0 truncate">{account.user.email}</span><SyncLabel status={account.sync} /></p>
              ) : (
                <p className="text-sm text-white/50">{tx("Saved in this browser only.")}{account.enabled && <> <Link href="/account" className="font-semibold text-[#ffa31a] hover:underline">{tx("Create a free account to keep it safe")}</Link></>}</p>
              )}
              <div className="mt-3">
                <div className="flex justify-between gap-2 text-xs"><span className="font-bold">{tx("Level ")}{level.level}</span><span className="tabular-nums text-white/50">{level.into}/{level.needed}{tx(" XP")}</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffc35a] to-[#ffa31a]" style={{ width: `${pct}%` }} /></div>
              </div>
            </div>
          </div>

          {/* money */}
          <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-[#ffa31a]/25 bg-[#ffa31a]/[.06] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[.12em] text-[#ffa31a]"><Wallet size={13} />{tx("Balance")}</div>
              <div className="mt-1 break-all text-2xl font-black tabular-nums" title={formatMoney(state.coins)}>{formatMoney(state.coins)}</div>
              <div className="truncate text-[11px] text-white/40">{tx("Demo dollars · no cash value")}</div>
            </div>
            <div className="min-w-0 rounded-xl border border-white/10 bg-black/25 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[.12em] text-white/50"><Package size={13} />{tx("Collection")}</div>
              <div className="mt-1 break-all text-2xl font-black tabular-nums" title={formatMoney(value)}>{formatMoney(value)}</div>
              <div className="truncate text-[11px] text-white/40">{tx("{0} items", [state.inventory.length])}</div>
            </div>
            <div className="flex min-w-0 items-center gap-2 rounded-xl sm:col-span-2 border border-white/10 bg-black/25 px-3 py-2">
              <DefuseKit className={`h-7 w-7 shrink-0 ${(state.defuseKits ?? []).length ? "" : "opacity-40 grayscale"}`} blink={false} />
              <span className="min-w-0 truncate text-xs text-white/55"><b className="text-white">{tx("Defuse kit {0}", [(state.defuseKits ?? []).length])}</b> · {tx("extra lives in the upgrader")}</span>
              <Link href="/upgrade" className="ml-auto shrink-0 text-xs font-bold text-[#ffa31a] hover:underline">{tx("Upgrade")}</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 lg:hidden">
        <Link href="/rewards" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold"><Gift size={15} className="text-[#ffa31a]" />{tx("Rewards & achievements")}</Link>
        <Link href="/ranking" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold"><Trophy size={15} className="text-[#ffa31a]" />{tx("Ranking")}</Link>
      </div>

      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border border-white/10 bg-[#171923] px-3 py-2.5"><div className="truncate text-xs text-white/50" title={label}>{label}</div><div className="mt-0.5 truncate text-lg font-black tabular-nums" title={value}>{value}</div></div>)}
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
              <thead className="sticky top-0 bg-[#171923] text-left text-white/45"><tr><th className="py-1.5 font-medium">{tx("When")}</th><th className="font-medium">{tx("Reason")}</th><th className="text-right font-medium">{tx("Amount")}</th><th className="hidden text-right font-medium sm:table-cell">{tx("Balance")}</th></tr></thead>
              <tbody className="divide-y divide-white/[.05]">
                {state.history.map((h, i) => (
                  <tr key={`${h.at}-${i}`}>
                    <td className="whitespace-nowrap py-2 pr-2 text-white/45">{new Date(h.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="break-words pr-2">{tx(h.reason)}</td>
                    <td className={`whitespace-nowrap text-right font-semibold tabular-nums ${h.amount >= 0 ? "text-[#ffa31a]" : "text-white/70"}`}>{h.amount >= 0 ? "+" : "−"}{formatMoney(Math.abs(h.amount))}</td>
                    <td className="hidden text-right tabular-nums text-white/60 sm:table-cell">{formatMoney(h.balance)}</td>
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
