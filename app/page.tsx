"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpCircle, CalendarClock, Gift, Search, Swords, Trophy, Zap } from "lucide-react";
import { CaseCard, priceTier, priceTiers } from "@/components/case-card";
import { useDemo } from "@/components/demo-store";
import { Usd } from "@/components/price";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { useNow, useRotation } from "@/components/use-now";
import { cases, skins } from "@/lib/data/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { eventKindLabel, events } from "@/lib/data/events";
import { botHighlights } from "@/lib/demo-activity";
import { coinsToUsd, formatCoins, formatUsd, itemValue } from "@/lib/economy";
import { tiers } from "@/lib/odds";
import { formatCountdown } from "@/lib/progression";
import type { CaseItem, SkinCategory } from "@/types/catalog";

const caseTypes = new Map(cases.map((c) => [c.id, new Set<SkinCategory>(skins.filter((s) => c.featuredSkinIds.includes(s.id)).map((s) => weaponCategory(s.weapon)))]));
const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6";

function Section({ id, title, note, count, children }: { id: string; title: string; note: string; count: number; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28" aria-labelledby={`${id}-title`}>
      <div className="mb-3 flex items-baseline gap-3 border-b border-white/[.06] pb-2">
        <h2 id={`${id}-title`} className="text-xl font-bold">{title}</h2>
        <span className="text-sm text-white/40">{note}</span>
        <span className="ml-auto text-sm text-white/35">{count} cases</span>
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const { state, hydrated, value } = useDemo();
  const rotation = useRotation();
  const now = useNow(60_000);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SkinCategory | "all">("all");
  const filtering = query.trim() !== "" || type !== "all";

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (q && !`${c.name} ${c.description} ${events.find((e) => e.id === c.eventId)?.name ?? ""}`.toLowerCase().includes(q)) return false;
      if (type !== "all" && !caseTypes.get(c.id)?.has(type)) return false;
      return true;
    });
  }, [query, type]);

  const topDrops = useMemo(() => {
    if (now === null) return [];
    return botHighlights(now).filter((e) => e.at >= now - 86400000).sort((a, b) => itemValue(b.skin.id) - itemValue(a.skin.id)).slice(0, 8);
  }, [now]);

  const card = (c: CaseItem) => <CaseCard key={c.id} item={c} live={!!c.eventId && rotation.live.includes(c.eventId)} affordable={!hydrated || state.coins >= c.coinCost} />;
  const standard = cases.filter((c) => !c.eventId);
  const eventCases = cases.filter((c) => c.eventId);
  const liveEvents = rotation.live.length ? rotation.live : events.slice(0, 2).map((e) => e.id);
  const jump = [...priceTiers.map((t) => ({ id: t.id.toLowerCase(), label: t.title })), { id: "events", label: "Events" }];

  return (
    <div className="space-y-10">
      {/* Summary */}
      <section className="grid gap-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-white/[.07] bg-[linear-gradient(120deg,rgba(163,246,92,.10),transparent_60%)] p-5">
          <h1 className="display text-4xl font-black leading-none md:text-5xl">Open. Keep. Sell. Upgrade.</h1>
          <p className="mt-2 max-w-xl text-sm text-white/55">Free CS2 case simulator. Every item shows an approximate market reference in $; sell drops for demo Nova Coins to open more cases, or keep them to grow your collection.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/battles" className="flex items-center gap-1.5 rounded-lg bg-white/[.06] px-3 py-2 text-sm font-semibold hover:bg-white/10"><Swords size={15} className="text-[#a3f65c]" /> Battles</Link>
            <Link href="/upgrade" className="flex items-center gap-1.5 rounded-lg bg-white/[.06] px-3 py-2 text-sm font-semibold hover:bg-white/10"><ArrowUpCircle size={15} className="text-[#a3f65c]" /> Upgrader</Link>
            <Link href="/rewards" className="flex items-center gap-1.5 rounded-lg bg-white/[.06] px-3 py-2 text-sm font-semibold hover:bg-white/10"><Gift size={15} className="text-[#a3f65c]" /> Free rewards</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/profile" className="rounded-2xl border border-white/[.07] bg-[#111512] p-4 hover:border-white/20">
            <div className="text-xs text-white/45">Demo balance</div>
            <div className="mt-1 text-2xl font-black tabular-nums">{hydrated ? formatCoins(state.coins) : "—"}</div>
            <div className="text-xs text-white/35">Nova Coins · no real value</div>
          </Link>
          <Link href="/collection" className="rounded-2xl border border-white/[.07] bg-[#111512] p-4 hover:border-white/20">
            <div className="text-xs text-white/45">Collection value</div>
            <div className="mt-1 text-2xl font-black tabular-nums">{hydrated ? formatUsd(coinsToUsd(value)) : "—"}</div>
            <div className="text-xs text-white/35">{hydrated ? `${state.inventory.length} items · ${formatCoins(value)}` : "approx. reference"}</div>
          </Link>
          <div className="col-span-2 rounded-2xl border border-white/[.07] bg-[#111512] px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-xs font-semibold text-white/55">Same odds in every case</span>
              {tiers.map((t) => <span key={t.tier} className="flex items-center gap-1 text-xs"><i className="h-2 w-2 rounded-full" style={{ background: t.color }} /><span className="text-white/55">{t.label}</span><strong className="tabular-nums">{t.chance.toFixed(2)}%</strong></span>)}
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="sticky top-14 z-30 -mx-4 border-b border-white/[.06] bg-[#0b0e0c]/95 px-4 py-2.5 backdrop-blur lg:-mx-6 lg:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex gap-1" aria-label="Case sections">
            {jump.map((j) => <a key={j.id} href={`#${j.id}`} onClick={() => { setQuery(""); setType("all"); }} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-white/60 hover:bg-white/[.05] hover:text-white">{j.label}</a>)}
          </nav>
          <label className="relative ml-auto w-full sm:w-64">
            <span className="sr-only">Search cases</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cases…" className="field w-full pl-9" />
          </label>
          <select aria-label="Weapon type" value={type} onChange={(e) => setType(e.target.value as SkinCategory | "all")} className="field w-full sm:w-auto">
            <option value="all">All weapon types</option>
            {skinCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {filtering ? (
        <Section id="results" title="Results" note={type === "all" ? "" : `Cases with ${type.toLowerCase()}`} count={matches.length}>
          {matches.length ? <div className={grid}>{matches.map(card)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-white/45">No cases match. <button type="button" className="font-semibold text-[#a3f65c]" onClick={() => { setQuery(""); setType("all"); }}>Clear filters</button></p>}
        </Section>
      ) : (
        <>
          {priceTiers.map((t) => {
            const list = standard.filter((c) => priceTier(c.coinCost) === t.id);
            return <Section key={t.id} id={t.id.toLowerCase()} title={t.title} note={t.note} count={list.length}><div className={grid}>{list.map(card)}</div></Section>;
          })}

          <Section id="events" title="Events" note="Limited themes · 2 events are live each week with double XP" count={eventCases.length}>
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
              {liveEvents.map((id) => {
                const ev = events.find((e) => e.id === id)!;
                return (
                  <div key={id} className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: `${ev.accent}44`, background: `linear-gradient(110deg, ${ev.accent}1f, transparent 70%)` }}>
                    <CalendarClock size={18} style={{ color: ev.accent }} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate font-bold">{ev.name} <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-[#a3f65c] px-1.5 text-[11px] font-bold text-[#101510]"><Zap size={10} />XP ×2</span></div>
                      <div className="truncate text-xs text-white/50">{eventKindLabel[ev.kind]} event · {ev.tagline}</div>
                    </div>
                    {rotation.endsAt && now !== null && <span className="ml-auto shrink-0 text-xs text-white/40">ends in {formatCountdown(rotation.endsAt.getTime() - now)}</span>}
                  </div>
                );
              })}
            </div>
            <div className={grid}>{eventCases.map(card)}</div>
          </Section>
        </>
      )}

      {/* Top demo drops */}
      <section aria-labelledby="top-drops">
        <div className="mb-3 flex items-baseline gap-3 border-b border-white/[.06] pb-2">
          <h2 id="top-drops" className="flex items-center gap-2 text-xl font-bold"><Trophy size={18} className="text-[#a3f65c]" />Top drops · 24 h</h2>
          <span className="text-sm text-amber-200/60">simulated demo bots, not real players</span>
          <Link href="/ranking" className="ml-auto flex items-center gap-1 text-sm font-semibold text-[#a3f65c] hover:underline">Ranking <ArrowRight size={14} /></Link>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {topDrops.map((e) => {
            const color = e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity);
            return (
              <Link key={e.key} href={`/case/${e.caseItem.id}`} className="flex items-center gap-3 rounded-xl border border-white/[.06] bg-[#111512] p-2 transition hover:border-white/20" style={{ boxShadow: `inset 3px 0 0 ${color}` }}>
                <ItemThumb skin={e.skin} className="h-12 w-14" />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                  <div className="truncate text-xs text-white/45">{e.caseItem.name} · <span className="text-amber-200/60">{e.player} (demo bot)</span></div>
                </div>
                <Usd skinId={e.skin.id} className="shrink-0 text-sm font-bold" />
              </Link>
            );
          })}
          {topDrops.length === 0 && <p className="text-sm text-white/40">Loading demo activity…</p>}
        </div>
      </section>
    </div>
  );
}
