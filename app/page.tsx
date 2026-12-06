"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpCircle, Boxes, CalendarClock, CircleDollarSign, Coins, FileSignature, Gem, Gift, Package, Search, Swords, Users, Zap, type LucideIcon } from "lucide-react";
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
import { caseReturnPercent, formatMoney, itemValue } from "@/lib/economy";
import { bonusCaseSkin, bonusCases } from "@/lib/data/bonus-cases";
import { formatCountdown } from "@/lib/progression";
import type { CaseItem, SkinCategory } from "@/types/catalog";

const caseTypes = new Map(cases.map((c) => [c.id, new Set<SkinCategory>(skins.filter((s) => c.featuredSkinIds.includes(s.id)).map((s) => weaponCategory(s.weapon)))]));
type TabId = "community" | "bonus" | "budget" | "standard" | "premium" | "events";
type Cover = { src: string; contain: boolean };
type Tab = { id: TabId; label: string; title: string; note: string; icon: LucideIcon; color: string; list: CaseItem[]; count?: number; covers?: Cover[] };
const hashTab: Record<string, TabId> = { community: "community", bonus: "bonus", "bonus-cases": "bonus", budget: "budget", standard: "standard", premium: "premium", events: "events" };
/** The three priciest cases of a list, as art for the 3D tab and banner. */
const coversOf = (t: Tab): Cover[] => t.covers ?? [...t.list].sort((x, y) => y.coinCost - x.coinCost).slice(0, 3).map((c) => ({ src: c.image, contain: c.imageFit === "contain" }));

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

function CoverArt({ cover, className, style }: { cover: Cover; className: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- local case art
  return <img src={cover.src} alt="" draggable={false} className={`${className} ${cover.contain ? "object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,.75)]" : "rounded-2xl object-cover shadow-[0_18px_30px_-8px_rgba(0,0,0,.9)] ring-1 ring-white/10"}`} style={style} />;
}

/** Section header: title, figures and the section's top three cases floating in 3D over a perspective floor. */
function SectionBanner({ tab }: { tab: Tab }) {
  const covers = coversOf(tab);
  const prices = tab.list.map((c) => c.coinCost);
  const avg = tab.list.length ? tab.list.reduce((n, c) => n + caseReturnPercent(c), 0) / tab.list.length : 0;
  const Icon = tab.icon;
  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border p-5 md:min-h-[200px] md:p-7" style={{ borderColor: `${tab.color}33`, background: `radial-gradient(70% 140% at 82% 50%, ${tab.color}30, transparent 62%), linear-gradient(120deg, #171925, #0e0f16)` }}>
      <div className="banner-floor pointer-events-none absolute inset-x-0 bottom-0 h-[70%]" style={{ ["--floor" as string]: `${tab.color}40` }} aria-hidden="true" />
      <div className="relative z-10 max-w-xl">
        <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-black uppercase tracking-[.2em]" style={{ color: tab.color, background: `${tab.color}1a` }}><Icon size={12} /> {tab.label}</span>
        <h2 id="cases-title" className="display mt-2 text-4xl font-black tracking-[.02em] md:text-5xl">{tab.title}</h2>
        <p className="mt-1 text-sm text-white/50">{tab.note}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-lg border border-white/[.07] bg-black/30 px-3 py-1.5"><span className="text-white/40">Cases </span>{tab.count ?? tab.list.length}</span>
          {prices.length > 0 && <span className="rounded-lg border border-white/[.07] bg-black/30 px-3 py-1.5 tabular-nums"><span className="text-white/40">Price </span>{formatMoney(Math.min(...prices))} – {formatMoney(Math.max(...prices))}</span>}
          {avg > 0 && <span className="rounded-lg border border-white/[.07] bg-black/30 px-3 py-1.5 tabular-nums"><span className="text-white/40">Avg. return </span><span style={{ color: tab.color }}>{avg.toFixed(1)}%</span></span>}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] items-center justify-center sm:flex" style={{ perspective: 900 }} aria-hidden="true">
        {covers.map((c, i) => {
          const pos = [1, 0, 2][i] - 1; // middle = priciest
          return (
            <div key={c.src + i} className="absolute" style={{ transform: `translateX(${pos * 130}px) translateZ(${pos === 0 ? 40 : -60}px) rotateY(${pos * -28}deg)`, zIndex: pos === 0 ? 2 : 1, transformStyle: "preserve-3d" }}>
              <CoverArt cover={c} className={`float-3d ${pos === 0 ? "h-40 w-40 md:h-44 md:w-44" : "h-28 w-28 opacity-80 md:h-32 md:w-32"}`} style={{ animationDelay: `${i * -1.3}s` }} />
            </div>
          );
        })}
      </div>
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
  const [tab, setTab] = useState<TabId>("community");
  const stageRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // #bonus-cases, #premium… open that tab (links from the game modes and other pages)
  useEffect(() => {
    const sync = () => {
      const t = hashTab[window.location.hash.slice(1)];
      if (!t) return;
      setTab(t); setQuery(""); setType("all");
      window.setTimeout(() => stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const pick = (id: TabId, scroll = false) => {
    setTab(id); setQuery(""); setType("all");
    window.history.replaceState(null, "", `#${id}`);
    if (scroll) stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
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
  const tabs: Tab[] = [
    { id: "community", label: "Community", title: "Community cases", note: "Few items, round odds — 50/50, 75/25, 1 %… the price is set from the odds", icon: Users, color: "#3fd18c", list: community },
    { id: "bonus", label: "Bonus", title: "Bonus cases", note: "68% bonus hit · rare CS2 item jackpots · every outcome shown", icon: CircleDollarSign, color: "#56d5c7", list: [], count: bonusCases.length, covers: bonusCases.slice(0, 3).map((c) => ({ src: bonusCaseSkin(c.jackpotSkinId)?.image ?? "", contain: true })) },
    ...priceTiers.map((t, i): Tab => ({ id: t.id.toLowerCase() as TabId, label: t.id, title: t.title, note: t.note, icon: [Coins, Package, Gem][i], color: ["#7bd94b", "#4e9dff", "#a670ff"][i], list: standard.filter((c) => priceTier(c.coinCost) === t.id) })),
    { id: "events", label: "Events", title: "Event cases", note: "Limited themes · 2 events are live each week with double XP", icon: CalendarClock, color: "#ff8540", list: eventCases }
  ];
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];

  return (
    <div className="space-y-10">
      <HeroShowcase />

      {/* Game modes */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" aria-label="Game modes">
        {modes.map(({ href, title, note, icon: Icon, color }) => (
          <Link key={title} href={href} onClick={href.startsWith("#") ? (e) => { e.preventDefault(); pick(hashTab[href.slice(1)], true); } : undefined} className="group relative overflow-hidden rounded-xl border border-white/[.06] bg-[#151720] p-4 transition hover:-translate-y-0.5 hover:border-white/15">
            <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-25 blur-2xl transition group-hover:opacity-50" style={{ background: color }} />
            <Icon size={26} style={{ color }} className="relative" />
            <div className="relative mt-3 text-sm font-black uppercase tracking-[.06em]">{title}</div>
            <div className="relative mt-0.5 text-xs text-white/45">{note}</div>
          </Link>
        ))}
      </section>

      {/* Case sections: one 3D tab per section */}
      <section ref={stageRef} id="cases" className="scroll-mt-20" aria-labelledby="cases-title">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.24em] text-[#ffa31a]"><Boxes size={14} /> {cases.length + bonusCases.length} cases</div>
          <label className="relative ml-auto w-full sm:w-64">
            <span className="sr-only">Search cases</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search all cases…" className="field w-full pl-9" />
          </label>
          <select aria-label="Weapon type" value={type} onChange={(e) => setType(e.target.value as SkinCategory | "all")} className="field w-full sm:w-auto">
            <option value="all">All weapon types</option>
            {skinCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div role="tablist" aria-label="Case sections" className="no-scrollbar -mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-2 pt-3 lg:grid lg:grid-cols-6 lg:overflow-visible">
          {tabs.map((t) => {
            const active = !filtering && t.id === tab;
            const Icon = t.icon;
            const cover = coversOf(t)[0];
            return (
              <button key={t.id} type="button" role="tab" aria-selected={active} aria-controls="cases-panel" onClick={() => pick(t.id)} className="tab3d-wrap group w-36 shrink-0 text-left focus-visible:outline-none lg:w-auto">
                <div data-active={active} className="tab3d relative h-[96px] overflow-hidden rounded-xl border px-3 pt-2.5 group-focus-visible:ring-2 group-focus-visible:ring-[#ffa31a]" style={{ borderColor: active ? `${t.color}aa` : "rgba(255,255,255,.06)", background: active ? `linear-gradient(160deg, ${t.color}38, #151720 72%)` : "linear-gradient(160deg, #191b26, #12131b)", boxShadow: active ? `0 18px 34px -14px ${t.color}, inset 0 1px 0 ${t.color}66` : undefined }}>
                  {cover && <CoverArt cover={cover} className={`float-3d absolute -right-3 bottom-0 h-[72px] w-[72px] transition-opacity ${active ? "opacity-100" : "opacity-55 group-hover:opacity-90"}`} />}
                  <Icon size={18} style={{ color: t.color }} className="relative" />
                  <div className="relative mt-1.5 text-sm font-black uppercase tracking-[.06em]">{t.label}</div>
                  <div className="relative text-[11px] font-semibold text-white/45">{t.count ?? t.list.length} cases</div>
                  {active && <motion.span layoutId="tab-bar" className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full" style={{ background: t.color }} />}
                </div>
              </button>
            );
          })}
        </div>

        <div id="cases-panel" role="tabpanel" className="relative" style={{ perspective: 1600 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={filtering ? "results" : tab}
              initial={reduce ? { opacity: 0 } : { opacity: 0, rotateX: -12, y: 50, scale: 0.97 }}
              animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, rotateX: 8, y: -24, scale: 0.98, transition: { duration: 0.2 } }}
              transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ transformOrigin: "50% 0%" }}
            >
              {filtering ? (
                <Section id="results" title="Results" note={type === "all" ? "" : `Cases with ${type.toLowerCase()}`} count={matches.length}>
                  {matches.length ? <div className={grid}>{matches.map(card)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-white/45">No cases match. <button type="button" className="font-semibold text-[#ffa31a]" onClick={() => { setQuery(""); setType("all"); }}>Clear filters</button></p>}
                </Section>
              ) : current.id === "bonus" ? (
                <BonusCases />
              ) : (
                <>
                  <SectionBanner tab={current} />
                  {current.id === "events" && (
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
                  )}
                  <div className={grid}>{current.list.map(card)}</div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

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
