"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpCircle, BadgeCheck, CalendarClock, Cloud, Crosshair, Eye, ShieldCheck, CircleDollarSign, Coins, Crown, FileSignature, Gem, Gift, Hand, Landmark, Package, Scale, Search, Sparkles, Swords, Sword, Users, Zap, type LucideIcon } from "lucide-react";
import { CaseCard, priceTier, priceTiers } from "@/components/case-card";
import { HeroShowcase } from "@/components/hero-showcase";
import { BonusCases } from "@/components/bonus-cases";
import { useDemo } from "@/components/demo-store";
import { BotBadge, Usd } from "@/components/price";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { useNow, useRotation } from "@/components/use-now";
import { cases, skins } from "@/lib/data/catalog";
import { classicCases } from "@/lib/data/classic-cases";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { eventKindLabel, events } from "@/lib/data/events";
import { botHighlights } from "@/lib/demo-activity";
import { caseReturnPercent, formatMoney, itemValue } from "@/lib/economy";
import { cachedPools } from "@/lib/odds";
import { bonusCaseSkin, bonusCases } from "@/lib/data/bonus-cases";
import { formatCountdown } from "@/lib/progression";
import type { CaseItem, SkinCategory } from "@/types/catalog";
import { useT } from "@/components/i18n";
import { useAccount } from "@/components/account";

const caseTypes = new Map(cases.map((c) => [c.id, new Set<SkinCategory>(skins.filter((s) => c.featuredSkinIds.includes(s.id)).map((s) => weaponCategory(s.weapon)))]));
type TabId = "knife" | "glove" | "high-roller" | "community" | "classic" | "bonus" | "budget" | "standard" | "premium" | "events";
type Cover = { src: string; contain: boolean };
type Tab = { id: TabId; label: string; title: string; note: string; icon: LucideIcon; color: string; list: CaseItem[]; count?: number; covers?: Cover[] };
const hashTab: Record<string, TabId> = { knife: "knife", glove: "glove", "high-roller": "high-roller", classic: "classic", community: "community", bonus: "bonus", "bonus-cases": "bonus", budget: "budget", standard: "standard", premium: "premium", events: "events" };
/** The three priciest cases of a list, as art for the 3D tab and banner. */
const coversOf = (t: Tab): Cover[] => t.covers ?? [...t.list].sort((x, y) => y.coinCost - x.coinCost).slice(0, 3).map((c) => ({ src: c.image, contain: c.imageFit === "contain" }));

/** Price filter ranges in demo cents. */
const priceRanges = [
  { id: "all", label: "Any price", min: 0, max: Infinity },
  { id: "u5", label: "Under $5", min: 0, max: 500 },
  { id: "5-25", label: "$5 – $25", min: 500, max: 2500 },
  { id: "25-100", label: "$25 – $100", min: 2500, max: 10000 },
  { id: "100+", label: "$100+", min: 10000, max: Infinity }
] as const;
/** Rarity filter: cases whose own items include that rarity (gold = a knife or gloves inside). */
const rarityFilters = [
  { id: "all", label: "Any rarity" },
  { id: "Gold", label: "★ Has knives / gloves" },
  { id: "Covert", label: "Has Covert items" },
  { id: "Classified", label: "Has Classified items" }
] as const;
const classicIds = new Set(classicCases.map((c) => c.id));
const ownTiers = new Map(cases.map((c) => [c.id, new Set(cachedPools(c).filter((p) => !p.fromCatalogue).map((p) => p.tier as string))]));

const grid = "grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

function Section({ id, title, note, count, children }: { id: string; title: string; note: string; count: number; children: React.ReactNode }) {
  const tx = useT();
  return (
    <section id={id} className="scroll-mt-28" aria-labelledby={`${id}-title`}>
      <SectionTitle id={`${id}-title`} title={tx(title)} note={tx("{0}{1}{2} cases", [note, note ? " · " : "", count])} />
      {children}
    </section>
  );
}

function SectionTitle({ id, title, note }: { id: string; title: string; note?: React.ReactNode }) {
  const tx = useT();
  return (
    <div className="mb-5 text-center">
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-white/20" />
        <h2 id={id} className="display flex items-center gap-2 text-3xl font-black tracking-[.02em] md:text-4xl"><span className="h-2 w-2 rotate-45 bg-[#ffa31a]" />{tx(title)}<span className="h-2 w-2 rotate-45 bg-[#ffa31a]" /></h2>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/10 to-white/20" />
      </div>
      {note && <p className="mt-1 text-xs font-semibold uppercase tracking-[.12em] text-white/35">{tx(note)}</p>}
    </div>
  );
}

function CoverArt({ cover, className, style }: { cover: Cover; className: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- local case art
  return <img src={cover.src} alt="" draggable={false} className={`${className} ${cover.contain ? "object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,.75)]" : "rounded-2xl object-cover shadow-[0_18px_30px_-8px_rgba(0,0,0,.9)] ring-1 ring-white/10"}`} style={style} />;
}

/** Ornament drawn beside a section title: feathered wing lines ending in a diamond, in the section colour. */
function Ornament({ color, flip = false }: { color: string; flip?: boolean }) {
  const id = `orn-${color.slice(1)}-${flip ? "r" : "l"}`;
  return (
    <svg viewBox="0 0 170 56" className="orn-draw h-10 w-24 shrink-0 sm:h-12 sm:w-36 md:w-44" style={{ transform: flip ? "scaleX(-1)" : undefined }} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor={color} stopOpacity="0" /><stop offset=".6" stopColor={color} stopOpacity=".7" /><stop offset="1" stopColor={color} /></linearGradient>
      </defs>
      <path d="M2 28 H128" stroke={`url(#${id})`} strokeWidth="1.5" fill="none" />
      <g fill="none" stroke={`url(#${id})`} strokeWidth="1.6" strokeLinecap="round">
        <path d="M156 28 C 136 8, 106 4, 72 10" />
        <path d="M156 28 C 134 14, 110 13, 88 17" />
        <path d="M156 28 C 136 20, 122 20, 106 22" />
        <path d="M156 28 C 136 48, 106 52, 72 46" />
        <path d="M156 28 C 134 42, 110 43, 88 39" />
        <path d="M156 28 C 136 36, 122 36, 106 34" />
      </g>
      <polygon points="156,18 166,28 156,38 146,28" fill={color} />
      <polygon points="156,23 161,28 156,33 151,28" fill="#0d0e14" />
      <circle cx="56" cy="28" r="2.4" fill={color} />
      <circle cx="40" cy="28" r="1.6" fill={color} opacity=".7" />
      <circle cx="28" cy="28" r="1.1" fill={color} opacity=".5" />
    </svg>
  );
}

/** Section title with ornaments on both sides, the section icon and its top cases floating in 3D. */
function SectionHeader({ tab }: { tab: Tab }) {
  const tx = useT();
  const covers = coversOf(tab);
  const prices = tab.list.map((c) => c.coinCost);
  const avg = tab.list.length ? tab.list.reduce((n, c) => n + caseReturnPercent(c), 0) / tab.list.length : 0;
  const Icon = tab.icon;
  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl px-2 py-5 md:py-7" style={{ background: `radial-gradient(45% 60% at 50% 50%, ${tab.color}1f, transparent 100%)` }}>
      <div className="banner-floor pointer-events-none absolute inset-x-0 bottom-0 h-[60%] opacity-50" style={{ ["--floor" as string]: `${tab.color}30` }} aria-hidden="true" />
      {/* floating cases on the far sides */}
      {covers[1] && <div className="pointer-events-none absolute left-2 top-1/2 hidden -translate-y-1/2 lg:block" style={{ perspective: 700 }} aria-hidden="true"><CoverArt cover={covers[1]} className="float-3d h-24 w-24 opacity-80" /></div>}
      {(covers[2] ?? covers[0]) && <div className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 lg:block" style={{ perspective: 700 }} aria-hidden="true"><CoverArt cover={covers[2] ?? covers[0]} className="float-3d h-24 w-24 opacity-80" style={{ animationDelay: "-2.5s" }} /></div>}
      <div className="relative flex items-center justify-center gap-2 md:gap-4">
        <Ornament color={tab.color} />
        <div className="min-w-0 text-center">
          <span className="sec-badge mx-auto mb-2 grid h-11 w-11 rotate-45 place-items-center rounded-lg border" style={{ borderColor: `${tab.color}88`, background: `${tab.color}1a`, boxShadow: `0 0 26px ${tab.color}55` }}>
            <Icon size={20} className="-rotate-45" style={{ color: tab.color }} />
          </span>
          <h2 id={`${tab.id}-title`} className="display text-3xl font-black uppercase leading-none tracking-[.03em] md:text-5xl" style={{ textShadow: `0 0 30px ${tab.color}55` }}>{tx(tab.title)}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-white/45 md:text-sm">{tx(tab.note)}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-[.1em] text-white/40">
            <span>{tab.count ?? tab.list.length}{tx(" cases")}</span>
            {prices.length > 0 && <span className="tabular-nums">{formatMoney(Math.min(...prices))} – {formatMoney(Math.max(...prices))}</span>}
            {avg > 0 && <span className="tabular-nums" style={{ color: tab.color }}>{avg.toFixed(1)}{tx("% avg. return")}</span>}
          </div>
        </div>
        <Ornament color={tab.color} flip />
      </div>
    </div>
  );
}

const modes = [
  { href: "/battles", title: "Case battles", note: "Up to 4 players · highest value takes all", icon: Swords, color: "#ff4d6d" },
  { href: "/upgrade", title: "Upgrader", note: "Aim higher · Boost and Defuse kit zones", icon: ArrowUpCircle, color: "#4e9dff" },
  { href: "/upgrade#contracts", title: "Contracts", note: "10 skins in, 1 higher rarity out", icon: FileSignature, color: "#a670ff" },
  { href: "/rewards", title: "Free rewards", note: "Daily bonus, missions and levels", icon: Gift, color: "#ffa31a" },
  { href: "#bonus-cases", title: "Bonus cases", note: "68% bonus hit · rare CS2 item jackpots", icon: CircleDollarSign, color: "#56d5c7" },
  { href: "/arcade", title: "Arcade", note: "Tactical shooter vs bots · win wheel spins", icon: Crosshair, color: "#f6d477" },
  { href: "/pass", title: "Battle pass", note: "Free season pass · 30 tiers of rewards", icon: Crown, color: "#c9a7ff" }
];

/** Why SKINOVA can be trusted, in four facts, plus the account invitation for guests. */
function TrustStrip() {
  const tx = useT();
  const { enabled, ready, user } = useAccount();
  const facts: [LucideIcon, string, string][] = [
    [Eye, tx("{0} cases", [cases.length]), tx("Exact odds shown before every opening")],
    [Scale, "95–97 %", tx("Average return per case, always below 100 %")],
    [ShieldCheck, tx("100 % free"), tx("Demo dollars only: no deposits or withdrawals")],
    [BadgeCheck, tx("{0} items", [skins.length]), tx("CS2 catalogue, bots always labelled")]
  ];
  return (
    <section aria-label={tx("Why SKINOVA")} className="space-y-3">
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/[.07] bg-[#12141b] lg:grid-cols-4">
        {facts.map(([Icon, big, small], i) => (
          <div key={small} className={`flex items-center gap-3 p-4 ${i % 2 ? "border-l border-white/[.06]" : ""} ${i > 1 ? "border-t border-white/[.06] lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ffa31a]/10 text-[#ffa31a]"><Icon size={19} /></span>
            <div className="min-w-0"><div className="font-black tabular-nums">{big}</div><div className="text-xs text-white/45">{small}</div></div>
          </div>
        ))}
      </div>
      {enabled && ready && !user && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#ffa31a]/25 bg-gradient-to-r from-[#ffa31a]/[.12] via-[#ffa31a]/[.04] to-transparent p-4 md:px-6">
          <Cloud size={26} className="text-[#ffa31a]" />
          <div className="min-w-0 flex-1">
            <div className="font-black">{tx("Keep your progress safe")}</div>
            <div className="text-sm text-white/55">{tx("Create a free account with your email: play from any device and join the real player ranking.")}</div>
          </div>
          <Link href="/account" className="rounded-lg bg-[#ffa31a] px-5 py-2.5 text-sm font-black text-[#1a1206] transition hover:bg-[#ffb84d]">{tx("Create free account")}</Link>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const tx = useT();
  const { state, hydrated } = useDemo();
  const rotation = useRotation();
  const now = useNow(60_000);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SkinCategory | "all">("all");
  const [price, setPrice] = useState<(typeof priceRanges)[number]["id"]>("all");
  const [rarity, setRarity] = useState<(typeof rarityFilters)[number]["id"]>("all");
  const [shelfF, setShelfF] = useState<string>("all");
  const [sort, setSort] = useState<"featured" | "price-asc" | "price-desc" | "return">("featured");
  const clearFilters = () => { setQuery(""); setType("all"); setPrice("all"); setRarity("all"); setShelfF("all"); setSort("featured"); };
  const stageRef = useRef<HTMLDivElement>(null);
  // #bonus-cases, #premium… open that tab (links from the game modes and other pages)
  useEffect(() => {
    const sync = () => {
      const t = hashTab[window.location.hash.slice(1)];
      if (!t) return;
      clearFilters();
      window.setTimeout(() => document.getElementById(t)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const jump = (id: TabId) => {
    clearFilters();
    window.history.replaceState(null, "", `#${id}`);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  };
  const filtering = query.trim() !== "" || type !== "all" || price !== "all" || rarity !== "all" || shelfF !== "all" || sort !== "featured";

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (q && !`${c.name} ${c.description} ${events.find((e) => e.id === c.eventId)?.name ?? ""}`.toLowerCase().includes(q)) return false;
      if (type !== "all" && !caseTypes.get(c.id)?.has(type)) return false;
      const r = priceRanges.find((x) => x.id === price)!;
      if (c.coinCost < r.min || c.coinCost >= r.max) return false;
      if (rarity !== "all" && !ownTiers.get(c.id)?.has(rarity)) return false;
      if (shelfF !== "all" && shelfOf(c) !== shelfF) return false;
      return true;
    }).sort((a, b) => sort === "price-asc" ? a.coinCost - b.coinCost : sort === "price-desc" ? b.coinCost - a.coinCost : sort === "return" ? caseReturnPercent(b) - caseReturnPercent(a) : 0);
  }, [query, type, price, rarity, shelfF, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const topDrops = useMemo(() => {
    if (now === null) return [];
    return botHighlights(now).filter((e) => e.at >= now - 86400000).sort((a, b) => itemValue(b.skin.id) - itemValue(a.skin.id)).slice(0, 8);
  }, [now]);

  const card = (c: CaseItem) => <CaseCard key={c.id} item={c} live={!!c.eventId && rotation.live.includes(c.eventId)} affordable={!hydrated || state.coins >= c.coinCost} />;
  const standard = cases.filter((c) => !c.eventId && !c.community && !classicIds.has(c.id));
  const shelf = (g: CaseItem["group"]) => cases.filter((c) => c.community && c.group === g);
  const community = shelf("community");
  const eventCases = cases.filter((c) => c.eventId);
  const liveEvents = rotation.live.length ? rotation.live : events.slice(0, 2).map((e) => e.id);
  /** Which home shelf a case sits on (used by the collection filter). */
  function shelfOf(c: CaseItem): string {
    if (c.eventId) return "events";
    if (classicIds.has(c.id)) return "classic";
    if (c.community) return c.group === "knife" ? "knife" : c.group === "glove" ? "glove" : c.group === "premium" ? "high-roller" : "community";
    return "standard";
  }
  // Picked for your balance: affordable cases near 2–15 % of it, best return first, one per shelf.
  const recommended = (() => {
    if (!hydrated) return [];
    const budget = state.coins;
    const pool = cases.filter((c) => c.coinCost <= budget * 0.15 && c.coinCost >= Math.min(budget * 0.02, 500)).sort((a, b) => caseReturnPercent(b) - caseReturnPercent(a) || b.coinCost - a.coinCost);
    const seen = new Set<string>();
    const out: CaseItem[] = [];
    for (const c of pool) { const sh = shelfOf(c); if (seen.has(sh)) continue; seen.add(sh); out.push(c); if (out.length >= 6) break; }
    return out;
  })();
  const tabs: Tab[] = [
    { id: "knife", label: "Knives", title: "Knife cases", note: "One knife type or one finish per case — Karambit, M9, Butterfly, Doppler, Fade, Tiger Tooth…", icon: Sword, color: "#ff4d6d", list: shelf("knife") },
    { id: "glove", label: "Gloves", title: "Glove cases", note: "Sport, Driver, Moto, Specialist and Hand Wraps — from cheap pairs to the glove vault", icon: Hand, color: "#a670ff", list: shelf("glove") },
    { id: "high-roller", label: "High roller", title: "High roller", note: "Premium cases: only knives and gloves worth hundreds or thousands, Covert fillers", icon: Crown, color: "#ffd23f", list: shelf("premium") },
    { id: "classic", label: "CS2 cases", title: "Classic CS2 cases", note: "Real CS2 weapon case contents with their rarity tiers", icon: Landmark, color: "#56d5c7", list: cases.filter((c) => classicIds.has(c.id)) },
    { id: "community", label: "Community", title: "Community cases", note: "Few items, round odds — 50/50, 75/25, 1 %… the price is set from the odds", icon: Users, color: "#3fd18c", list: community },
    { id: "bonus", label: "Bonus", title: "Bonus cases", note: "68% bonus hit · rare CS2 item jackpots · every outcome shown", icon: CircleDollarSign, color: "#56d5c7", list: [], count: bonusCases.length, covers: bonusCases.slice(0, 3).map((c) => ({ src: bonusCaseSkin(c.jackpotSkinId)?.image ?? "", contain: true })) },
    ...priceTiers.map((t, i): Tab => ({ id: t.id.toLowerCase() as TabId, label: t.id, title: t.title, note: t.note, icon: [Coins, Package, Gem][i], color: ["#7bd94b", "#4e9dff", "#a670ff"][i], list: standard.filter((c) => priceTier(c.coinCost) === t.id) })),
    { id: "events", label: "Events", title: "Event cases", note: "Limited themes · 2 events are live each week with double XP", icon: CalendarClock, color: "#ff8540", list: eventCases }
  ];

  return (
    <div className="space-y-10">
      <HeroShowcase />
      <TrustStrip />

      {/* Game modes */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7" aria-label={tx("Game modes")}>
        {modes.map(({ href, title, note, icon: Icon, color }) => (
          <Link key={title} href={href} onClick={href.startsWith("#") ? (e) => { e.preventDefault(); jump(hashTab[href.slice(1)]); } : undefined} className="group relative overflow-hidden rounded-xl border border-white/[.06] bg-[#151720] p-4 transition hover:-translate-y-0.5 hover:border-white/15">
            <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-25 blur-2xl transition group-hover:opacity-50" style={{ background: color }} />
            <Icon size={26} style={{ color }} className="relative" />
            <div className="relative mt-3 text-sm font-black uppercase tracking-[.06em]">{tx(title)}</div>
            <div className="relative mt-0.5 text-xs text-white/45">{tx(note)}</div>
          </Link>
        ))}
      </section>

      {/* Case sections, one after another, each under a decorated title */}
      <section ref={stageRef} id="cases" className="scroll-mt-20 space-y-14" aria-label={tx("Cases")}>
        <div className="relative z-30 -mx-1 rounded-xl lg:sticky lg:top-16 border border-white/[.06] bg-[#0d0e14]/90 p-2 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-2">
            <nav className="no-scrollbar flex w-full gap-1 overflow-x-auto sm:w-auto" aria-label={tx("Jump to a section")}>
              {tabs.map((t) => {
                const Icon = t.icon;
                return (
                  <a key={t.id} href={`#${t.id}`} onClick={(e) => { e.preventDefault(); jump(t.id); }} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-bold uppercase tracking-[.06em] text-white/55 transition hover:bg-white/[.05] hover:text-white">
                    <Icon size={13} style={{ color: t.color }} />{tx(t.label)}
                  </a>
                );
              })}
            </nav>
            <label className="relative ml-auto w-full sm:w-56">
              <span className="sr-only">{tx("Search cases")}</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx("Search all cases…")} className="field w-full py-1.5 pl-9" />
            </label>
            <Link href="/compare" className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-bold uppercase tracking-[.06em] text-white/60 hover:border-white/30 hover:text-white"><Scale size={13} />{tx(" Compare")}</Link>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label={tx("Filter cases")}>
            <select aria-label={tx("Weapon type")} value={type} onChange={(e) => setType(e.target.value as SkinCategory | "all")} className="field py-1.5 text-sm sm:w-auto">
              <option value="all">{tx("All weapon types")}</option>
              {skinCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select aria-label={tx("Price")} value={price} onChange={(e) => setPrice(e.target.value as typeof price)} className="field py-1.5 text-sm sm:w-auto">
              {priceRanges.map((r) => <option key={r.id} value={r.id}>{tx(r.label)}</option>)}
            </select>
            <select aria-label={tx("Rarity")} value={rarity} onChange={(e) => setRarity(e.target.value as typeof rarity)} className="field py-1.5 text-sm sm:w-auto">
              {rarityFilters.map((r) => <option key={r.id} value={r.id}>{tx(r.label)}</option>)}
            </select>
            <select aria-label={tx("Collection")} value={shelfF} onChange={(e) => setShelfF(e.target.value)} className="field py-1.5 text-sm sm:w-auto">
              <option value="all">{tx("All collections")}</option>
              <option value="classic">{tx("Classic CS2 cases")}</option>
              <option value="knife">{tx("Knife cases")}</option>
              <option value="glove">{tx("Glove cases")}</option>
              <option value="high-roller">{tx("High roller")}</option>
              <option value="community">{tx("Community")}</option>
              <option value="events">{tx("Events")}</option>
              <option value="standard">{tx("Budget / Standard / Premium")}</option>
            </select>
            <select aria-label={tx("Sort")} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="field py-1.5 text-sm sm:w-auto">
              <option value="featured">{tx("Featured order")}</option>
              <option value="price-asc">{tx("Price: low to high")}</option>
              <option value="price-desc">{tx("Price: high to low")}</option>
              <option value="return">{tx("Best average return")}</option>
            </select>
            {filtering && <button type="button" onClick={clearFilters} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#ffa31a] hover:bg-white/5">{tx("Clear filters")}</button>}
          </div>
        </div>

        {!filtering && recommended.length > 0 && (
          <section aria-labelledby="picked-title" className="rounded-2xl border border-[#ffa31a]/15 bg-[radial-gradient(60%_80%_at_0%_0%,rgba(255,163,26,.10),transparent)] p-3 md:p-4">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="picked-title" className="display flex items-center gap-2 text-2xl font-black uppercase"><Sparkles size={18} className="text-[#ffa31a]" />{tx(" Picked for your balance")}</h2>
                <p className="text-xs text-white/45">{tx("Affordable cases up to 15 % of your ")}{formatMoney(state.coins)}{tx(" demo balance, best average return first, one per collection.")}</p>
              </div>
              <Link href={`/compare?c=${recommended.slice(0, 3).map((c) => c.id).join(",")}`} className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#ffa31a] hover:underline"><Scale size={13} />{tx(" Compare the top 3")}</Link>
            </div>
            <div className={grid}>{recommended.map(card)}</div>
          </section>
        )}

        {filtering ? (
          <Section id="results" title={tx("Results")} note={type === "all" ? "" : tx("Cases with {0}", [type.toLowerCase()])} count={matches.length}>
            {matches.length ? <div className={grid}>{matches.map(card)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-white/45">{tx("No cases match. ")}<button type="button" className="font-semibold text-[#ffa31a]" onClick={clearFilters}>{tx("Clear filters")}</button></p>}
          </Section>
        ) : tabs.map((t) => (
          <section key={t.id} id={t.id} className="sec-cv scroll-mt-32 overflow-x-clip" aria-labelledby={`${t.id}-title`}>
            <div className="sec-3d">
              <SectionHeader tab={t} />
              {t.id === "bonus" ? <BonusCases bare /> : (
                <>
                  {t.id === "events" && (
                    <div className="mb-4 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                      {liveEvents.map((id) => {
                        const ev = events.find((e) => e.id === id)!;
                        return (
                          <div key={id} className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: `${ev.accent}44`, background: `linear-gradient(110deg, ${ev.accent}1f, transparent 70%)` }}>
                            <CalendarClock size={18} style={{ color: ev.accent }} className="shrink-0" />
                            <div className="min-w-0">
                              <div className="truncate font-bold">{ev.name} <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-[#ffa31a] px-1.5 text-[11px] font-bold text-[#1a1206]"><Zap size={10} />{tx("XP ×2")}</span></div>
                              <div className="truncate text-xs text-white/50">{tx(eventKindLabel[ev.kind])}{tx(" event · ")}{tx(ev.tagline)}</div>
                            </div>
                            {rotation.endsAt && now !== null && <span className="ml-auto shrink-0 text-xs text-white/40">{tx("ends in ")}{formatCountdown(rotation.endsAt.getTime() - now)}</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className={grid}>{t.list.map(card)}</div>
                </>
              )}
            </div>
          </section>
        ))}
      </section>

      {/* Top demo drops */}
      <section aria-labelledby="top-drops">
        <SectionTitle id="top-drops" title={tx("Top drops · 24 h")} note={<>From simulated players <BotBadge /> · <Link href="/ranking" className="text-[#ffa31a] hover:underline">Ranking <ArrowRight size={11} className="inline" /></Link></>} />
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
          {topDrops.length === 0 && <p className="text-sm text-white/40">{tx("Loading activity…")}</p>}
        </div>
      </section>
    </div>
  );
}
