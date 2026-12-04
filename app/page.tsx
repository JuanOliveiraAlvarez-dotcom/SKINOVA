"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, CalendarDays, Flame, Menu, Package, ShieldCheck, Sparkles, Swords, Trophy, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { CaseCard } from "@/components/case-card";
import { CaseDetail } from "@/components/case-detail";
import { CatalogueBrowser, selectClass } from "@/components/catalogue-browser";
import { CARD_WIDTH, OpeningPanel, SPIN_MS, STRIP_LENGTH, WINNER_INDEX } from "@/components/opening-panel";
import { CaseArt, SkinArt, rarityHex } from "@/components/skin-art";
import { cases, skins } from "@/lib/data/catalog";
import { skinCategories, weaponCategory } from "@/lib/data/categories";
import { eventKindLabel, events } from "@/lib/data/events";
import { casePools, rollDrop, tiers } from "@/lib/odds";
import type { CaseItem, Skin, SkinCategory } from "@/types/catalog";

const STARTING_COINS = 25000;
const REFILL_BELOW = 1000;

const priceBands = [
  { id: "all", label: "Any price", test: () => true },
  { id: "budget", label: "Up to 100", test: (c: number) => c <= 100 },
  { id: "mid", label: "101 – 1,000", test: (c: number) => c > 100 && c <= 1000 },
  { id: "high", label: "1,001 – 7,500", test: (c: number) => c > 1000 && c <= 7500 },
  { id: "premium", label: "Premium 7,500+", test: (c: number) => c > 7500 }
];

// Types of item each case can drop, for the vault's type filter.
const caseTypes = new Map(cases.map((item) => [item.id, new Set<SkinCategory>(skins.filter((s) => item.featuredSkinIds.includes(s.id)).map((s) => weaponCategory(s.weapon)))]));

type Drop = { skin: Skin; caseName: string; key: number };

export default function Home() {
  const [coins, setCoins] = useState(STARTING_COINS);
  const [opened, setOpened] = useState<Skin | null>(null);
  const [opening, setOpening] = useState(false);
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [detailCase, setDetailCase] = useState<CaseItem | null>(null);
  const [strip, setStrip] = useState<Skin[]>([]);
  const [stopOffset, setStopOffset] = useState(0);
  const [inventory, setInventory] = useState<Drop[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("Demo mode · Nova Coins and drops have no monetary value.");
  const [caseSearch, setCaseSearch] = useState("");
  const [caseType, setCaseType] = useState("all");
  const [caseEvent, setCaseEvent] = useState("all");
  const [priceBand, setPriceBand] = useState("all");
  const [sort, setSort] = useState("price-asc");
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const openCase = useCallback((item: CaseItem) => {
    if (coins < item.coinCost || opening) return;
    setDetailCase(null);
    setCoins((value) => value - item.coinCost);
    setOpening(true);
    setOpened(null);
    setSelectedCase(item);
    const pools = casePools(item);
    const result = rollDrop(pools);
    // The winner sits at WINNER_INDEX and the strip stops at a random point inside that card,
    // so the item under the marker is always the item awarded.
    setStrip(Array.from({ length: STRIP_LENGTH }, (_, index) => (index === WINNER_INDEX ? result : rollDrop(pools))));
    setStopOffset(Math.round((Math.random() * 2 - 1) * (CARD_WIDTH / 2 - 14)));
    window.setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    timer.current = window.setTimeout(() => {
      setOpened(result);
      setOpening(false);
      setInventory((items) => [{ skin: result, caseName: item.name, key: Date.now() }, ...items]);
      setNotice(`${result.goldTier ? "★ Gold drop! " : ""}${result.weapon} | ${result.name} added to your session collection`);
    }, SPIN_MS + 150);
  }, [coins, opening]);

  const visibleCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    const band = priceBands.find((b) => b.id === priceBand) ?? priceBands[0];
    const list = cases.filter((item) => {
      if (q && !`${item.name} ${item.description} ${item.tag}`.toLowerCase().includes(q)) return false;
      if (caseType !== "all" && !caseTypes.get(item.id)?.has(caseType as SkinCategory)) return false;
      if (caseEvent === "standard" && item.eventId) return false;
      if (caseEvent === "events" && !item.eventId) return false;
      if (!["all", "standard", "events"].includes(caseEvent) && item.eventId !== caseEvent) return false;
      return band.test(item.coinCost);
    });
    return sort === "price-desc" ? [...list].reverse() : list;
  }, [caseSearch, caseType, caseEvent, priceBand, sort]);

  const cheapest = Math.min(...cases.map((c) => c.coinCost));
  const priciest = Math.max(...cases.map((c) => c.coinCost));
  const collectionByTier = tiers.map((t) => ({ ...t, count: inventory.filter(({ skin }) => (t.tier === "Gold" ? skin.goldTier : !skin.goldTier && skin.rarity === t.tier)).length }));

  const refill = () => {
    setCoins(STARTING_COINS);
    setNotice("Demo wallet refilled with 25,000 free Nova Coins.");
  };

  const wallet = (
    <div className="flex items-center gap-2">
      <div className="rounded-lg border border-white/10 bg-white/[.04] px-4 py-2 text-xs"><span className="mr-2 text-[#a3f65c]">◆</span><span className="font-bold tabular-nums">{coins.toLocaleString("en-US")}</span><span className="ml-2 text-white/40">NOVA COINS · DEMO</span></div>
      {coins < REFILL_BELOW && <button type="button" onClick={refill} className="rounded-lg border border-[#a3f65c]/40 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-[#a3f65c]">Free refill</button>}
    </div>
  );

  const navLinks: [string, string][] = [["#events", "Events"], ["#cases", "Cases"], ["#collection", "Catalogue"], ["#my-inventory", "My collection"], ["#leaderboard", "Leaderboard"]];

  return <main className="min-h-screen overflow-x-hidden">
    <div className="border-b border-[#a3f65c]/15 bg-[#a3f65c]/[.06] px-4 py-2 text-center text-[10px] font-bold uppercase tracking-[.18em] text-[#b8e99a]">
      SKINOVA IS A FREE COLLECTION SIMULATOR · NO PURCHASES, REAL-MONEY GAMBLING, TRADES OR WITHDRAWALS
    </div>
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0c0f0d]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 lg:px-8">
        <Brand />
        <nav className="hidden items-center gap-7 text-[12px] font-bold uppercase tracking-[.12em] text-white/55 lg:flex">
          {navLinks.map(([href, label]) => <a key={href} className="transition hover:text-white" href={href}>{label}</a>)}
        </nav>
        <div className="hidden md:flex">{wallet}</div>
        <button onClick={() => setMobileMenu(!mobileMenu)} className="rounded-lg border border-white/10 p-2 md:hidden" aria-label="Toggle navigation">{mobileMenu ? <X size={20}/> : <Menu size={20}/>}</button>
      </div>
      <AnimatePresence>{mobileMenu && <motion.nav initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden border-t border-white/10 px-5 md:hidden"><div className="flex flex-col gap-4 py-5 text-sm font-bold uppercase tracking-widest">{wallet}{navLinks.map(([href,label])=><a key={href} href={href} onClick={()=>setMobileMenu(false)}>{label}</a>)}</div></motion.nav>}</AnimatePresence>
    </header>

    <section className="site-grid relative">
      <div className="pointer-events-none absolute -right-32 top-0 h-[540px] w-[540px] rounded-full bg-[#a3f65c]/[.08] blur-[120px]"/>
      <div className="relative mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-20 pt-16 md:grid-cols-[1.05fr_.95fr] md:pb-28 md:pt-24 lg:px-8">
        <motion.div initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.7}}>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#a3f65c]/25 bg-[#a3f65c]/[.07] px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-[#b8ed98]"><Sparkles size={13}/> The CS2 collection simulator</div>
          <h1 className="display max-w-[720px] text-[76px] font-black leading-[.84] tracking-[-.045em] sm:text-[100px] lg:text-[126px]">OPEN<span className="text-[#a3f65c]">.</span><br/>COLLECT<span className="text-[#a3f65c]">.</span><br/><span className="text-white/35">COMPETE.</span></h1>
          <p className="mt-8 max-w-[480px] text-sm leading-7 text-white/50">Open themed CS2 cases with free Nova Coins, chase rare knife and glove drops and build your collection. Every drop is fictional and stays in this browser session.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3"><a href="#cases" className="group inline-flex items-center gap-3 rounded-lg bg-[#a3f65c] px-6 py-4 text-xs font-black uppercase tracking-widest text-[#101510] transition hover:-translate-y-1 hover:bg-[#bcff80]">Explore cases <ArrowRight size={16} className="transition group-hover:translate-x-1"/></a><a href="#events" className="rounded-lg border border-white/15 px-6 py-4 text-xs font-bold uppercase tracking-widest text-white/80 transition hover:border-white/40">Live events</a></div>
          <div className="mt-12 flex flex-wrap gap-8 border-t border-white/10 pt-6">{([[skins.length,"Catalogue items"],[cases.length,"Cases"],[events.length,"Events"]] as [number,string][]).map(([n,l])=><div key={l}><div className="display text-3xl font-bold">{n.toString().padStart(2,"0")}</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">{l}</div></div>)}<div><div className="display text-3xl font-bold text-[#a3f65c]">FREE</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Always free to play</div></div></div>
        </motion.div>
        <motion.div initial={{opacity:0,scale:.94,x:20}} animate={{opacity:1,scale:1,x:0}} transition={{duration:.8,delay:.15}} className="relative mx-auto w-full max-w-[570px]">
          <div className="absolute inset-10 rounded-full bg-[#a3f65c]/15 blur-[90px]"/>
          <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-[#202a20] to-[#101410] p-5 shadow-2xl glow">
            <div className="flex items-center justify-between border-b border-white/10 pb-4"><div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-white/45">Featured collection / 001</div><span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#a3f65c]"><span className="h-1.5 w-1.5 rounded-full bg-[#a3f65c]"/> Demo live</span></div>
            <div className="grid grid-cols-2 gap-3 pt-4">
              <div className="col-span-2"><SkinArt skin={skins[0]} large/></div>
              <SkinArt skin={skins[1]}/><SkinArt skin={skins[2]}/>
            </div>
            <div className="mt-4 flex items-center justify-between"><div><div className="display text-2xl font-bold">THE ICONS</div><div className="text-[10px] text-white/40">A collection of legendary finishes</div></div><a href="#collection" aria-label="Browse the catalogue" className="grid h-10 w-10 place-items-center rounded-full bg-[#a3f65c] text-[#101510]"><ArrowDownRight size={18}/></a></div>
          </div>
        </motion.div>
      </div>
    </section>

    <section id="events" className="mx-auto max-w-[1320px] scroll-mt-24 px-5 pt-20 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><CalendarDays size={14}/> Limited themes</div><h2 className="display text-5xl font-black sm:text-6xl">EVENT <span className="text-white/35">CASES</span></h2><p className="mt-2 text-xs text-white/40">Major, map, operation and season themes with their own art and item pools.</p></div><span className="rounded-full border border-white/10 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-white/45">{events.length} EVENTS</span></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {events.map((ev) => {
          const evCases = cases.filter((c) => c.eventId === ev.id);
          return <div key={ev.id} className="relative overflow-hidden rounded-2xl border p-5" style={{ borderColor: `${ev.accent}44`, background: `linear-gradient(135deg, ${ev.accent}1f, #111612 55%)` }}>
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl" style={{ background: `${ev.accent}33` }}/>
            <div className="relative"><div className="text-[9px] font-black uppercase tracking-[.2em]" style={{ color: ev.accent }}>{eventKindLabel[ev.kind]} · {ev.period}</div><div className="display mt-1 text-3xl font-black leading-none">{ev.name}</div><p className="mt-2 text-[11px] text-white/45">{ev.tagline}</p></div>
            <div className="relative mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${evCases.length}, minmax(0, 1fr))` }}>
              {evCases.map((c) => <button key={c.id} type="button" onClick={() => setDetailCase(c)} className="rounded-xl border border-white/10 bg-black/25 p-2 text-left transition hover:border-white/30" aria-label={`View contents of ${c.name}`}><CaseArt item={c} accent={ev.accent} height="h-32" showMeta={false}/><div className="mt-2 flex items-center justify-between gap-2 px-1"><span className="display truncate text-base font-bold">{c.name}</span><span className="whitespace-nowrap text-[10px] font-bold"><span className="text-[#a3f65c]">◆</span> {c.coinCost.toLocaleString("en-US")}</span></div></button>)}
            </div>
          </div>;
        })}
      </div>
    </section>

    <section id="cases" className="mx-auto max-w-[1320px] scroll-mt-24 px-5 py-20 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Flame size={14}/> Pick your drop</div><h2 className="display text-5xl font-black sm:text-6xl">THE CASE <span className="text-white/35">VAULT</span></h2><p className="mt-2 max-w-3xl text-xs text-white/40">From {cheapest} to {priciest.toLocaleString("en-US")} Nova Coins. CS2 rarity odds are the same for every case; only the item pool and price change. Open “Contents” to see every item and its chance before you open.</p></div><span className="rounded-full border border-white/10 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-white/45">{visibleCases.length} / {cases.length} CASES</span></div>
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[.025] p-4 text-[9px] font-bold uppercase tracking-widest text-white/55 sm:grid-cols-5">{tiers.map((t)=><span key={t.tier} style={t.tier==="Gold"?{color:t.color}:undefined}><i className="mr-2 inline-block h-2 w-2 rounded-full" style={{background:t.color}}/>{t.label} {t.chance.toFixed(2)}%</span>)}</div>
      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <input value={caseSearch} onChange={(e)=>setCaseSearch(e.target.value)} placeholder="Search cases…" aria-label="Search cases" className={selectClass}/>
        <select aria-label="Filter cases by item type" value={caseType} onChange={(e)=>setCaseType(e.target.value)} className={selectClass}><option value="all">Any item type</option>{skinCategories.map((c)=><option key={c} value={c}>Contains {c}</option>)}</select>
        <select aria-label="Filter cases by event" value={caseEvent} onChange={(e)=>setCaseEvent(e.target.value)} className={selectClass}><option value="all">All cases</option><option value="standard">Standard cases</option><option value="events">All event cases</option>{events.map((ev)=><option key={ev.id} value={ev.id}>{ev.name}</option>)}</select>
        <select aria-label="Filter cases by price" value={priceBand} onChange={(e)=>setPriceBand(e.target.value)} className={selectClass}>{priceBands.map((b)=><option key={b.id} value={b.id}>{b.label}</option>)}</select>
        <select aria-label="Sort cases" value={sort} onChange={(e)=>setSort(e.target.value)} className={selectClass}><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select>
      </div>
      {visibleCases.length===0?<div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-xs text-white/40">No cases match these filters.</div>:
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{visibleCases.map((item)=><CaseCard key={item.id} item={item} coins={coins} opening={opening} onView={()=>setDetailCase(item)} onOpen={()=>openCase(item)}/>)}</div>}
      <div ref={panelRef}>
        <AnimatePresence>{(opening||opened)&&<OpeningPanel caseItem={selectedCase} opening={opening} strip={strip} stopOffset={stopOffset} opened={opened} canOpenAgain={!!selectedCase&&coins>=selectedCase.coinCost} onOpenAgain={()=>selectedCase&&openCase(selectedCase)} onClose={()=>{setOpened(null);setSelectedCase(null);}}/>}</AnimatePresence>
      </div>
      {coins<cheapest&&<div className="mt-6 rounded-xl border border-[#a3f65c]/25 bg-[#a3f65c]/[.05] p-4 text-center text-xs text-white/60">Out of Nova Coins. <button type="button" onClick={refill} className="ml-2 font-bold text-[#a3f65c] underline">Refill 25,000 free demo coins</button></div>}
    </section>

    <section id="collection" className="scroll-mt-20 border-y border-white/[.06] bg-[#111612] py-20">
      <div className="mx-auto max-w-[1320px] px-5 lg:px-8"><div className="mb-8"><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Package size={14}/> The catalogue</div><h2 className="display text-5xl font-black sm:text-6xl">EVERY <span className="text-white/35">FINISH</span></h2><p className="mt-2 text-xs text-white/40">Rifles, pistols, SMGs, shotguns, machine guns, knives, gloves and Zeus x27 — filter by type, weapon, rarity or event.</p></div>
        <CatalogueBrowser/>
      </div>
    </section>

    <section id="my-inventory" className="mx-auto max-w-[1320px] scroll-mt-24 px-5 py-20 lg:px-8">
      <div className="rounded-2xl border border-[#a3f65c]/15 bg-[#141a15] p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Package size={14}/> Your session</div><h2 className="display text-4xl font-black">MY COLLECTION</h2><p className="mt-1 text-xs text-white/40">Every drop is added automatically and kept until you close this tab.</p></div>
          <div className="flex flex-wrap gap-2">{collectionByTier.map((t)=><span key={t.tier} className="rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest" style={{borderColor:`${t.color}55`,color:t.color}}>{t.label} · {t.count}</span>)}<span className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-white/55">{inventory.length} ITEMS</span></div>
        </div>
        {inventory.length===0 ? <div className="rounded-xl border border-dashed border-white/10 py-10 text-center"><Package className="mx-auto mb-3 text-white/25" size={25}/><p className="text-sm font-bold text-white/65">Your collection is waiting</p><p className="mt-1 text-xs text-white/35">Open a demo case and your first drop lands here.</p><a href="#cases" className="mt-4 inline-flex rounded-md bg-[#a3f65c] px-4 py-2 text-[10px] font-black uppercase tracking-widest text-[#101510]">Browse cases</a></div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{inventory.map(({skin,caseName,key})=><motion.div key={key} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="soft-border rounded-xl bg-[#0f140f] p-2"><SkinArt skin={skin}/><div className="px-1 pb-1 pt-3"><div className="text-[9px] font-bold text-white/40">{skin.weapon}</div><div className="display truncate text-lg font-bold">{skin.name}</div><div className="mt-1 truncate text-[8px] font-bold uppercase tracking-widest" style={{color:skin.goldTier?"#f6d477":rarityHex(skin.rarity)}}>{skin.goldTier?"★ Gold":skin.rarity} · {caseName}</div></div></motion.div>)}</div>}
      </div>
    </section>

    <section id="battles" className="mx-auto max-w-[1320px] px-5 pb-20 lg:px-8"><div className="grid gap-5 md:grid-cols-2"><div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#171d18] p-8"><div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#a3f65c]/10 blur-3xl"/><Swords className="mb-6 text-[#a3f65c]" size={26}/><div className="display text-4xl font-black">CASE BATTLES</div><p className="mt-3 max-w-sm text-xs leading-6 text-white/45">A multiplayer-inspired battle preview is coming soon. Compete with friends using free-play demo rounds only.</p><span className="mt-6 inline-flex rounded-md border border-[#a3f65c]/25 bg-[#a3f65c]/[.06] px-3 py-2 text-[9px] font-black uppercase tracking-widest text-[#a3f65c]">Coming in phase 2</span></div><div id="leaderboard" className="rounded-2xl border border-white/10 bg-[#171d18] p-8"><div className="mb-6 flex items-center justify-between"><div><Trophy className="mb-3 text-[#a3f65c]" size={24}/><div className="display text-4xl font-black">TOP COLLECTORS</div></div><span className="text-[9px] font-bold uppercase tracking-widest text-white/35">Demo board</span></div>{[{n:"01",u:"n0va.exe",p:"12,450 XP"},{n:"02",u:"pixelghost",p:"10,820 XP"},{n:"03",u:"clutchking",p:"9,760 XP"}].map(x=><div key={x.n} className="flex items-center justify-between border-t border-white/[.07] py-3"><div className="flex items-center gap-3"><span className="display text-xl font-bold text-[#a3f65c]">{x.n}</span><span className="text-xs font-bold">{x.u}</span></div><span className="text-[10px] font-bold text-white/40">{x.p}</span></div>)}</div></div></section>

    <footer className="border-t border-white/[.07] bg-[#090c0a]"><div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-8 md:flex-row md:items-center md:justify-between lg:px-8"><Brand/><p className="max-w-xl text-[9px] leading-5 text-white/35">SKINOVA is an independent fan-made collection simulator and is not affiliated with Valve. CS2 names, item renders and case art belong to their respective owners; item and event-case images come from the community CSGO-API catalogue. Nova Coins are free, fictional and cannot be bought; drops have no monetary value and cannot be withdrawn, traded or transferred.</p><span className="whitespace-nowrap text-[9px] font-bold uppercase tracking-widest text-white/30">© 2026 SKINOVA</span></div></footer>
    <AnimatePresence>{detailCase&&<CaseDetail item={detailCase} coins={coins} opening={opening} onClose={()=>setDetailCase(null)} onOpen={()=>openCase(detailCase)}/>}</AnimatePresence>
    <div className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-lg border border-white/10 bg-[#171d18]/95 px-3 py-2 text-[9px] text-white/55 shadow-xl backdrop-blur"><ShieldCheck size={13} className="shrink-0 text-[#a3f65c]"/><span>{notice}</span></div>
  </main>;
}
