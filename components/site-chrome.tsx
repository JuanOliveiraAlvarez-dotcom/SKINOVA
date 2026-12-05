"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpCircle, Box, Gift, Layers, Swords, Trophy, User, Volume2, VolumeX, X } from "lucide-react";
import { onSoundChange, setSoundEnabled, sfx, soundEnabled } from "@/components/fx";
import { formatCoins } from "@/lib/economy";
import { useDemo } from "@/components/demo-store";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { recentBotActivity, BOT_SLOT_MS } from "@/lib/demo-activity";
import { skinById, caseById } from "@/components/demo-store";

export const nav = [
  { href: "/", label: "Cases", icon: Box, mobile: true },
  { href: "/battles", label: "Battles", icon: Swords, mobile: true },
  { href: "/upgrade", label: "Upgrade", icon: ArrowUpCircle, mobile: true },
  { href: "/collection", label: "Collection", icon: Layers, mobile: true },
  { href: "/rewards", label: "Rewards", icon: Gift, mobile: false },
  { href: "/ranking", label: "Ranking", icon: Trophy, mobile: false },
  { href: "/profile", label: "Profile", icon: User, mobile: true }
];

function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="SKINOVA home">
      <span className="grid h-8 w-8 place-items-center rounded-lg border border-[#a3f65c]/40 bg-[#a3f65c]/10 text-[#a3f65c]">
        <svg viewBox="0 0 40 40" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M28.7 8.5H16.2c-4.1 0-6.7 2.2-6.7 5.7 0 3.2 2.3 4.7 6.1 5.6l8.4 2c2.4.6 3.7 1.4 3.7 3.2 0 2-1.6 3.1-4.1 3.1H10.2" stroke="currentColor" strokeWidth="4" strokeLinecap="square" />
        </svg>
      </span>
      <span className="display text-2xl font-extrabold tracking-[.04em]">SKINOVA<span className="text-[#a3f65c]">.</span></span>
    </Link>
  );
}

const isActive = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/case/") : path.startsWith(href));

function SoundToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => { setOn(soundEnabled()); return onSoundChange(setOn); }, []);
  return (
    <button type="button" onClick={() => { setSoundEnabled(!on); if (!on) sfx.click(); }} aria-pressed={on} aria-label={on ? "Mute sound effects" : "Turn sound effects on"} title={on ? "Sound on" : "Sound off"} className="ml-auto rounded-lg border xl:ml-0 border-white/10 p-2 text-white/60 transition hover:border-white/25 hover:text-white">
      {on ? <Volume2 size={16} /> : <VolumeX size={16} />}
    </button>
  );
}

export function TopBar() {
  const path = usePathname();
  const { state, level, hydrated, value } = useDemo();
  const pct = Math.round((level.into / level.needed) * 100);
  return (
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0b0e0c]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 lg:px-6">
        <Logo />
        <span className="hidden rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/45 sm:inline lg:hidden xl:inline">Simulator</span>
        <nav className="ml-1 hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${isActive(path, href) ? "bg-white/[.07] text-white" : "text-white/55 hover:bg-white/[.04] hover:text-white"}`}>
              <Icon size={15} className="hidden lg:block" /> {label}
            </Link>
          ))}
        </nav>
        <Link href="/collection" className="ml-auto hidden rounded-lg px-2 py-1 text-right xl:block" title="Collection value in Nova Coins">
          <span className="block text-[10px] text-white/40">Collection</span>
          <span className="block text-sm font-semibold tabular-nums text-white/75">{hydrated ? formatCoins(value) : "—"}</span>
        </Link>
        <SoundToggle />
        <Link href="/profile" className="flex items-center gap-2 rounded-lg border border-white/10 xl:ml-0 bg-white/[.03] py-1.5 pl-2 pr-3 transition hover:border-white/25" aria-label="Your profile, level and balance">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-[#a3f65c]/15 text-xs font-black text-[#a3f65c]" title="Level">{hydrated ? level.level : "–"}</span>
          <span className="hidden w-16 sm:block lg:hidden xl:block">
            <span className="block h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[#a3f65c]" style={{ width: `${pct}%` }} /></span>
            <span className="mt-0.5 block text-[10px] text-white/40">Level XP</span>
          </span>
          <span className="text-sm font-bold tabular-nums"><span className="mr-1 text-[#a3f65c]">◆</span>{hydrated ? state.coins.toLocaleString("en-US") : "—"}</span>
        </Link>
      </div>
    </header>
  );
}

export function MobileNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-[#0b0e0c]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Main mobile">
      {nav.filter((n) => n.mobile).map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive(path, href) ? "text-[#a3f65c]" : "text-white/55"}`}>
          <Icon size={19} /> {label}
        </Link>
      ))}
    </nav>
  );
}

/** Horizontal feed of recent openings. Bot entries are simulated and labelled; "You" entries are this browser's drops. */
export function ActivityTicker() {
  const { state, hydrated } = useDemo();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), BOT_SLOT_MS / 3);
    return () => window.clearInterval(t);
  }, []);
  if (now === null) return <div className="h-[74px] border-b border-white/[.06] bg-[#0e1210]" />;
  const mine = hydrated ? state.drops.slice(0, 4).map((d) => ({ key: d.uid, player: "You", bot: false, skin: skinById.get(d.skinId)!, caseName: caseById.get(d.caseId)?.name ?? "" })) : [];
  const bots = recentBotActivity(now, 14).map((e) => ({ key: e.key, player: e.player, bot: true, skin: e.skin, caseName: e.caseItem.name }));
  const feed = [...mine, ...bots].filter((e) => e.skin);
  return (
    <div className="border-b border-white/[.06] bg-[#0e1210]">
      <div className="mx-auto flex max-w-[1400px] items-stretch gap-2 overflow-x-auto px-4 py-2 lg:px-6" style={{ scrollbarWidth: "none" }}>
        <div className="flex shrink-0 flex-col justify-center rounded-lg border border-amber-300/25 bg-amber-300/[.06] px-3 text-[10px] font-bold uppercase leading-tight tracking-wider text-amber-200/80">
          <span>Live feed</span><span className="text-amber-200/50">Simulated</span>
        </div>
        {feed.map((e) => {
          const color = e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity);
          return (
            <div key={e.key} className="flex w-[168px] shrink-0 items-center gap-2 rounded-lg border border-white/[.06] bg-[#141915] p-1.5" style={{ boxShadow: `inset 0 -2px 0 ${color}` }} title={`${e.player} opened ${e.caseName}`}>
              <ItemThumb skin={e.skin} />
              <div className="min-w-0">
                <div className="truncate text-[11px] font-semibold">{e.skin.weapon}</div>
                <div className="truncate text-[11px] text-white/55">{e.skin.name}</div>
                <div className={`truncate text-[10px] ${e.bot ? "text-amber-200/60" : "text-[#a3f65c]"}`}>{e.bot ? `${e.player} · sim bot` : "You"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useDemo();
  return (
    <div className="pointer-events-none fixed bottom-20 right-3 z-[70] flex w-[min(360px,calc(100%-1.5rem))] flex-col gap-2 lg:bottom-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className={`pointer-events-auto flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm shadow-xl backdrop-blur ${t.tone === "reward" ? "border-[#a3f65c]/30 bg-[#16200f]/95" : "border-white/10 bg-[#171d18]/95"}`}>
            <span className="flex-1">{t.text}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-white/40 hover:text-white"><X size={15} /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-white/[.07] bg-[#090c0a] pb-20 lg:pb-0">
      <div className="mx-auto grid max-w-[1400px] gap-4 px-4 py-8 text-sm text-white/45 md:grid-cols-[auto_1fr] md:items-start lg:px-6">
        <Logo />
        <div className="space-y-2 md:pl-8">
          <p><strong className="text-white/70">SKINOVA is an independent CS2 collection simulator and is not affiliated with, endorsed by or connected to Valve.</strong> CS2 names, item renders and case art belong to their owners; images come from the community CSGO-API catalogue.</p>
          <p>Nova Coins, cases and drops are free and fictional. They cannot be bought, withdrawn, traded, transferred or sent to Steam and have no monetary value. Drop odds are the same for every case — a higher price does not improve them. Dollar amounts are approximate market references from a fixed public snapshot, shown for information only; SKINOVA never buys or sells items for money. Rankings, live feeds and battle opponents include simulated bots, always tagged “sim bot”.</p>
          <p><Link href="/how-it-works" className="font-semibold text-[#a3f65c] hover:underline">How it works: coins, odds, prices and bots</Link></p>
        </div>
      </div>
    </footer>
  );
}
