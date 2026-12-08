"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpCircle, Coins, Crown, Gem, Layers, Package, Search, Star, Swords, X } from "lucide-react";
import { CatalogueBrowser } from "@/components/catalogue-browser";
import { caseById, inventoryValue, skinById, useDemo } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { CoinsWithUsd, ItemTile, PriceNote } from "@/components/price";
import { ItemThumb } from "@/components/skin-art";
import { skins as catalogue } from "@/lib/data/catalog";
import type { Skin } from "@/types/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { formatMoney, itemValue } from "@/lib/economy";
import { tierColor, tierOf, tierRank, tiers } from "@/lib/odds";
import { collectionSets } from "@/lib/progression";
import { useT } from "@/components/i18n";

type Tab = "mine" | "sets" | "catalogue";

const sourceLabel = { case: "", level: "Level reward", upgrade: "Upgrader", contract: "Trade-up contract", battle: "Case battle", admin: "Admin gift", wheel: "Prize wheel", mission: "Mission reward" } as const;

const catalogueSize = catalogue.length;

/** Summary of the collection: totals, the three most valuable items and the rarity mix (click a rarity to filter). */
function Overview({ items, favourites, tier, onTier }: { items: { uid: string; skin: Skin; value: number; wear?: import("@/lib/wear").Wear }[]; favourites: number; tier: string; onTier: (t: string) => void }) {
  const tx = useT();
  const unique = new Set(items.map((i) => i.skin.id)).size;
  const top = [...items].sort((a, b) => b.value - a.value).slice(0, 3);
  const counts = tiers.map((t) => ({ ...t, n: items.filter((i) => tierOf(i.skin) === t.tier).length }));
  const counted = counts.reduce((a, c) => a + c.n, 0) || 1;
  const stat = (icon: React.ReactNode, label: string, value: React.ReactNode, note?: React.ReactNode) => (
    <div className="rounded-xl border border-white/10 bg-[#14201a] p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/45">{icon}{label}</div>
      <div className="mt-1 text-2xl font-black tabular-nums">{value}</div>
      {note && <div className="text-xs text-white/45">{note}</div>}
    </div>
  );
  return (
    <div className="mb-5 space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stat(<Package size={13} />, tx("Items"), items.length)}
        {stat(<Layers size={13} />, tx("Different skins"), unique, tx("{0}% of the catalogue", [((unique / catalogueSize) * 100).toFixed(1)]))}
        {stat(<Gem size={13} />, tx("Most valuable"), top[0] ? formatMoney(top[0].value) : "—", top[0] ? `${top[0].skin.weapon} | ${top[0].skin.name}` : undefined)}
        {stat(<Star size={13} />, tx("Favourites"), favourites, tx("kept out of bulk sells"))}
      </div>

      {top.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#1d1a2b] via-[#14201a] to-[#14201a] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wider text-white/70"><Crown size={15} className="text-[#f6d477]" />{tx("Showcase")}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {top.map((i, n) => {
              const t = tierOf(i.skin);
              const color = t ? tierColor(t) : "#8b93a7";
              return (
                <div key={i.uid} className="relative overflow-hidden rounded-xl border bg-[#0f1a14] p-3" style={{ borderColor: `${color}55`, boxShadow: `0 0 30px -12px ${color}` }}>
                  <span className="absolute left-3 top-2 display text-3xl font-black text-white/15">#{n + 1}</span>
                  <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color }} />
                  <div className="grid place-items-center py-1"><ItemThumb skin={i.skin} className="h-24 w-36" /></div>
                  <div className="truncate text-[11px] text-white/45">{i.skin.weapon}</div>
                  <div className="truncate font-bold">{i.skin.name}</div>
                  <div className="mt-0.5 flex items-center justify-between text-sm"><span style={{ color }} className="text-xs font-bold">{t ? tx(tiers.find((x) => x.tier === t)!.label) : i.skin.rarity}</span><span className="font-black tabular-nums">{formatMoney(i.value)}</span></div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-white/10 bg-[#14201a] p-4">
        <div className="mb-2 flex items-center justify-between text-sm"><span className="font-black">{tx("Rarity mix")}</span><span className="text-xs text-white/45">{tx("Tap a rarity to filter")}</span></div>
        <div className="flex h-3 overflow-hidden rounded-full bg-white/5">
          {counts.filter((c) => c.n).map((c) => <span key={c.tier} style={{ width: `${(c.n / counted) * 100}%`, background: c.color }} title={`${c.label}: ${c.n}`} />)}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {counts.map((c) => (
            <button key={c.tier} type="button" aria-pressed={tier === c.tier} onClick={() => onTier(tier === c.tier ? "all" : c.tier)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${tier === c.tier ? "bg-white/10" : "hover:bg-white/5"}`} style={{ borderColor: tier === c.tier ? c.color : "rgba(255,255,255,.1)" }}>
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{tx(c.label)}<span className="tabular-nums text-white/50">{c.n}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function CollectionPage() {
  const tx = useT();
  const { state, hydrated, value, sellOwned, claimSet, toggleFavorite } = useDemo();
  const [favOnly, setFavOnly] = useState(false);
  const favorites = useMemo(() => new Set(state.favorites ?? []), [state.favorites]);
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
      })
      .filter((i) => !favOnly || favorites.has(i.uid));
    if (sort === "value") list.sort((a, b) => b.value - a.value || b.at - a.at);
    if (sort === "cheap") list.sort((a, b) => a.value - b.value || b.at - a.at);
    if (sort === "rarity") list.sort((a, b) => tierRank[tierOf(b.skin) ?? "Mil-Spec"] - tierRank[tierOf(a.skin) ?? "Mil-Spec"] || b.value - a.value);
    if (sort === "new") list.sort((a, b) => b.at - a.at);
    return list;
  }, [state.inventory, query, type, tier, sort, favOnly, favorites]);

  const allItems = useMemo(() => state.inventory.map((i) => ({ uid: i.uid, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId, i.wear), wear: i.wear })), [state.inventory]);

  // Drop selections for items that are gone (sold, upgraded…).
  useEffect(() => setSelected((sel) => sel.filter((id) => state.inventory.some((i) => i.uid === id))), [state.inventory]);

  // Favourites are never sold in bulk: unstar an item to sell it.
  const sellable = selected.filter((id) => !favorites.has(id));
  const keptFavs = selected.length - sellable.length;
  const selectedValue = inventoryValue(state.inventory.filter((i) => sellable.includes(i.uid)));
  const single = selected.length === 1 ? state.inventory.find((i) => i.uid === selected[0]) : undefined;
  const singleCase = single?.caseId ? caseById.get(single.caseId) : undefined;
  const upgradeHref = `/upgrade?items=${selected.slice(0, 5).join(",")}`;
  const toggle = (id: string) => { setConfirm(false); setSelected((sel) => (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])); };
  const owned = new Set(state.inventory.map((i) => i.skinId));
  const tabs: [Tab, string][] = [["mine", tx("My items ({0})", [hydrated ? state.inventory.length : 0])], ["sets", tx("Sets to complete")], ["catalogue", tx("All items")]];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl font-black">{tx("Collection")}</h1>
          <p className="text-sm text-white/55">{tx("Keep your best drops, sell the rest to top up your demo balance, or use them in the upgrader, trade-up contracts and battles.")}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#14201a] px-4 py-2.5 text-right">
          <div className="text-xs text-white/45">{tx("Collection value")}</div>
          <div className="text-xl font-black">{hydrated ? <CoinsWithUsd coins={value} /> : "—"}</div>
        </div>
      </div>
      <div className="flex gap-1 rounded-xl border border-white/10 bg-[#14201a] p-1" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-white/[.08] text-white" : "text-white/55 hover:text-white"}`}>{tx(label)}</button>
        ))}
      </div>

      {tab === "mine" && (
        <section className="pb-20">
          {hydrated && state.inventory.length > 0 && <Overview items={allItems} favourites={favorites.size} tier={tier} onTier={setTier} />}
          <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
            <label className="relative"><span className="sr-only">{tx("Search your items")}</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full pl-9" placeholder={tx("Search your items…")} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <select aria-label={tx("Type")} className="field" value={type} onChange={(e) => setType(e.target.value)}><option value="all">{tx("All types")}</option>{skinCategories.map((c) => <option key={c}>{c}</option>)}</select>
            <select aria-label={tx("Rarity")} className="field" value={tier} onChange={(e) => setTier(e.target.value)}><option value="all">{tx("All rarities")}</option>{tiers.map((t) => <option key={t.tier} value={t.tier}>{tx(t.label)}</option>)}</select>
            <button type="button" aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)} className={`field flex items-center justify-center gap-1.5 ${favOnly ? "border-[#ffd23f]/60 text-[#ffd23f]" : ""}`}><Star size={14} className={favOnly ? "fill-[#ffd23f]" : ""} />{tx(" Favourites (")}{hydrated ? favorites.size : 0})</button>
            <select aria-label={tx("Sort")} className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="value">{tx("Most valuable")}</option><option value="cheap">{tx("Least valuable")}</option><option value="rarity">{tx("Rarest first")}</option><option value="new">{tx("Newest first")}</option></select>
          </div>
          {hydrated && items.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/50">{items.length}{tx(" item")}{items.length === 1 ? "" : "s"}{tx(" shown · tap items to select")}{favorites.size > 0 ? tx(" · bulk selections skip favourites") : ""}</span>
              <button type="button" onClick={() => setSelected(items.filter((i) => !favorites.has(i.uid)).map((i) => i.uid))} className="rounded-md border border-white/10 px-2.5 py-1 text-white/70 hover:border-white/30">{tx("Select all shown")}</button>
              <button type="button" onClick={() => setSelected(items.filter((i) => tierOf(i.skin) === "Mil-Spec" && !favorites.has(i.uid)).map((i) => i.uid))} className="rounded-md border border-white/10 px-2.5 py-1 text-white/70 hover:border-white/30">{tx("Select Mil-Spec")}</button>
              {selected.length > 0 && <button type="button" onClick={() => setSelected([])} className="rounded-md px-2 py-1 text-white/50 hover:text-white">{tx("Clear")}</button>}
            </div>
          )}
          {!hydrated ? <p className="text-white/50">{tx("Loading…")}</p> : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <p className="font-semibold text-white/70">{state.inventory.length ? (favOnly && !favorites.size ? tx("No favourites yet — tap the star on an item to keep it safe from bulk sells.") : tx("No items match these filters.")) : tx("Your collection is empty.")}</p>
              {!state.inventory.length && <p className="mt-1 text-sm text-white/45">{tx("Every case shows its full contents and odds before you open it.")}</p>}
              {!state.inventory.length && <Link href="/" className="mt-3 inline-block rounded-lg bg-[#e8ad3e] px-4 py-2 text-sm font-bold text-[#1a1306]">{tx("Open a case")}</Link>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {items.map(({ uid, skin, caseId, source, wear, float }) => {
                const fav = favorites.has(uid);
                return (
                  <div key={uid} className="relative">
                    <ItemTile skin={skin} wear={wear} float={float} selected={selected.includes(uid)} onClick={() => toggle(uid)} subtitle={source === "case" ? caseById.get(caseId ?? "")?.name : tx(sourceLabel[source])} />
                    <button type="button" onClick={() => { toggleFavorite(uid); sfx.click(); }} aria-pressed={fav} aria-label={fav ? tx("Remove {0} from favourites", [`${skin.weapon} | ${skin.name}`]) : tx("Add {0} to favourites", [`${skin.weapon} | ${skin.name}`])} title={fav ? tx("Favourite: kept out of bulk sells") : tx("Mark as favourite")} className={`absolute left-2.5 top-2.5 z-20 grid h-7 w-7 place-items-center rounded-full backdrop-blur transition active:scale-90 ${fav ? "bg-[#ffd23f]/20 text-[#ffd23f]" : "bg-black/40 text-white/40 hover:text-white"}`}>
                      <Star size={14} className={fav ? "fill-[#ffd23f]" : ""} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <PriceNote className="mt-4" />

          {selected.length > 0 && (
            <div className="fixed inset-x-0 bottom-16 z-40 px-3 lg:bottom-4">
              <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#16231c]/95 p-3 shadow-2xl backdrop-blur">
                <div className="mr-auto text-sm"><strong>{selected.length}</strong>{tx(" selected · ")}<CoinsWithUsd coins={selectedValue} className="font-bold" />{keptFavs > 0 && <span className="ml-1 text-xs text-[#ffd23f]">· {keptFavs}{tx(" favourite")}{keptFavs === 1 ? "" : "s"}{tx(" kept")}</span>}</div>
                {confirm ? (
                  <>
                    <button type="button" onClick={() => { sellOwned(sellable); sfx.coin(); setSelected([]); setConfirm(false); }} className="rounded-lg bg-[#e8ad3e] px-4 py-2 text-sm font-bold text-[#1a1306]">{tx("Confirm: sell ")}{sellable.length}{tx(" for ")}{formatMoney(selectedValue)}</button>
                    <button type="button" onClick={() => setConfirm(false)} className="rounded-lg border border-white/15 px-3 py-2 text-sm">{tx("Cancel")}</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => setConfirm(true)} disabled={!sellable.length} className="flex items-center gap-1.5 rounded-lg bg-[#e8ad3e] px-4 py-2 text-sm font-bold text-[#1a1306] disabled:bg-white/10 disabled:text-white/40"><Coins size={15} />{tx(" Sell")}</button>
                    <Link href={upgradeHref} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold hover:border-white/35" title={selected.length > 5 ? tx("The upgrader takes up to 5 items: the first 5 are used") : undefined}><ArrowUpCircle size={15} /> {single ? tx("Upgrade this") : tx("Upgrade {0}", [Math.min(5, selected.length)])}</Link>
                    {singleCase && <Link href={`/case/${singleCase.id}`} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold hover:border-white/35"><Package size={15} />{tx(" Open ")}{singleCase.name}{tx(" again")}</Link>}
                    <button type="button" onClick={() => setSelected([])} aria-label={tx("Clear selection")} className="rounded-lg p-2 text-white/50 hover:text-white"><X size={16} /></button>
                  </>
                )}
              </div>
            </div>
          )}
          {hydrated && state.inventory.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link href="/upgrade" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#14201a] p-4 hover:border-white/25"><ArrowUpCircle className="text-[#e8ad3e]" /><div><div className="font-semibold">{tx("Upgrader & trade-up contracts")}</div><div className="text-sm text-white/50">{tx("Turn cheap items into better ones.")}</div></div></Link>
              <Link href="/battles" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#14201a] p-4 hover:border-white/25"><Swords className="text-[#e8ad3e]" /><div><div className="font-semibold">{tx("Case battles")}</div><div className="text-sm text-white/50">{tx("Open cases against bots — highest value wins.")}</div></div></Link>
            </div>
          )}
        </section>
      )}

      {tab === "sets" && (
        <section id="sets" className="space-y-3">
          <p className="text-sm text-white/55">{tx("Collect every non-gold item of a set to claim its one-time reward. Missing items are shown faded.")}</p>
          {[...collectionSets].map((set) => {
            const have = set.itemIds.filter((id) => owned.has(id)).length;
            const claimed = state.claimedSets.includes(set.id);
            return { set, have, claimed, order: claimed ? 2 : have === set.itemIds.length ? -1 : 1 - have / set.itemIds.length };
          }).sort((a, b) => a.order - b.order).map(({ set, have, claimed }) => {
            const done = have === set.itemIds.length;
            return (
              <div key={set.id} className="rounded-xl border bg-[#14201a] p-3" style={{ borderColor: `${set.accent}44` }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><span className="font-bold">{set.name}</span> <span className="text-sm text-white/50">{have}/{set.itemIds.length}{tx(" · reward ")}{formatMoney(set.reward)}</span></div>
                  <span className="text-xs text-white/45">{claimed ? "" : done ? tx("Complete!") : tx("{0} missing", [set.itemIds.length - have])}</span>
                  <button type="button" onClick={() => claimSet(set.id)} disabled={!done || claimed} className="rounded-lg bg-[#e8ad3e] px-3 py-1.5 text-sm font-bold text-[#1a1306] disabled:bg-white/10 disabled:text-white/40">{claimed ? tx("Claimed") : done ? tx("Claim reward") : tx("Incomplete")}</button>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full transition-[width]" style={{ width: `${(have / set.itemIds.length) * 100}%`, background: claimed ? "#3fd18c" : set.accent }} /></div>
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
