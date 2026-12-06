"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpCircle, CalendarClock, CircleDollarSign, FileSignature, Gift, Search, Swords, Zap } from "lucide-react";
import { CaseCard, priceTier, priceTiers } from "@/components/case-card";
import { HeroShowcase } from "@/components/hero-showcase";
import { BonusCases } from "@/components/bonus-cases";
import { useDemo } from "@/components/demo-store";
import { BotBadge, Usd } from "@/components/price";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { useNow, useRotation } from "@/components/use-now";
import { cases, skins } from "@/lib/data/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { eventKindLabel, events } from "@/lib/data/events";
import { botHighlights } from "@/lib/demo-activity";
import { itemValue } from "@/lib/economy";
import { formatCountdown } from "@/lib/progression";
import type { CaseItem, SkinCategory } from "@/types/catalog";

const caseTypes = new Map(cases.map((c) => [c.id, new Set<SkinCategory>(skins.filter((s) => c.featuredSkinIds.includes(s.id)).map((s) => weaponCategory(s.weapon)))]));
const grid = "grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

function Section({ id, title, note, count, children }: { id: string; title: string; note: string; count: number; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28" aria-labelledby={`${id}-title`}>
      <SectionTitle id={`${id}-title`} title={title} note={`${note}${note ? " · " : ""}${count} cases`} />
      {children}
    </section>
  );
}

function SectionTitle({ id, title, note }: { id: string; title: string; note?: React.ReactNode }) {
  return (
    <div className="mb-5 text-center">
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-white/20" />
        <h2 id={id} className="display flex items-center gap-2 text-3xl font-black tracking-[.02em] md:text-4xl"><span className="h-2 w-2 rotate-45 bg-[#ffa31a]" />{title}<span className="h-2 w-2 rotate-45 bg-[#ffa31a]" /></h2>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/10 to-white/20" />
      </div>
      {note && <p className="mt-1 text-xs font-semibold uppercase tracking-[.12em] text-white/35">{note}</p>}
    </div>
  );
}

const modes = [
  { href: "/battles", title: "Case battles", note: "Up to 4 players · highest value takes all", icon: Swords, color: "#ff4d6d" },
  { href: "/upgrade", title: "Upgrader", note: "Aim higher · Boost and Defuse kit zones", icon: ArrowUpCircle, color: "#4e9dff" },
  { href: "/upgrade#contracts", title: "Contracts", note: "10 skins in, 1 higher rarity out", icon: FileSignature, color: "#a670ff" },
  { href: "/rewards", title: "Free rewards", note: "Daily bonus, missions and levels", icon: Gift, color: "#ffa31a" },
  { href: "#bonus-cases", title: "Bonus cases", note: "68% bonus hit · rare CS2 item jackpots", icon: CircleDollarSign, color: "#56d5c7" }
];

export default function Home() {
  const { state, hydrated } = useDemo();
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
  const standard = cases.filter((c) => !c.eventId && !c.community);
  const community = cases.filter((c) => c.community);
  const eventCases = cases.filter((c) => c.eventId);
  const liveEvents = rotation.live.length ? rotation.live : events.slice(0, 2).map((e) => e.id);
  const jump = [{ id: "community", label: "Community" }, { id: "bonus-cases", label: "Bonus cases" }, ...priceTiers.map((t) => ({ id: t.id.toLowerCase(), label: t.title })), { id: "events", label: "Events" }];

  return (
    <div className="space-y-10">
      <HeroShowcase />

      {/* Game modes */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" aria-label="Game modes">
        {modes.map(({ href, title, note, icon: Icon, color }) => (
          <Link key={title} href={href} className="group relative overflow-hidden rounded-xl border border-white/[.06] bg-[#151720] p-4 transition hover:-translate-y-0.5 hover:border-white/15">
            <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-25 blur-2xl transition group-hover:opacity-50" style={{ background: color }} />
            <Icon size={26} style={{ color }} className="relative" />
            <div className="relative mt-3 text-sm font-black uppercase tracking-[.06em]">{title}</div>
            <div className="relative mt-0.5 text-xs text-white/45">{note}</div>
          </Link>
        ))}
      </section>

      {/* Toolbar */}
      <div className="rounded-xl border border-white/[.06] bg-[#12131b] p-2">
        <div className="flex flex-wrap items-center gap-2">
          <nav className="no-scrollbar flex w-full gap-1 overflow-x-auto sm:w-auto" aria-label="Case sections">
            {jump.map((j) => <a key={j.id} href={`#${j.id}`} onClick={() => { setQuery(""); setType("all"); }} className="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-[.08em] text-white/55 hover:bg-white/[.05] hover:text-white">{j.label}</a>)}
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
          {matches.length ? <div className={grid}>{matches.map(card)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-white/45">No cases match. <button type="button" className="font-semibold text-[#ffa31a]" onClick={() => { setQuery(""); setType("all"); }}>Clear filters</button></p>}
        </Section>
      ) : (
        <>
          <Section id="community" title="Community cases" note="Few items, round odds — 50/50, 75/25, 1 %… price set from the odds" count={community.length}><div className={grid}>{community.map(card)}</div></Section>

          <BonusCases />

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
                      <div className="truncate font-bold">{ev.name} <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-[#ffa31a] px-1.5 text-[11px] font-bold text-[#1a1206]"><Zap size={10} />XP ×2</span></div>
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
        <SectionTitle id="top-drops" title="Top drops · 24 h" note={<>From simulated players <BotBadge /> · <Link href="/ranking" className="text-[#ffa31a] hover:underline">Ranking <ArrowRight size={11} className="inline" /></Link></>} />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {topDrops.map((e) => {
            const color = e.skin.goldTier ? "#ffd23f" : rarityHex(e.skin.rarity);
            return (
              <Link key={e.key} href={`/case/${e.caseItem.id}`} className="flex items-center gap-3 rounded-xl border border-white/[.06] bg-[#151720] p-2 transition hover:border-white/20" style={{ boxShadow: `inset 3px 0 0 ${color}` }}>
                <ItemThumb skin={e.skin} className="h-12 w-14" />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                  <div className="truncate text-xs text-white/45">{e.caseItem.name} · <span className="text-white/55">{e.player}</span> <BotBadge /></div>
                </div>
                <Usd skinId={e.skin.id} className="shrink-0 text-sm font-bold" />
              </Link>
            );
          })}
          {topDrops.length === 0 && <p className="text-sm text-white/40">Loading activity…</p>}
        </div>
      </section>
    </div>
  );
}
