"use client";

import { useState } from "react";
import { Brand } from "@/components/brand";
import { SkinArt } from "@/components/skin-art";
import { cases, skins } from "@/lib/data/catalog";
import type { CaseItem, Skin } from "@/types/catalog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, Flame, Menu, Package, ShieldCheck, Sparkles, Swords, Trophy, X } from "lucide-react";

export default function Home() {
  const [coins, setCoins] = useState(25000);
  const [opened, setOpened] = useState<Skin | null>(null);
  const [opening, setOpening] = useState(false);
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [caseSearch, setCaseSearch] = useState("");
  const [caseCategory, setCaseCategory] = useState("All");
  const [rouletteItems, setRouletteItems] = useState<Skin[]>([]);
  const [inventory, setInventory] = useState<Skin[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("Demo mode · Coins and drops have no monetary value.");

  function openCase(item: CaseItem) {
    if (coins < item.coinCost || opening) return;
    setCoins((value) => value - item.coinCost);
    setOpening(true);
    setOpened(null);
    setSelectedCase(item);
    const eligible = skins.filter((skin) => item.featuredSkinIds.includes(skin.id) && !skin.goldTier && skin.caseEligible !== false);
    const pool = eligible.length > 0 ? eligible : skins.filter((skin) => !skin.goldTier && skin.caseEligible !== false);
    // Published CS2 rarity odds are the same for every case; only the eligible item pool changes.
    const rollDrop = () => {
      const roll = Math.random() * 100;
      const rarity = roll < 79.92 ? "Mil-Spec" : roll < 95.9 ? "Restricted" : roll < 99.1 ? "Classified" : roll < 99.74 ? "Covert" : "Extraordinary";
      const inTier = pool.filter((skin) => rarity === "Extraordinary" ? skin.goldTier : !skin.goldTier && skin.rarity === rarity);
      const allInTier = skins.filter((skin) => rarity === "Extraordinary" ? skin.goldTier : !skin.goldTier && skin.caseEligible !== false && skin.rarity === rarity);
      const candidates = inTier.length > 0 ? inTier : allInTier;
      return candidates[Math.floor(Math.random() * candidates.length)];
    };
    const result = rollDrop();
    const winnerIndex = 18;
    const strip = Array.from({ length: 24 }, (_, index) => index === winnerIndex ? result : rollDrop());
    setRouletteItems(strip);
    window.setTimeout(() => {
      setOpened(result);
      setOpening(false);
      setNotice(`Demo drop ready: ${result.weapon} | ${result.name}`);
    }, 4050);
  }

  return <main className="min-h-screen overflow-hidden">
    <div className="border-b border-[#a3f65c]/15 bg-[#a3f65c]/[.06] px-4 py-2 text-center text-[10px] font-bold uppercase tracking-[.18em] text-[#b8e99a]">
      SKINOVA IS A FREE COLLECTION SIMULATOR · NO REAL-MONEY GAMBLING OR ITEM WITHDRAWALS
    </div>
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0c0f0d]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 lg:px-8">
        <Brand />
        <nav className="hidden items-center gap-8 text-[12px] font-bold uppercase tracking-[.12em] text-white/55 md:flex">
          <a className="text-[#a3f65c]" href="#cases">Cases</a><a className="transition hover:text-white" href="#my-inventory">My collection</a><a className="transition hover:text-white" href="#battles">Battles</a><a className="transition hover:text-white" href="#leaderboard">Leaderboard</a>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <div className="rounded-lg border border-white/10 bg-white/[.04] px-4 py-2 text-xs"><span className="mr-2 text-[#a3f65c]">◆</span><span className="font-bold tabular-nums">{coins.toLocaleString("en-US")}</span><span className="ml-2 text-white/40">NOVA COINS · DEMO</span></div>
          <a href="#cases" className="rounded-lg bg-[#a3f65c] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#101510] transition hover:bg-[#baff7c]">Explore cases</a>
        </div>
        <button onClick={() => setMobileMenu(!mobileMenu)} className="rounded-lg border border-white/10 p-2 md:hidden" aria-label="Toggle navigation">{mobileMenu ? <X size={20}/> : <Menu size={20}/>}</button>
      </div>
      <AnimatePresence>{mobileMenu && <motion.nav initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden border-t border-white/10 px-5 md:hidden"><div className="flex flex-col gap-4 py-5 text-sm font-bold uppercase tracking-widest"><a href="#cases" onClick={()=>setMobileMenu(false)}>Cases</a><a href="#my-inventory" onClick={()=>setMobileMenu(false)}>My collection</a><a href="#battles" onClick={()=>setMobileMenu(false)}>Battles</a><a href="#leaderboard" onClick={()=>setMobileMenu(false)}>Leaderboard</a></div></motion.nav>}</AnimatePresence>
    </header>

    <section className="site-grid relative">
      <div className="pointer-events-none absolute -right-32 top-0 h-[540px] w-[540px] rounded-full bg-[#a3f65c]/[.08] blur-[120px]"/>
      <div className="relative mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-20 pt-16 md:grid-cols-[1.05fr_.95fr] md:pb-28 md:pt-24 lg:px-8">
        <motion.div initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.7}}>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#a3f65c]/25 bg-[#a3f65c]/[.07] px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-[#b8ed98]"><Sparkles size={13}/> The CS2 collection simulator</div>
          <h1 className="display max-w-[720px] text-[76px] font-black leading-[.84] tracking-[-.045em] sm:text-[100px] lg:text-[126px]">OPEN<span className="text-[#a3f65c]">.</span><br/>COLLECT<span className="text-[#a3f65c]">.</span><br/><span className="text-white/35">COMPETE.</span></h1>
          <p className="mt-8 max-w-[480px] text-sm leading-7 text-white/50">Explore iconic CS2 finishes, build your dream collection and challenge your friends. All the excitement of collecting, in a free-play experience.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3"><a href="#cases" className="group inline-flex items-center gap-3 rounded-lg bg-[#a3f65c] px-6 py-4 text-xs font-black uppercase tracking-widest text-[#101510] transition hover:-translate-y-1 hover:bg-[#bcff80]">Explore cases <ArrowRight size={16} className="transition group-hover:translate-x-1"/></a><a href="#collection" className="rounded-lg border border-white/15 px-6 py-4 text-xs font-bold uppercase tracking-widest text-white/80 transition hover:border-white/40">View collection</a></div>
          <div className="mt-12 flex flex-wrap gap-8 border-t border-white/10 pt-6"><div><div className="display text-3xl font-bold">{skins.length.toString().padStart(2,"0")}</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Featured skins</div></div><div><div className="display text-3xl font-bold">{cases.length.toString().padStart(2,"0")}</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Demo cases</div></div><div><div className="display text-3xl font-bold text-[#a3f65c]">FREE</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Always free to play</div></div></div>
        </motion.div>
        <motion.div initial={{opacity:0,scale:.94,x:20}} animate={{opacity:1,scale:1,x:0}} transition={{duration:.8,delay:.15}} className="relative mx-auto w-full max-w-[570px]">
          <div className="absolute inset-10 rounded-full bg-[#a3f65c]/15 blur-[90px]"/>
          <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-[#202a20] to-[#101410] p-5 shadow-2xl glow">
            <div className="flex items-center justify-between border-b border-white/10 pb-4"><div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-white/45">Featured collection / 001</div><span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#a3f65c]"><span className="h-1.5 w-1.5 rounded-full bg-[#a3f65c]"/> Demo live</span></div>
            <div className="grid grid-cols-2 gap-3 pt-4">
              <div className="col-span-2"><SkinArt skin={skins[0]} large/></div>
              <SkinArt skin={skins[1]}/><SkinArt skin={skins[2]}/>
            </div>
            <div className="mt-4 flex items-center justify-between"><div><div className="display text-2xl font-bold">THE ICONS</div><div className="text-[10px] text-white/40">A collection of legendary finishes</div></div><a href="#collection" className="grid h-10 w-10 place-items-center rounded-full bg-[#a3f65c] text-[#101510]"><ArrowDownRight size={18}/></a></div>
          </div>
          <div className="absolute -bottom-5 -left-5 rounded-xl border border-white/10 bg-[#151b16] px-4 py-3 shadow-xl"><div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-white/40"><Trophy size={13} className="text-[#a3f65c]"/> Collection status</div><div className="mt-1 display text-xl font-bold">READY TO BUILD</div></div>
        </motion.div>
      </div>
    </section>

    <section id="cases" className="mx-auto max-w-[1320px] px-5 py-20 lg:px-8">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Flame size={14}/> Pick your drop</div><h2 className="display text-5xl font-black sm:text-6xl">THE CASE <span className="text-white/35">VAULT</span></h2><p className="mt-2 text-xs text-white/40">{cases.length} themed cases · {skins.length} catalogue entries · CS2 rarity odds are equal across cases; only the eligible item pool and Nova Coin price change.</p></div><span className="rounded-full border border-white/10 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-white/45">{cases.length} CASES</span></div><div className="mb-7 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[.025] p-4 text-[9px] font-bold uppercase tracking-widest text-white/55 sm:grid-cols-5"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#4b8cff]"/>Mil-Spec 79.92%</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#8b5cf6]"/>Restricted 15.98%</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#ec4899]"/>Classified 3.20%</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#ef4444]"/>Covert 0.64%</span><span className="text-[#f6d477]"><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#f6d477]"/>Gold items 0.26%</span></div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2 text-[9px] font-bold uppercase tracking-widest text-white/45">{["All","Rifles","Pistols","Knives","Gloves"].map(category=><button key={category} type="button" onClick={()=>setCaseCategory(category)} aria-pressed={caseCategory===category} className={`rounded-md border px-3 py-2 transition ${caseCategory===category?"border-[#a3f65c]/30 bg-[#a3f65c]/[.07] text-[#a3f65c]":"border-white/10 hover:border-white/30"}`}>{category==="All"?"All cases":category}</button>)}</div><input value={caseSearch} onChange={(event)=>setCaseSearch(event.target.value)} placeholder="Search cases..." aria-label="Search cases" className="w-full rounded-lg border border-white/10 bg-[#141915] px-4 py-3 text-xs text-white outline-none placeholder:text-white/25 focus:border-[#a3f65c]/50 sm:w-64"/></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{cases.filter(item=>item.name.toLowerCase().includes(caseSearch.toLowerCase())||item.description.toLowerCase().includes(caseSearch.toLowerCase())).filter(item=>{if(caseCategory==="All")return true;const pool=skins.filter(skin=>item.featuredSkinIds.includes(skin.id));const weapons=pool.map(skin=>skin.weapon);if(caseCategory==="Knives")return weapons.some(weapon=>/knife|bayonet/i.test(weapon));if(caseCategory==="Gloves")return weapons.some(weapon=>/gloves/i.test(weapon));if(caseCategory==="Pistols")return weapons.some(weapon=>/glock|usp|desert eagle|five-seveN|tec-9|p250|cz75|berettas|revolver|p2000/i.test(weapon));return weapons.some(weapon=>/ak-47|m4|galil|famas|aug|sg 553|awp|ssg|scar|g3sg1/i.test(weapon));}).map(item=><motion.article key={item.id} whileHover={{y:-7,scale:1.015}} transition={{type:"spring",stiffness:280,damping:20}} className="case-card soft-border rounded-xl bg-[#141915] p-3"><div className={`case-art tone-${item.tone} relative flex h-48 items-center justify-center rounded-lg`}><span className="absolute left-3 top-3 rounded bg-black/35 px-2 py-1 text-[8px] font-black tracking-[.15em] text-white/70">{item.tag}</span><div className="relative text-center"><div className="display text-7xl font-black text-white/90 drop-shadow-2xl">{item.icon}</div><div className="display mt-1 text-xl font-bold tracking-widest text-white/80">{item.name}</div></div><div className="absolute bottom-3 right-3 text-[9px] font-bold uppercase tracking-widest text-white/40">{item.featuredSkinIds.length} SKINS IN POOL</div></div><div className="px-1 pb-1 pt-4"><h3 className="display text-2xl font-bold">{item.name}</h3><p className="mt-1 min-h-8 text-[10px] text-white/40">{item.description}</p><div className="mt-4 flex items-center justify-between"><span className="text-xs font-bold"><span className="mr-1 text-[#a3f65c]">◆</span>{item.coinCost} <span className="text-[9px] font-medium text-white/35">NOVA COINS · DEMO</span></span><button onClick={()=>openCase(item)} disabled={coins<item.coinCost||opening} className="rounded-md bg-[#a3f65c] px-3 py-2 text-[9px] font-black uppercase tracking-wider text-[#101510] transition hover:bg-[#c1ff8a] disabled:opacity-40">{opening?"Opening…":"Open case"}</button></div></div></motion.article>)}</div>
      <AnimatePresence>{(opening||opened)&&<motion.div initial={{opacity:0,y:20,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}} className="relative mt-8 overflow-hidden rounded-2xl border border-[#a3f65c]/30 bg-[#101710] p-5 text-center md:p-8"><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(163,246,92,.16),transparent_65%)]"/>{opening?<div className="relative"><div className="mb-2 text-[10px] font-black uppercase tracking-[.3em] text-[#a3f65c]">Opening {selectedCase?.name}</div><div className="display mb-6 text-4xl font-black md:text-5xl">GOOD LUCK<span className="text-[#a3f65c]">.</span></div><div className="relative mx-auto max-w-3xl overflow-hidden rounded-xl border border-white/10 bg-black/30 py-4"><div className="absolute bottom-0 left-1/2 top-0 z-20 w-px bg-[#a3f65c] shadow-[0_0_16px_4px_rgba(163,246,92,.55)]"/><motion.div className="flex w-max gap-3" style={{paddingLeft:"calc(50% - 72px)"}} initial={{x:0}} animate={{x:-2808}} transition={{duration:4,ease:[0.08,0.72,0.12,1]}}>{rouletteItems.map((item,index)=><div key={`${item.id}-${index}`} className={`w-36 shrink-0 rounded-lg border p-2 ${index===18?(item.goldTier?"border-[#f6d477] bg-[#f6d477]/15 shadow-[0_0_34px_rgba(246,212,119,.35)]":"border-[#a3f65c] bg-[#a3f65c]/10 shadow-[0_0_24px_rgba(163,246,92,.18)]"):"border-white/10 bg-[#1a211b]"}`}><SkinArt skin={item}/><div className="mt-2 truncate text-[9px] font-bold text-white/65">{item.weapon} | {item.name}</div></div>)}</motion.div></div><p className="mt-4 text-[10px] uppercase tracking-[.2em] text-white/35">4-second demo opening · CS2 rarity odds · 0.26% rare gold knife or glove</p></div>:opened&&<div className="relative mx-auto max-w-sm"><div className={`mb-2 text-[10px] font-bold uppercase tracking-[.2em] ${opened.goldTier?"text-[#ffe7a3]":"text-[#a3f65c]"}`}>{opened.goldTier?"★ RARE GOLD DROP":"Your simulated drop"}</div><motion.div initial={{scale:.45,rotate:-12,opacity:0}} animate={{scale:1,rotate:0,opacity:1}} transition={{type:"spring",stiffness:150,damping:11}} className={opened.goldTier?"gold-drop-reveal":""}><SkinArt skin={opened} large/></motion.div><div className={`mt-3 display text-3xl font-bold ${opened.goldTier?"text-[#ffe7a3]":""}`}>{opened.weapon} | {opened.name}</div><p className="mt-1 text-[10px] text-white/40">{opened.goldTier?"Rare CS2-style knife or glove drop.": "Fictional demo item."} No monetary value or transferability.</p><div className="mt-4 flex justify-center gap-3"><button onClick={()=>{setInventory(items=>[...items,opened]);setNotice(`${opened.weapon} | ${opened.name} added to your demo collection`);setOpened(null);setSelectedCase(null);}} className="rounded-md bg-[#a3f65c] px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#101510]">Add to collection</button><button onClick={()=>{setOpened(null);setSelectedCase(null);}} className="rounded-md border border-white/15 px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-white/60">Close</button></div></div>}</motion.div>}</AnimatePresence>
    </section>

    <section id="collection" className="border-y border-white/[.06] bg-[#111612] py-20">
      <div className="mx-auto max-w-[1320px] px-5 lg:px-8"><div className="mb-9 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Package size={14}/> The showcase</div><h2 className="display text-5xl font-black sm:text-6xl">ICONIC <span className="text-white/35">FINISHES</span></h2><p className="mt-2 text-xs text-white/40">Recognisable CS2 skin names shown as illustrative catalogue entries.</p></div><span className="text-[10px] font-bold uppercase tracking-widest text-white/35">{skins.length} catalogue items</span></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{skins.map(s=><div key={s.name} className="soft-border rounded-xl bg-[#171d18] p-2 transition hover:-translate-y-1 hover:border-[#a3f65c]/30"><SkinArt skin={s}/><div className="px-1 pb-1 pt-3"><div className="truncate text-[10px] font-bold text-white/45">{s.weapon}</div><div className="display truncate text-lg font-bold">{s.name}</div><div className="mt-1 text-[8px] font-bold uppercase tracking-widest text-[#a3f65c]/70">{s.rarity}</div></div></div>)}</div>
      </div>
    </section>

    <section id="my-inventory" className="mx-auto max-w-[1320px] px-5 pb-20 lg:px-8">
      <div className="rounded-2xl border border-[#a3f65c]/15 bg-[#141a15] p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Package size={14}/> Your session</div><h2 className="display text-4xl font-black">MY COLLECTION</h2><p className="mt-1 text-xs text-white/40">Temporary items collected during this browser session.</p></div>
          <span className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-white/55">{inventory.length} ITEMS</span>
        </div>
        {inventory.length===0 ? <div className="rounded-xl border border-dashed border-white/10 py-10 text-center"><Package className="mx-auto mb-3 text-white/25" size={25}/><p className="text-sm font-bold text-white/65">Your collection is waiting</p><p className="mt-1 text-xs text-white/35">Open a demo case and add your first drop.</p><a href="#cases" className="mt-4 inline-flex rounded-md bg-[#a3f65c] px-4 py-2 text-[10px] font-black uppercase tracking-widest text-[#101510]">Browse cases</a></div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{inventory.map((item,index)=><div key={index} className="soft-border rounded-xl bg-[#0f140f] p-2"><SkinArt skin={item}/><div className="px-1 pb-1 pt-3"><div className="text-[9px] font-bold text-white/40">{item.weapon}</div><div className="display truncate text-lg font-bold">{item.name}</div></div></div>)}</div>}
      </div>
    </section>

    <section id="battles" className="mx-auto max-w-[1320px] px-5 py-20 lg:px-8"><div className="grid gap-5 md:grid-cols-2"><div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#171d18] p-8"><div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#a3f65c]/10 blur-3xl"/><Swords className="mb-6 text-[#a3f65c]" size={26}/><div className="display text-4xl font-black">CASE BATTLES</div><p className="mt-3 max-w-sm text-xs leading-6 text-white/45">A multiplayer-inspired battle preview is coming soon. Compete with friends using free-play demo rounds only.</p><span className="mt-6 inline-flex rounded-md border border-[#a3f65c]/25 bg-[#a3f65c]/[.06] px-3 py-2 text-[9px] font-black uppercase tracking-widest text-[#a3f65c]">Coming in phase 2</span></div><div id="leaderboard" className="rounded-2xl border border-white/10 bg-[#171d18] p-8"><div className="mb-6 flex items-center justify-between"><div><Trophy className="mb-3 text-[#a3f65c]" size={24}/><div className="display text-4xl font-black">TOP COLLECTORS</div></div><span className="text-[9px] font-bold uppercase tracking-widest text-white/35">Demo board</span></div>{[{n:"01",u:"n0va.exe",p:"12,450 XP"},{n:"02",u:"pixelghost",p:"10,820 XP"},{n:"03",u:"clutchking",p:"9,760 XP"}].map(x=><div key={x.n} className="flex items-center justify-between border-t border-white/[.07] py-3"><div className="flex items-center gap-3"><span className="display text-xl font-bold text-[#a3f65c]">{x.n}</span><span className="text-xs font-bold">{x.u}</span></div><span className="text-[10px] font-bold text-white/40">{x.p}</span></div>)}</div></div></section>

    <footer className="border-t border-white/[.07] bg-[#090c0a]"><div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-8 md:flex-row md:items-center md:justify-between lg:px-8"><Brand/><p className="max-w-xl text-[9px] leading-5 text-white/35">SKINOVA is an independent fan-made collection simulator and is not affiliated with Valve. CS2 names and marks belong to their respective owners. All coins and drops are fictional, have no monetary value and cannot be withdrawn or transferred.</p><span className="whitespace-nowrap text-[9px] font-bold uppercase tracking-widest text-white/30">© 2026 SKINOVA</span></div></footer>
    <div className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-lg border border-white/10 bg-[#171d18]/95 px-3 py-2 text-[9px] text-white/55 shadow-xl backdrop-blur"><ShieldCheck size={13} className="shrink-0 text-[#a3f65c]"/><span>{notice}</span></div>
  </main>;
}
