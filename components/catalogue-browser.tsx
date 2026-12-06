"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Usd } from "@/components/price";
import { SkinArt, rarityHex } from "@/components/skin-art";
import { cases, skins } from "@/lib/data/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { events } from "@/lib/data/events";
import { skinCollections as weaponCollections } from "@/lib/data/weapon-items";
import { highendCollections } from "@/lib/data/highend-items";

const skinCollections: Record<string, string> = { ...weaponCollections, ...highendCollections };
import { itemUsd } from "@/lib/economy";
import { useT } from "@/components/i18n";

const PAGE = 24;
const rarityFilters = ["Mil-Spec", "Restricted", "Classified", "Covert", "Contraband", "Gold"] as const;

// Which events each item appears in (via event case pools).
const itemEvents = new Map<string, Set<string>>();
for (const item of cases) {
  if (!item.eventId) continue;
  for (const id of item.featuredSkinIds) {
    if (!itemEvents.has(id)) itemEvents.set(id, new Set());
    itemEvents.get(id)!.add(item.eventId);
  }
}

export const selectClass = "field";

const collectionNames = [...new Set(Object.values(skinCollections))].sort();
const priceBands = [
  { id: "all", label: "Any price", min: 0, max: Infinity },
  { id: "u1", label: "Under $1", min: 0, max: 1 },
  { id: "1-10", label: "$1 – $10", min: 1, max: 10 },
  { id: "10-100", label: "$10 – $100", min: 10, max: 100 },
  { id: "100-1000", label: "$100 – $1,000", min: 100, max: 1000 },
  { id: "1000+", label: "Over $1,000", min: 1000, max: Infinity }
] as const;
const sorts = { "price-desc": "Price: high to low", "price-asc": "Price: low to high", name: "Name A–Z" } as const;
type SortId = keyof typeof sorts;

export function CatalogueBrowser() {
  const tx = useT();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [weapon, setWeapon] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [eventId, setEventId] = useState("all");
  const [collection, setCollection] = useState("all");
  const [band, setBand] = useState<(typeof priceBands)[number]["id"]>("all");
  const [sort, setSort] = useState<SortId>("price-desc");
  const [limit, setLimit] = useState(PAGE);

  const weapons = useMemo(
    () => [...new Set(skins.filter((s) => category === "all" || weaponCategory(s.weapon) === category).map((s) => s.weapon))].sort(),
    [category]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skins.filter((s) => {
      if (q && !`${s.weapon} ${s.name}`.toLowerCase().includes(q)) return false;
      if (category !== "all" && weaponCategory(s.weapon) !== category) return false;
      if (weapon !== "all" && s.weapon !== weapon) return false;
      if (rarity === "Gold" && !s.goldTier) return false;
      if (rarity !== "all" && rarity !== "Gold" && (s.goldTier || s.rarity !== rarity)) return false;
      if (eventId !== "all" && !itemEvents.get(s.id)?.has(eventId)) return false;
      if (collection !== "all" && skinCollections[s.id] !== collection) return false;
      const b = priceBands.find((x) => x.id === band)!;
      const usd = itemUsd(s.id);
      if (usd < b.min || usd >= b.max) return false;
      return true;
    }).sort((a, b) => sort === "name" ? `${a.weapon} ${a.name}`.localeCompare(`${b.weapon} ${b.name}`) : (itemUsd(b.id) - itemUsd(a.id)) * (sort === "price-desc" ? 1 : -1));
  }, [query, category, weapon, rarity, eventId, collection, band, sort]);
  const active = query || category !== "all" || weapon !== "all" || rarity !== "all" || eventId !== "all" || collection !== "all" || band !== "all";
  const clearAll = () => reset(() => { setQuery(""); setCategory("all"); setWeapon("all"); setRarity("all"); setEventId("all"); setCollection("all"); setBand("all"); });

  const reset = (fn: () => void) => {
    fn();
    setLimit(PAGE);
  };

  return (
    <div>
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative">
          <span className="sr-only">{tx("Search items")}</span>
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input value={query} onChange={(e) => reset(() => setQuery(e.target.value))} placeholder={tx("Search weapon or finish…")} className={`${selectClass} w-full pl-9`} />
        </label>
        <select aria-label={tx("Filter by item type")} value={category} onChange={(e) => reset(() => { setCategory(e.target.value); setWeapon("all"); })} className={selectClass}>
          <option value="all">{tx("All types")}</option>
          {skinCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label={tx("Filter by weapon")} value={weapon} onChange={(e) => reset(() => setWeapon(e.target.value))} className={selectClass}>
          <option value="all">{tx("All weapons")}</option>
          {weapons.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
        <select aria-label={tx("Filter by rarity")} value={rarity} onChange={(e) => reset(() => setRarity(e.target.value))} className={selectClass}>
          <option value="all">{tx("All rarities")}</option>
          {rarityFilters.map((r) => <option key={r} value={r}>{r === "Gold" ? tx("★ Gold (knives & gloves)") : r}</option>)}
        </select>
        <select aria-label={tx("Filter by event")} value={eventId} onChange={(e) => reset(() => setEventId(e.target.value))} className={selectClass}>
          <option value="all">{tx("All events")}</option>
          {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
        </select>
        <select aria-label={tx("Filter by collection")} value={collection} onChange={(e) => reset(() => setCollection(e.target.value))} className={selectClass}>
          <option value="all">{tx("All collections")}</option>
          {collectionNames.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label={tx("Filter by reference price")} value={band} onChange={(e) => reset(() => setBand(e.target.value as typeof band))} className={selectClass}>
          {priceBands.map((b) => <option key={b.id} value={b.id}>{tx(b.label)}</option>)}
        </select>
        <select aria-label={tx("Sort items")} value={sort} onChange={(e) => setSort(e.target.value as SortId)} className={selectClass}>
          {Object.entries(sorts).map(([id, label]) => <option key={id} value={id}>{tx(label)}</option>)}
        </select>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {skinCategories.map((c) => {
          const count = skins.filter((s) => weaponCategory(s.weapon) === c).length;
          const active = category === c;
          return (
            <button key={c} type="button" aria-pressed={active} onClick={() => reset(() => { setCategory(active ? "all" : c); setWeapon("all"); })} className={`rounded-md border px-3 py-1.5 text-xs font-bold uppercase  transition ${active ? "border-[#ffa31a]/40 bg-[#ffa31a]/10 text-[#ffa31a]" : "border-white/10 text-white/45 hover:border-white/30"}`}>
              {c} <span className="text-white/30">{count}</span>
            </button>
          );
        })}
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/45">
        <p aria-live="polite">{filtered.length}{tx(" of ")}{skins.length}{tx(" items · prices are market reference values, not offers")}</p>
        {active && <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-bold uppercase text-white/60 hover:bg-white/5 hover:text-white"><RotateCcw size={12} />{tx(" Clear filters")}</button>}
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-xs text-white/40">{tx("No items match these filters. ")}<button type="button" onClick={clearAll} className="ml-1 font-bold text-[#ffa31a] underline-offset-2 hover:underline">{tx("Clear filters")}</button></div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {filtered.slice(0, limit).map((s) => (
            <Link key={s.id} href={`/skin/${s.id}`} className="soft-border block rounded-xl bg-[#1b1d28] p-2 transition hover:-translate-y-1 hover:border-[#ffa31a]/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffa31a]">
              <SkinArt skin={s} />
              <div className="px-1 pb-1 pt-3">
                <div className="truncate text-xs font-bold text-white/50">{s.weapon} · {weaponCategory(s.weapon)}</div>
                <div className="display truncate text-lg font-bold">{s.name}</div>
                {skinCollections[s.id] && <div className="truncate text-[10px] text-white/40" title={skinCollections[s.id]}>{skinCollections[s.id]}</div>}
                <div className="mt-1 flex items-baseline justify-between gap-1"><span className="text-xs font-bold uppercase" style={{ color: s.goldTier ? "#f6d477" : rarityHex(s.rarity) }}>{s.goldTier ? tx("★ Gold drop") : s.rarity}</span><Usd skinId={s.id} className="text-sm font-bold" /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
      {filtered.length > limit && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="rounded-lg border border-white/15 px-5 py-3 text-xs font-bold uppercase  text-white/70 transition hover:border-[#ffa31a]/40 hover:text-white">{tx("Show more (")}{filtered.length - limit}{tx(" left)")}</button>
        </div>
      )}
    </div>
  );
}
