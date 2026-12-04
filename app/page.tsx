"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, CalendarClock, Search, SlidersHorizontal, Star, Trophy, Zap } from "lucide-react";
import { CaseCard, priceTier } from "@/components/case-card";
import { useDemo } from "@/components/demo-store";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { useNow, useRotation } from "@/components/use-now";
import { cases, skins } from "@/lib/data/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { eventKindLabel, events } from "@/lib/data/events";
import { botHighlights } from "@/lib/demo-activity";
import { tierRank, tiers } from "@/lib/odds";
import { formatCountdown } from "@/lib/progression";
import type { SkinCategory } from "@/types/catalog";

const featuredIds = ["starter-drop", "neon-strike", "riptide-raid", "sniper-elite", "knife-dreams", "glove-game"];
const caseTypes = new Map(cases.map((c) => [c.id, new Set<SkinCategory>(skins.filter((s) => c.featuredSkinIds.includes(s.id)).map((s) => weaponCategory(s.weapon)))]));
const sections = [
  { id: "Budget", title: "Budget cases", note: "Up to 100 Nova Coins" },
  { id: "Standard", title: "Standard cases", note: "101 – 5,000 Nova Coins" },
  { id: "Premium", title: "Premium cases", note: "Over 5,000 Nova Coins · same odds, bigger item pools" }
];

function SectionTitle({ icon, title, note, action }: { icon?: React.ReactNode; title: string; note?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">{icon}{title}</h2>
        {note && <p className="text-sm text-white/45">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export default function Home() {
  const { state, hydrated } = useDemo();
  const rotation = useRotation();
  const now = useNow(60_000);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SkinCategory | "all">("all");
  const [tier, setTier] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const filtering = query !== "" || type !== "all" || tier !== "all" || eventFilter !== "all";

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (q && !`${c.name} ${c.description} ${events.find((e) => e.id === c.eventId)?.name ?? ""}`.toLowerCase().includes(q)) return false;
      if (type !== "all" && !caseTypes.get(c.id)?.has(type)) return false;
      if (tier !== "all" && priceTier(c.coinCost) !== tier) return false;
      if (eventFilter === "events" && !c.eventId) return false;
      if (eventFilter === "standard" && c.eventId) return false;
      if (!["all", "events", "standard"].includes(eventFilter) && c.eventId !== eventFilter) return false;
      return true;
    });
  }, [query, type, tier, eventFilter]);

  const topDrops = useMemo(() => {
    if (now === null) return [];
    const day = now - 86400000;
    return botHighlights(now).filter((e) => e.at >= day).sort((a, b) => tierRank[b.tier] - tierRank[a.tier] || b.at - a.at).slice(0, 8);
  }, [now]);

  const card = (c: (typeof cases)[number]) => <CaseCard key={c.id} item={c} live={!!c.eventId && rotation.live.includes(c.eventId)} affordable={!hydrated || state.coins >= c.coinCost} />;
  const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6";

  return (
    <div className="space-y-10">
      {/* Live event rotation */}
      <section aria-labelledby="live-events">
        <SectionTitle
          icon={<CalendarClock size={18} className="text-[#a3f65c]" />}
          title="Live events this week"
          note={rotation.endsAt ? `Event cases earn double XP. Rotates in ${formatCountdown(rotation.endsAt.getTime() - (now ?? 0))} (Monday 00:00 local time).` : "Event cases earn double XP while their event is live."}
          action={<Link href="#all-cases" onClick={() => setEventFilter("events")} className="text-sm font-semibold text-[#a3f65c] hover:underline">All event cases</Link>}
        />
        <div className="grid gap-3 md:grid-cols-2">
          {(rotation.live.length ? rotation.live : events.slice(0, 2).map((e) => e.id)).map((id) => {
            const ev = events.find((e) => e.id === id)!;
            const evCases = cases.filter((c) => c.eventId === id);
            return (
              <div key={id} className="relative overflow-hidden rounded-xl border p-4" style={{ borderColor: `${ev.accent}55`, background: `linear-gradient(120deg, ${ev.accent}26, #121713 60%)` }}>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: ev.accent }}>{eventKindLabel[ev.kind]} event <span className="flex items-center gap-1 rounded bg-[#a3f65c] px-1.5 py-0.5 text-[11px] text-[#101510]"><Zap size={11} />XP ×2</span></div>
                <div className="display mt-1 text-3xl font-black leading-none">{ev.name}</div>
                <p className="mt-1 text-sm text-white/55">{ev.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {evCases.map((c) => (
                    <Link key={c.id} href={`/case/${c.id}`} className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 py-1.5 pl-1.5 pr-3 transition hover:border-white/30">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                      <img src={c.image} alt="" className="h-10 w-12 object-contain" />
                      <span className="text-sm font-semibold">{c.name}</span>
                      <span className="text-sm font-bold text-[#c9ff9c]">◆ {c.coinCost.toLocaleString("en-US")}</span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section aria-labelledby="featured">
        <SectionTitle icon={<Star size={18} className="text-[#a3f65c]" />} title="Featured cases" note="A good mix to start with — from 5 Nova Coins." />
        <div className={grid}>{featuredIds.map((id) => cases.find((c) => c.id === id)!).map(card)}</div>
      </section>

      {/* Odds */}
      <section className="rounded-xl border border-white/10 bg-[#121713] p-4" aria-label="Drop odds">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-white/65"><strong className="text-white">Same odds in every case.</strong> Price changes the item pool, never the chance of each rarity.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {tiers.map((t) => <span key={t.tier} className="flex items-center gap-1.5 text-sm"><i className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} /><span className="text-white/70">{t.label}</span><strong className="tabular-nums">{t.chance.toFixed(2)}%</strong></span>)}
          </div>
        </div>
      </section>

      {/* Browse */}
      <section id="all-cases" className="scroll-mt-20" aria-labelledby="browse">
        <SectionTitle icon={<SlidersHorizontal size={18} className="text-[#a3f65c]" />} title="All cases" note={`${cases.length} cases · filter by weapon type, price or event`} />
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "thin" }} role="group" aria-label="Weapon type">
          {(["all", ...skinCategories] as const).map((c) => (
            <button key={c} type="button" aria-pressed={type === c} onClick={() => setType(c)} className={`shrink-0 rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${type === c ? "border-[#a3f65c]/50 bg-[#a3f65c]/10 text-[#c9ff9c]" : "border-white/10 text-white/65 hover:border-white/30"}`}>
              {c === "all" ? "All weapons" : c}
            </button>
          ))}
        </div>
        <div className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <label className="relative">
            <span className="sr-only">Search cases</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cases or events…" className="field w-full pl-9" />
          </label>
          <select aria-label="Price tier" value={tier} onChange={(e) => setTier(e.target.value)} className="field">
            <option value="all">Any price</option><option value="Budget">Budget (≤ 100)</option><option value="Standard">Standard (101 – 5,000)</option><option value="Premium">Premium (5,000+)</option>
          </select>
          <select aria-label="Event" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="field">
            <option value="all">All cases</option><option value="standard">Standard cases</option><option value="events">Event cases</option>
            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
          </select>
        </div>
        {filtering ? (
          results.length ? <div className={grid}>{results.map(card)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-white/45">No cases match these filters.</p>
        ) : (
          <div className="space-y-8">
            {sections.map((s) => (
              <div key={s.id}>
                <h3 className="mb-2 text-base font-semibold">{s.title} <span className="ml-1 text-sm font-normal text-white/40">{s.note}</span></h3>
                <div className={grid}>{cases.filter((c) => priceTier(c.coinCost) === s.id).map(card)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Top demo drops */}
      <section aria-labelledby="top-drops">
        <SectionTitle icon={<Trophy size={18} className="text-[#a3f65c]" />} title="Top drops in the last 24 h" note="Simulated demo bots — not real players." action={<Link href="/ranking" className="flex items-center gap-1 text-sm font-semibold text-[#a3f65c] hover:underline">Full ranking <ArrowRight size={14} /></Link>} />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {topDrops.map((e) => {
            const color = e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity);
            return (
              <Link key={e.key} href={`/case/${e.caseItem.id}`} className="flex items-center gap-3 rounded-lg border border-white/[.07] bg-[#131814] p-2 transition hover:border-white/20" style={{ boxShadow: `inset 3px 0 0 ${color}` }}>
                <ItemThumb skin={e.skin} className="h-14 w-16" />
                <div className="min-w-0 text-sm">
                  <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                  <div className="truncate text-xs" style={{ color }}>{e.skin.goldTier ? "★ Gold" : e.skin.rarity} · {e.caseItem.name}</div>
                  <div className="truncate text-xs text-amber-200/60">{e.player} · demo bot</div>
                </div>
              </Link>
            );
          })}
          {topDrops.length === 0 && <p className="text-sm text-white/40">Loading demo activity…</p>}
        </div>
      </section>
    </div>
  );
}
