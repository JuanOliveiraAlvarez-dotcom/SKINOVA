"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, Flame, Menu, Package, ShieldCheck, Sparkles, Swords, Trophy, X } from "lucide-react";

type CaseItem = { name: string; tag: string; credits: number; tone: string; icon: string; description: string };
type Skin = { name: string; weapon: string; rarity: string; tone: string; code: string };

const cases: CaseItem[] = [
  { name: "NEON STRIKE", tag: "POPULAR", credits: 250, tone: "lime", icon: "✦", description: "Bright finishes. Bold energy." },
  { name: "REDLINE", tag: "COMMUNITY PICK", credits: 500, tone: "red", icon: "◈", description: "A collection with an edge." },
  { name: "GOLD RUSH", tag: "PREMIUM LOOK", credits: 900, tone: "gold", icon: "✧", description: "Iconic gold-inspired finishes." },
  { name: "PHANTOM", tag: "RARE FINDS", credits: 1200, tone: "violet", icon: "⬡", description: "Dark tones. Legendary style." }
];

const skins: Skin[] = [
  { name: "Dragon Lore", weapon: "AWP", rarity: "Covert", tone: "gold", code: "AWP" },
  { name: "Ruby", weapon: "Karambit", rarity: "Extraordinary", tone: "red", code: "★" },
  { name: "Gamma Doppler", weapon: "M9 Bayonet", rarity: "Covert", tone: "lime", code: "M9" },
  { name: "Pandora's Box", weapon: "Sport Gloves", rarity: "Extraordinary", tone: "violet", code: "G" },
  { name: "Vulcan", weapon: "AK-47", rarity: "Covert", tone: "blue", code: "AK" },
  { name: "Asiimov", weapon: "AWP", rarity: "Covert", tone: "orange", code: "AWP" }
];

const recent = [
  { user: "pixelghost", item: "AK-47 | Vulcan", tone: "blue", time: "just now" },
  { user: "n0va.exe", item: "AWP | Asiimov", tone: "orange", time: "12 sec ago" },
  { user: "clutchking", item: "Karambit | Ruby", tone: "red", time: "28 sec ago" },
  { user: "lunar", item: "M9 Bayonet | Gamma Doppler", tone: "lime", time: "41 sec ago" }
];

function Brand() {
  return <a href="#" className="flex items-center gap-2.5" aria-label="Skinova home">
    <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#a3f65c]/40 bg-[#a3f65c]/10 text-[#a3f65c] shadow-[0_0_24px_rgba(163,246,92,.12)]">
      <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none" aria-hidden="true"><path d="M28.7 8.5H16.2c-4.1 0-6.7 2.2-6.7 5.7 0 3.2 2.3 4.7 6.1 5.6l8.4 2c2.4.6 3.7 1.4 3.7 3.2 0 2-1.6 3.1-4.1 3.1H10.2" stroke="currentColor" strokeWidth="4" strokeLinecap="square"/><path d="m27.5 8.5 3.2 3.2-3.2 3.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span>
    <span className="display text-[27px] font-extrabold tracking-[.04em]">SKINOVA<span className="text-[#a3f65c]">.</span></span>
  </a>;
}

function SkinArt({ skin, large = false }: { skin: Skin; large?: boolean }) {
  return <div className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-white/[.08] ${large ? "h-44" : "h-32"} tone-${skin.tone}`}>
    <div className="absolute inset-0 opacity-80" style={{ background: skin.tone === "gold" ? "radial-gradient(circle at 50% 40%,#a8792b66,transparent 65%)" : skin.tone === "red" ? "radial-gradient(circle at 50% 40%,#b52e3e66,transparent 65%)" : skin.tone === "violet" ? "radial-gradient(circle at 50% 40%,#8454c766,transparent 65%)" : skin.tone === "blue" ? "radial-gradient(circle at 50% 40%,#397cc766,transparent 65%)" : skin.tone === "orange" ? "radial-gradient(circle at 50% 40%,#c46c3266,transparent 65%)" : "radial-gradient(circle at 50% 40%,#8bcf4d66,transparent 65%)" }} />
    <div className="relative z-10 text-center">
      <div className="display text-5xl font-black tracking-tighter text-white/90 drop-shadow-[0_8px_20px_rgba(0,0,0,.7)]">{skin.code}</div>
      <div className="mt-1 text-[9px] font-bold uppercase tracking-[.25em] text-white/50">CS2 COLLECTION</div>
    </div>
    <span className="absolute bottom-2 right-3 text-[9px] font-bold uppercase tracking-widest text-white/50">{skin.rarity}</span>
  </div>;
}

export default function Home() {
  const [credits, setCredits] = useState(2500);
  const [opened, setOpened] = useState<Skin | null>(null);
  const [opening, setOpening] = useState(false);
  const [inventory, setInventory] = useState<Skin[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("Demo mode · Credits and drops have no monetary value.");

  function openCase(item: CaseItem) {
    if (credits < item.credits || opening) return;
    setCredits((value) => value - item.credits);
    setOpening(true);
    setOpened(null);
    window.setTimeout(() => {
      const result = skins[Math.floor(Math.random() * skins.length)];
      setOpened(result);
      setOpening(false);
      setNotice(`Demo drop ready: ${result.weapon} | ${result.name}`);
    }, 1350);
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
          <div className="rounded-lg border border-white/10 bg-white/[.04] px-4 py-2 text-xs"><span className="mr-2 text-[#a3f65c]">◆</span><span className="font-bold tabular-nums">{credits.toLocaleString("en-US")}</span><span className="ml-2 text-white/40">DEMO CREDITS</span></div>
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
          <div className="mt-12 flex flex-wrap gap-8 border-t border-white/10 pt-6"><div><div className="display text-3xl font-bold">06</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Featured skins</div></div><div><div className="display text-3xl font-bold">04</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Demo cases</div></div><div><div className="display text-3xl font-bold text-[#a3f65c]">FREE</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.17em] text-white/35">Always free to play</div></div></div>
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
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Flame size={14}/> Pick your drop</div><h2 className="display text-5xl font-black sm:text-6xl">FEATURED <span className="text-white/35">CASES</span></h2><p className="mt-2 text-xs text-white/40">Open with free demo credits. Every item stays in your virtual collection.</p></div><span className="rounded-full border border-white/10 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-white/45">04 collections</span></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cases.map((item,i)=><motion.article key={item.name} whileHover={{y:-7}} className="case-card soft-border rounded-xl bg-[#141915] p-3">
        <div className={`case-art relative flex h-48 items-center justify-center rounded-lg tone-${item.tone}`}><span className="absolute left-3 top-3 rounded bg-black/35 px-2 py-1 text-[8px] font-black tracking-[.15em] text-white/70">{item.tag}</span><div className="relative text-center"><div className="display text-7xl font-black text-white/90 drop-shadow-2xl">{item.icon}</div><div className="display mt-1 text-2xl font-bold tracking-widest text-white/80">{item.name}</div></div><div className="absolute bottom-3 right-3 text-[9px] font-bold uppercase tracking-widest text-white/40">SKINOVA SERIES</div></div>
        <div className="px-1 pb-1 pt-4"><h3 className="display text-2xl font-bold">{item.name}</h3><p className="mt-1 text-[10px] text-white/40">{item.description}</p><div className="mt-4 flex items-center justify-between"><span className="text-xs font-bold"><span className="mr-1 text-[#a3f65c]">◆</span>{item.credits} <span className="text-[9px] font-medium text-white/35">CREDITS</span></span><button onClick={()=>openCase(item)} disabled={credits<item.credits||opening} className="rounded-md bg-[#a3f65c] px-3 py-2 text-[9px] font-black uppercase tracking-wider text-[#101510] transition hover:bg-[#c1ff8a] disabled:cursor-not-allowed disabled:opacity-40">{opening?"Opening…":"Open case"}</button></div></div>
      </motion.article>)}</div>
      <AnimatePresence>{(opening||opened)&&<motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="mt-6 rounded-xl border border-[#a3f65c]/25 bg-[#a3f65c]/[.06] p-5 text-center">{opening?<><div className="display animate-pulse text-3xl font-bold text-[#a3f65c]">OPENING YOUR CASE…</div><p className="mt-1 text-xs text-white/40">Demo animation in progress</p></>:opened&&<div className="mx-auto max-w-sm"><div className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#a3f65c]">Your simulated drop</div><SkinArt skin={opened}/><div className="mt-3 display text-2xl font-bold">{opened.weapon} | {opened.name}</div><p className="mt-1 text-[10px] text-white/40">This is a fictional demo item. Add it to your temporary collection below.</p><div className="mt-4 flex justify-center gap-3"><button onClick={()=>{setInventory(items=>[...items,opened]);setNotice(`${opened.weapon} | ${opened.name} added to your demo collection`);setOpened(null);}} className="rounded-md bg-[#a3f65c] px-4 py-2 text-[10px] font-black uppercase tracking-widest text-[#101510]">Add to collection</button><button onClick={()=>setOpened(null)} className="rounded-md border border-white/15 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white/60">Close</button></div></div>}</motion.div>}</AnimatePresence>
    </section>

    <section id="collection" className="border-y border-white/[.06] bg-[#111612] py-20">
      <div className="mx-auto max-w-[1320px] px-5 lg:px-8"><div className="mb-9 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a3f65c]"><Package size={14}/> The showcase</div><h2 className="display text-5xl font-black sm:text-6xl">ICONIC <span className="text-white/35">FINISHES</span></h2><p className="mt-2 text-xs text-white/40">Recognisable CS2 skin names shown as illustrative catalogue entries.</p></div><span className="text-[10px] font-bold uppercase tracking-widest text-white/35">06 featured items</span></div>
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

    <footer className="border-t border-white/[.07] bg-[#090c0a]"><div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-8 md:flex-row md:items-center md:justify-between lg:px-8"><Brand/><p className="max-w-xl text-[9px] leading-5 text-white/35">SKINOVA is an independent fan-made collection simulator and is not affiliated with Valve. CS2 names and marks belong to their respective owners. All credits and drops are fictional, have no monetary value and cannot be withdrawn or transferred.</p><span className="whitespace-nowrap text-[9px] font-bold uppercase tracking-widest text-white/30">© 2026 SKINOVA</span></div></footer>
    <div className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-lg border border-white/10 bg-[#171d18]/95 px-3 py-2 text-[9px] text-white/55 shadow-xl backdrop-blur"><ShieldCheck size={13} className="shrink-0 text-[#a3f65c]"/><span>{notice}</span></div>
  </main>;
}
