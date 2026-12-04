"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Recycle, Search } from "lucide-react";
import { CatalogueBrowser } from "@/components/catalogue-browser";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { ItemThumb, SkinArt, rarityHex } from "@/components/skin-art";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { tierOf, tierRank, tiers } from "@/lib/odds";
import { collectionSets, recycleCredit } from "@/lib/progression";

type Tab = "mine" | "sets" | "catalogue";

export default function CollectionPage() {
  const { state, hydrated, recycleOwned, claimSet } = useDemo();
  const [tab, setTab] = useState<Tab>("mine");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [tier, setTier] = useState("all");
  const [sort, setSort] = useState("new");
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    if (window.location.hash === "#sets") setTab("sets");
    if (window.location.hash === "#catalogue") setTab("catalogue");
  }, []);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.inventory
      .map((i) => ({ ...i, skin: skinById.get(i.skinId)! }))
      .filter(({ skin }) => {
        if (q && !`${skin.weapon} ${skin.name}`.toLowerCase().includes(q)) return false;
        if (type !== "all" && weaponCategory(skin.weapon) !== type) return false;
        if (tier !== "all" && tierOf(skin) !== tier) return false;
        return true;
      });
    if (sort === "rarity") list.sort((a, b) => tierRank[tierOf(b.skin) ?? "Mil-Spec"] - tierRank[tierOf(a.skin) ?? "Mil-Spec"] || b.at - a.at);
    return list;
  }, [state.inventory, query, type, tier, sort]);

  const owned = new Set(state.inventory.map((i) => i.skinId));
  const tabs: [Tab, string][] = [["mine", `My items (${hydrated ? state.inventory.length : 0})`], ["sets", "Sets to complete"], ["catalogue", "All items"]];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-black">Collection</h1>
        <p className="text-sm text-white/55">Your demo collection is saved in this browser only. Items are fictional and cannot be withdrawn, traded or sent to Steam.</p>
      </div>
      <div className="flex gap-1 rounded-xl border border-white/10 bg-[#121713] p-1" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-white/[.08] text-white" : "text-white/55 hover:text-white"}`}>{label}</button>
        ))}
      </div>

      {tab === "mine" && (
        <section>
          <div className="mb-4 flex flex-wrap gap-2">
            {tiers.map((t) => <span key={t.tier} className="rounded-full border px-3 py-1 text-sm" style={{ borderColor: `${t.color}55`, color: t.color }}>{t.label}: {state.inventory.filter((i) => tierOf(skinById.get(i.skinId)!) === t.tier).length}</span>)}
          </div>
          <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
            <label className="relative"><span className="sr-only">Search your items</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full pl-9" placeholder="Search your items…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <select aria-label="Type" className="field" value={type} onChange={(e) => setType(e.target.value)}><option value="all">All types</option>{skinCategories.map((c) => <option key={c}>{c}</option>)}</select>
            <select aria-label="Rarity" className="field" value={tier} onChange={(e) => setTier(e.target.value)}><option value="all">All rarities</option>{tiers.map((t) => <option key={t.tier} value={t.tier}>{t.label}</option>)}</select>
            <select aria-label="Sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest first</option><option value="rarity">Rarest first</option></select>
          </div>
          {!hydrated ? <p className="text-white/50">Loading…</p> : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <p className="font-semibold text-white/70">{state.inventory.length ? "No items match these filters." : "Your collection is empty."}</p>
              {!state.inventory.length && <Link href="/" className="mt-3 inline-block rounded-lg bg-[#a3f65c] px-4 py-2 text-sm font-bold text-[#101510]">Open a case</Link>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {items.map(({ uid, skin, caseId, source }) => {
                const credit = recycleCredit[tierOf(skin) ?? "Mil-Spec"];
                return (
                  <div key={uid} className="rounded-xl border border-white/[.07] bg-[#121713] p-2">
                    <SkinArt skin={skin} />
                    <div className="px-1 pt-2 text-xs text-white/50">{skin.weapon}</div>
                    <div className="truncate px-1 font-semibold">{skin.name}</div>
                    <div className="truncate px-1 text-xs" style={{ color: skin.goldTier ? "#f6d477" : rarityHex(skin.rarity) }}>{source === "level" ? "Level reward" : caseById.get(caseId ?? "")?.name}</div>
                    {confirm === uid ? (
                      <div className="mt-2 grid grid-cols-2 gap-1">
                        <button type="button" onClick={() => { recycleOwned(uid); setConfirm(null); }} className="rounded-md bg-[#a3f65c] py-1.5 text-xs font-bold text-[#101510]">Recycle ◆{credit}</button>
                        <button type="button" onClick={() => setConfirm(null)} className="rounded-md border border-white/15 py-1.5 text-xs">Cancel</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirm(uid)} className="mt-2 flex w-full items-center justify-center gap-1 rounded-md border border-white/10 py-1.5 text-xs text-white/65 hover:border-white/30"><Recycle size={13} /> Recycle</button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "sets" && (
        <section id="sets" className="space-y-3">
          <p className="text-sm text-white/55">Collect every non-gold item of a set to claim its one-time demo reward. Missing items are shown faded.</p>
          {collectionSets.map((set) => {
            const have = set.itemIds.filter((id) => owned.has(id)).length;
            const claimed = state.claimedSets.includes(set.id);
            const done = have === set.itemIds.length;
            return (
              <div key={set.id} className="rounded-xl border bg-[#121713] p-3" style={{ borderColor: `${set.accent}44` }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><span className="font-bold">{set.name}</span> <span className="text-sm text-white/50">{have}/{set.itemIds.length} · reward ◆ {set.reward}</span></div>
                  <button type="button" onClick={() => claimSet(set.id)} disabled={!done || claimed} className="rounded-lg bg-[#a3f65c] px-3 py-1.5 text-sm font-bold text-[#101510] disabled:bg-white/10 disabled:text-white/40">{claimed ? "Claimed" : done ? "Claim reward" : "Incomplete"}</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {set.itemIds.map((id) => { const s = skinById.get(id)!; return <div key={id} title={`${s.weapon} | ${s.name}${owned.has(id) ? "" : " (missing)"}`} className={owned.has(id) ? "" : "opacity-30 grayscale"}><ItemThumb skin={s} className="h-12 w-14" /></div>; })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === "catalogue" && <CatalogueBrowser />}
    </div>
  );
}
