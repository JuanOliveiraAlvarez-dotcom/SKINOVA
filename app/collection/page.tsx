"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpCircle, Coins, Search, Swords, X } from "lucide-react";
import { CatalogueBrowser } from "@/components/catalogue-browser";
import { caseById, inventoryValue, skinById, useDemo } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { CoinsWithUsd, ItemTile, PriceNote } from "@/components/price";
import { ItemThumb } from "@/components/skin-art";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { formatMoney, itemValue } from "@/lib/economy";
import { tierOf, tierRank, tiers } from "@/lib/odds";
import { collectionSets } from "@/lib/progression";

type Tab = "mine" | "sets" | "catalogue";

const sourceLabel = { case: "", level: "Level reward", upgrade: "Upgrader", contract: "Trade-up contract", battle: "Case battle" } as const;

export default function CollectionPage() {
  const { state, hydrated, value, sellOwned, claimSet } = useDemo();
  const [tab, setTab] = useState<Tab>("mine");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [tier, setTier] = useState("all");
  const [sort, setSort] = useState("value");
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (window.location.hash === "#sets") setTab("sets");
    if (window.location.hash === "#catalogue") setTab("catalogue");
  }, []);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.inventory
      .map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId, i.wear) }))
      .filter(({ skin }) => {
        if (q && !`${skin.weapon} ${skin.name}`.toLowerCase().includes(q)) return false;
        if (type !== "all" && weaponCategory(skin.weapon) !== type) return false;
        if (tier !== "all" && tierOf(skin) !== tier) return false;
        return true;
      });
    if (sort === "value") list.sort((a, b) => b.value - a.value || b.at - a.at);
    if (sort === "cheap") list.sort((a, b) => a.value - b.value || b.at - a.at);
    if (sort === "rarity") list.sort((a, b) => tierRank[tierOf(b.skin) ?? "Mil-Spec"] - tierRank[tierOf(a.skin) ?? "Mil-Spec"] || b.value - a.value);
    return list;
  }, [state.inventory, query, type, tier, sort]);

  // Drop selections for items that are gone (sold, upgraded…).
  useEffect(() => setSelected((sel) => sel.filter((id) => state.inventory.some((i) => i.uid === id))), [state.inventory]);

  const selectedValue = inventoryValue(state.inventory.filter((i) => selected.includes(i.uid)));
  const toggle = (id: string) => { setConfirm(false); setSelected((sel) => (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])); };
  const owned = new Set(state.inventory.map((i) => i.skinId));
  const tabs: [Tab, string][] = [["mine", `My items (${hydrated ? state.inventory.length : 0})`], ["sets", "Sets to complete"], ["catalogue", "All items"]];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl font-black">Collection</h1>
          <p className="text-sm text-white/55">Keep your best drops, sell the rest to top up your demo balance, or use them in the upgrader, trade-up contracts and battles.</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#171923] px-4 py-2.5 text-right">
          <div className="text-xs text-white/45">Collection value</div>
          <div className="text-xl font-black">{hydrated ? <CoinsWithUsd coins={value} /> : "—"}</div>
        </div>
      </div>
      <div className="flex gap-1 rounded-xl border border-white/10 bg-[#171923] p-1" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-white/[.08] text-white" : "text-white/55 hover:text-white"}`}>{label}</button>
        ))}
      </div>

      {tab === "mine" && (
        <section className="pb-20">
          <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
            <label className="relative"><span className="sr-only">Search your items</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full pl-9" placeholder="Search your items…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <select aria-label="Type" className="field" value={type} onChange={(e) => setType(e.target.value)}><option value="all">All types</option>{skinCategories.map((c) => <option key={c}>{c}</option>)}</select>
            <select aria-label="Rarity" className="field" value={tier} onChange={(e) => setTier(e.target.value)}><option value="all">All rarities</option>{tiers.map((t) => <option key={t.tier} value={t.tier}>{t.label}</option>)}</select>
            <select aria-label="Sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="value">Most valuable</option><option value="cheap">Least valuable</option><option value="rarity">Rarest first</option><option value="new">Newest first</option></select>
          </div>
          {hydrated && items.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/50">{items.length} item{items.length === 1 ? "" : "s"} shown · tap items to select</span>
              <button type="button" onClick={() => setSelected(items.map((i) => i.uid))} className="rounded-md border border-white/10 px-2.5 py-1 text-white/70 hover:border-white/30">Select all shown</button>
              <button type="button" onClick={() => setSelected(items.filter((i) => tierOf(i.skin) === "Mil-Spec").map((i) => i.uid))} className="rounded-md border border-white/10 px-2.5 py-1 text-white/70 hover:border-white/30">Select Mil-Spec</button>
              {selected.length > 0 && <button type="button" onClick={() => setSelected([])} className="rounded-md px-2 py-1 text-white/50 hover:text-white">Clear</button>}
            </div>
          )}
          {!hydrated ? <p className="text-white/50">Loading…</p> : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <p className="font-semibold text-white/70">{state.inventory.length ? "No items match these filters." : "Your collection is empty."}</p>
              {!state.inventory.length && <Link href="/" className="mt-3 inline-block rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-bold text-[#1a1206]">Open a case</Link>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {items.map(({ uid, skin, caseId, source, wear, float }) => (
                <ItemTile key={uid} skin={skin} wear={wear} float={float} selected={selected.includes(uid)} onClick={() => toggle(uid)} subtitle={source === "case" ? caseById.get(caseId ?? "")?.name : sourceLabel[source]} />
              ))}
            </div>
          )}
          <PriceNote className="mt-4" />

          {selected.length > 0 && (
            <div className="fixed inset-x-0 bottom-16 z-40 px-3 lg:bottom-4">
              <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#191b26]/95 p-3 shadow-2xl backdrop-blur">
                <div className="mr-auto text-sm"><strong>{selected.length}</strong> selected · <CoinsWithUsd coins={selectedValue} className="font-bold" /></div>
                {confirm ? (
                  <>
                    <button type="button" onClick={() => { sellOwned(selected); sfx.coin(); setSelected([]); setConfirm(false); }} className="rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-bold text-[#1a1206]">Confirm: sell for {formatMoney(selectedValue)}</button>
                    <button type="button" onClick={() => setConfirm(false)} className="rounded-lg border border-white/15 px-3 py-2 text-sm">Cancel</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => setConfirm(true)} className="flex items-center gap-1.5 rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-bold text-[#1a1206]"><Coins size={15} /> Sell</button>
                    <Link href="/upgrade" className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold hover:border-white/35"><ArrowUpCircle size={15} /> Upgrade</Link>
                    <button type="button" onClick={() => setSelected([])} aria-label="Clear selection" className="rounded-lg p-2 text-white/50 hover:text-white"><X size={16} /></button>
                  </>
                )}
              </div>
            </div>
          )}
          {hydrated && state.inventory.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link href="/upgrade" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#171923] p-4 hover:border-white/25"><ArrowUpCircle className="text-[#ffa31a]" /><div><div className="font-semibold">Upgrader & trade-up contracts</div><div className="text-sm text-white/50">Turn cheap items into better ones.</div></div></Link>
              <Link href="/battles" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#171923] p-4 hover:border-white/25"><Swords className="text-[#ffa31a]" /><div><div className="font-semibold">Case battles</div><div className="text-sm text-white/50">Open cases against bots — highest value wins.</div></div></Link>
            </div>
          )}
        </section>
      )}

      {tab === "sets" && (
        <section id="sets" className="space-y-3">
          <p className="text-sm text-white/55">Collect every non-gold item of a set to claim its one-time reward. Missing items are shown faded.</p>
          {collectionSets.map((set) => {
            const have = set.itemIds.filter((id) => owned.has(id)).length;
            const claimed = state.claimedSets.includes(set.id);
            const done = have === set.itemIds.length;
            return (
              <div key={set.id} className="rounded-xl border bg-[#171923] p-3" style={{ borderColor: `${set.accent}44` }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><span className="font-bold">{set.name}</span> <span className="text-sm text-white/50">{have}/{set.itemIds.length} · reward {formatMoney(set.reward)}</span></div>
                  <button type="button" onClick={() => claimSet(set.id)} disabled={!done || claimed} className="rounded-lg bg-[#ffa31a] px-3 py-1.5 text-sm font-bold text-[#1a1206] disabled:bg-white/10 disabled:text-white/40">{claimed ? "Claimed" : done ? "Claim reward" : "Incomplete"}</button>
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
