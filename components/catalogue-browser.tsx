"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Usd } from "@/components/price";
import { SkinArt, rarityHex } from "@/components/skin-art";
import { cases, skins } from "@/lib/data/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { events } from "@/lib/data/events";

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

export function CatalogueBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [weapon, setWeapon] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [eventId, setEventId] = useState("all");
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
      return true;
    });
  }, [query, category, weapon, rarity, eventId]);

  const reset = (fn: () => void) => {
    fn();
    setLimit(PAGE);
  };

  return (
    <div>
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <label className="relative">
          <span className="sr-only">Search items</span>
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input value={query} onChange={(e) => reset(() => setQuery(e.target.value))} placeholder="Search weapon or finish…" className={`${selectClass} w-full pl-9`} />
        </label>
        <select aria-label="Filter by item type" value={category} onChange={(e) => reset(() => { setCategory(e.target.value); setWeapon("all"); })} className={selectClass}>
          <option value="all">All types</option>
          {skinCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Filter by weapon" value={weapon} onChange={(e) => reset(() => setWeapon(e.target.value))} className={selectClass}>
          <option value="all">All weapons</option>
          {weapons.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
        <select aria-label="Filter by rarity" value={rarity} onChange={(e) => reset(() => setRarity(e.target.value))} className={selectClass}>
          <option value="all">All rarities</option>
          {rarityFilters.map((r) => <option key={r} value={r}>{r === "Gold" ? "★ Gold (knives & gloves)" : r}</option>)}
        </select>
        <select aria-label="Filter by event" value={eventId} onChange={(e) => reset(() => setEventId(e.target.value))} className={selectClass}>
          <option value="all">All events</option>
          {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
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
      <p className="mb-3 text-xs text-white/35">{filtered.length} of {skins.length} items</p>
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-xs text-white/40">No items match these filters.</div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {filtered.slice(0, limit).map((s) => (
            <Link key={s.id} href={`/skin/${s.id}`} className="soft-border block rounded-xl bg-[#1b1d28] p-2 transition hover:-translate-y-1 hover:border-[#ffa31a]/30">
              <SkinArt skin={s} />
              <div className="px-1 pb-1 pt-3">
                <div className="truncate text-xs font-bold text-white/45">{s.weapon} · {weaponCategory(s.weapon)}</div>
                <div className="display truncate text-lg font-bold">{s.name}</div>
                <div className="mt-1 flex items-baseline justify-between gap-1"><span className="text-xs font-bold uppercase" style={{ color: s.goldTier ? "#f6d477" : rarityHex(s.rarity) }}>{s.goldTier ? "★ Gold drop" : s.rarity}</span><Usd skinId={s.id} className="text-sm font-bold" /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
      {filtered.length > limit && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="rounded-lg border border-white/15 px-5 py-3 text-xs font-bold uppercase  text-white/70 transition hover:border-[#ffa31a]/40 hover:text-white">
            Show more ({filtered.length - limit} left)
          </button>
        </div>
      )}
    </div>
  );
}
