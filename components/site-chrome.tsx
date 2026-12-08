"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpCircle, Box, ChevronDown, Crown, Crosshair, Disc3, Gift, Layers, LogIn, Plus, Swords, Trophy, User, Volume2, VolumeX, X } from "lucide-react";
import { useAccount } from "@/components/account";
import { onSoundChange, setSoundEnabled, sfx, soundEnabled } from "@/components/fx";
import { formatMoney, formatMoneyShort } from "@/lib/economy";
import { useDemo } from "@/components/demo-store";
import { rarityHex } from "@/components/skin-art";
import { recentBotActivity, BOT_SLOT_MS } from "@/lib/demo-activity";
import { skinById, caseById } from "@/components/demo-store";
import { LangSwitch, useT } from "@/components/i18n";
import { CobraMark } from "@/components/jungle";

/** primary: always in the top bar on desktop; the rest go into "More" until the screen is wide enough. */
export const nav = [
  { href: "/", label: "Cases", icon: Box, mobile: true, primary: true },
  { href: "/battles", label: "Battles", icon: Swords, mobile: true, primary: true },
  { href: "/upgrade", label: "Upgrade", icon: ArrowUpCircle, mobile: true, primary: true },
  { href: "/pass", label: "Pass", icon: Crown, mobile: false, primary: true },
  { href: "/collection", label: "Collection", icon: Layers, mobile: true, primary: true },
  { href: "/rewards", label: "Rewards", icon: Gift, mobile: false, primary: false },
  { href: "/arcade", label: "Arcade", icon: Crosshair, mobile: false, primary: false },
  { href: "/wheel", label: "Wheels", icon: Disc3, mobile: false, primary: false },
  { href: "/ranking", label: "Ranking", icon: Trophy, mobile: false, primary: false },
  { href: "/profile", label: "Profile", icon: User, mobile: true, primary: false }
];

/** Dropdown with the secondary sections, shown on desktops narrower than 2xl. */
function MoreMenu({ path }: { path: string }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const items = nav.filter((n) => !n.primary);
  const on = items.some((n) => isActive(path, n.href));
  return (
    <div ref={box} className="relative flex 2xl:hidden">
      <button type="button" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)} className={`relative flex items-center gap-1.5 px-2 text-[12px] xl:px-3 font-bold uppercase tracking-[.08em] transition ${on || open ? "text-white" : "text-white/50 hover:text-white"}`}>
        {tx("More")}<ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
        {on && <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-t bg-[#e8ad3e] shadow-[0_0_12px_#e8ad3e]" />}
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#111c15] p-1.5 shadow-2xl">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} role="menuitem" aria-current={isActive(path, href) ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-bold transition ${isActive(path, href) ? "bg-[#e8ad3e]/10 text-[#f5cf80]" : "text-white/70 hover:bg-white/[.05] hover:text-white"}`}>
              <Icon size={16} />{tx(label)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Logo() {
  const tx = useT();
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-1.5" aria-label={tx("SKINOVA home")}>
      <span className="relative grid h-12 w-12 place-items-center">
        <span className="absolute inset-1 rounded-full bg-[#e8ad3e]/20 blur-md transition group-hover:bg-[#e8ad3e]/35" />
        <CobraMark className="cobra-breathe relative h-12 w-12 drop-shadow-[0_4px_8px_rgba(0,0,0,.6)]" />
      </span>
      <span className="wordmark hidden text-[15px] min-[380px]:inline sm:text-base">SKINOVA</span>
    </Link>
  );
}

const isActive = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/case/") : path.startsWith(href));

function SoundToggle() {
  const tx = useT();
  const [on, setOn] = useState(true);
  useEffect(() => { setOn(soundEnabled()); return onSoundChange(setOn); }, []);
  return (
    <button type="button" onClick={() => { setSoundEnabled(!on); if (!on) sfx.click(); }} aria-pressed={on} aria-label={on ? tx("Mute sound effects") : tx("Turn sound effects on")} title={on ? tx("Sound on") : tx("Sound off")} className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 text-white/60 transition hover:border-white/25 hover:text-white">
      {on ? <Volume2 size={16} /> : <VolumeX size={16} />}
    </button>
  );
}

/** Sign-in button for guests; account chip once signed in. Hidden while accounts are not configured. */
function AccountButton() {
  const tx = useT();
  const { enabled, ready, user, sync } = useAccount();
  if (!enabled || !ready) return null;
  if (!user) {
    return (
      <Link href="/account" className="flex h-10 items-center gap-2 rounded-lg border border-[#e8ad3e]/40 px-3 text-sm font-bold text-[#e8ad3e] transition hover:bg-[#e8ad3e]/10" aria-label={tx("Sign in or create an account")}>
        <LogIn size={16} /><span className="hidden sm:inline lg:hidden xl:inline">{tx("Sign in")}</span>
      </Link>
    );
  }
  return (
    <Link href="/account" className="relative grid h-10 w-10 place-items-center rounded-lg bg-[#e8ad3e] text-base font-black uppercase text-[#1a1306]" aria-label={tx("Your account ({0})", [user.email])} title={user.email}>
      {user.email.charAt(0)}
      <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#0a120d] ${sync === "error" ? "bg-red-400" : "bg-emerald-400"}`} />
    </Link>
  );
}

export function TopBar() {
  const tx = useT();
  const path = usePathname();
  const { state, level, hydrated } = useDemo();
  const pct = Math.round((level.into / level.needed) * 100);
  return (
    <header className="leaf-edge sticky top-0 z-40 border-b border-[#e8ad3e]/10 bg-[#0a120d]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:px-6">
        <Logo />
        <nav className="ml-4 hidden h-full items-stretch lg:flex" aria-label={tx("Main")}>
          {nav.map(({ href, label, icon: Icon, primary }) => {
            const on = isActive(path, href);
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`relative ${primary ? "flex" : "hidden 2xl:flex"} items-center gap-2 px-2 text-[12px] xl:px-3 font-bold uppercase tracking-[.08em] transition ${on ? "text-white" : "text-white/50 hover:text-white"}`}>
                <Icon size={16} className={on ? "text-[#e8ad3e]" : ""} /> {tx(label)}
                {on && <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-t bg-[#e8ad3e] shadow-[0_0_12px_#e8ad3e]" />}
              </Link>
            );
          })}
          <MoreMenu path={path} />
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <LangSwitch className="hidden sm:flex lg:hidden xl:flex" />
          <span className="hidden sm:block lg:hidden xl:block"><SoundToggle /></span>
          <AccountButton />
          <div className="flex h-10 shrink-0 items-stretch overflow-hidden rounded-lg border border-white/10 bg-[#111c15]">
            <Link href="/profile" className="flex shrink-0 flex-col justify-center whitespace-nowrap px-2.5 text-right sm:px-3" title={tx("Fictional demo-dollar balance — no cash value")}>
              <span className="block whitespace-nowrap text-[9px] font-bold uppercase leading-tight tracking-[.14em] text-white/40"><span className="hidden sm:inline">{tx("Demo ")}</span>{tx("balance")}</span>
              <span className="block whitespace-nowrap text-sm font-black leading-tight tabular-nums text-[#e8ad3e]">{hydrated ? <><span className="xl:hidden" title={formatMoney(state.coins)}>{formatMoneyShort(state.coins)}</span><span className="hidden xl:inline" title={formatMoney(state.coins)}>{state.coins < 100_000_000 ? formatMoney(state.coins) : formatMoneyShort(state.coins)}</span></> : "—"}</span>
            </Link>
            <Link href="/rewards" aria-label={tx("Get free demo balance")} title={tx("Free demo balance")} className="grid w-9 shrink-0 place-items-center bg-[#e8ad3e] sm:w-10 text-[#1a1306] transition hover:bg-[#f2c264]"><Plus size={18} strokeWidth={3} /></Link>
          </div>
          <Link href="/profile" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-[#213628] to-[#111c15] transition hover:border-white/25" aria-label={tx("Your profile, level {0}", [hydrated ? level.level : ""])}>
            <User size={18} className="text-white/70" />
            <span className="absolute -bottom-1.5 -right-1 grid h-5 min-w-5 place-items-center rounded-md bg-[#e8ad3e] px-1 text-[10px] font-black text-[#1a1306]">{hydrated ? level.level : "–"}</span>
            <span className="absolute inset-x-1 bottom-0.5 h-0.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-[#e8ad3e]" style={{ width: `${pct}%` }} /></span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MobileNav() {
  const tx = useT();
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-[#0a120d]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label={tx("Main mobile")}>
      {nav.filter((n) => n.mobile).map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold uppercase tracking-wide ${isActive(path, href) ? "text-[#e8ad3e]" : "text-white/50"}`}>
          <Icon size={19} /> {tx(label)}
        </Link>
      ))}
    </nav>
  );
}

/** Horizontal live-drop strip. Bot entries are simulated and labelled; "You" entries are this browser's drops. */
export function ActivityTicker() {
  const tx = useT();
  const { state, hydrated } = useDemo();
  const [now, setNow] = useState<number | null>(null);
  const [top, setTop] = useState(false);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), BOT_SLOT_MS / 3);
    return () => window.clearInterval(t);
  }, []);
  if (now === null) return <div className="h-[104px] border-b border-white/[.05] bg-[#08100b]" />;
  const mine = hydrated ? state.drops.slice(0, 4).map((d) => ({ key: d.uid, player: tx("You"), bot: false, skin: skinById.get(d.skinId)!, caseItem: caseById.get(d.caseId) })) : [];
  const bots = recentBotActivity(now, 24).map((e) => ({ key: e.key, player: e.player, bot: true, skin: e.skin, caseItem: e.caseItem }));
  let feed = [...mine, ...bots].filter((e) => e.skin);
  if (top) feed = feed.filter((e) => e.skin.goldTier || e.skin.rarity === "Covert" || e.skin.rarity === "Classified");
  return (
    <div className="border-b border-white/[.05] bg-[#08100b]">
      <div className="mx-auto flex max-w-[1500px] items-stretch gap-1.5 px-4 py-2 lg:px-6">
        <div className="flex w-[92px] shrink-0 flex-col justify-center gap-1.5 pr-1">
          <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[.12em]"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e8ad3e] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#e8ad3e]" /></span>{tx("Live")}</div>
          <div className="flex rounded-md bg-white/[.05] p-0.5 text-[10px] font-bold uppercase">
            <button type="button" onClick={() => setTop(false)} aria-pressed={!top} className={`flex-1 rounded px-1 py-0.5 ${!top ? "bg-[#e8ad3e] text-[#1a1306]" : "text-white/50"}`}>{tx("All")}</button>
            <button type="button" onClick={() => setTop(true)} aria-pressed={top} className={`flex-1 rounded px-1 py-0.5 ${top ? "bg-[#e8ad3e] text-[#1a1306]" : "text-white/50"}`}>{tx("Top")}</button>
          </div>
          <span className="text-[9px] font-bold uppercase tracking-wider text-amber-200/50" title={tx("Bot drops are simulated by SKINOVA, not real players")}>{tx("Sim bots")}</span>
        </div>
        <div className="flex min-w-0 flex-1 gap-1.5 overflow-hidden [mask-image:linear-gradient(90deg,#000_92%,transparent)]">
          {feed.map((e) => {
            const color = e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity);
            return (
              <Link key={e.key} href={e.caseItem ? `/case/${e.caseItem.id}` : "/"} className="drop-card group relative h-[88px] w-[104px] shrink-0 overflow-hidden rounded-lg border border-white/[.05] bg-[#111c15]" style={{ ["--rc" as string]: color }} title={`${e.player}${e.bot ? " (sim bot)" : ""} · ${e.skin.weapon} | ${e.skin.name} · ${e.caseItem?.name ?? ""}`}>
                <span className="absolute inset-0" style={{ background: `linear-gradient(0deg, ${color}55, transparent 70%)` }} />
                <span className="absolute inset-x-0 bottom-0 h-[2px]" style={{ background: color }} />
                <div className="relative flex h-full flex-col items-center px-1.5 pt-1 transition duration-200 group-hover:opacity-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                  <img src={e.skin.image} alt={`${e.skin.weapon} | ${e.skin.name}`} className="h-12 w-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,.6)]" />
                  <div className="w-full truncate text-center text-[10px] font-semibold text-white/85">{e.skin.name}</div>
                  <div className="w-full truncate text-center text-[9px] text-white/45">{e.skin.weapon}</div>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#111c15]/90 px-1.5 text-center opacity-0 transition duration-200 group-hover:opacity-100">
                  {e.caseItem && /* eslint-disable-next-line @next/next/no-img-element -- local case art */ <img src={e.caseItem.image} alt="" className="h-9 w-auto object-contain" />}
                  <div className="w-full truncate text-[10px] font-bold">{e.player}</div>
                  <div className={`text-[9px] font-bold uppercase ${e.bot ? "text-amber-200/70" : "text-[#e8ad3e]"}`}>{e.bot ? tx("sim bot") : tx("you")}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Toasts() {
  const tx = useT();
  const { toasts, dismissToast } = useDemo();
  return (
    <div className="pointer-events-none fixed bottom-20 right-3 z-[70] flex w-[min(360px,calc(100%-1.5rem))] flex-col gap-2 lg:bottom-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className={`pointer-events-auto flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm shadow-xl backdrop-blur ${t.tone === "reward" ? "border-[#e8ad3e]/30 bg-[#231a0b]/95" : "border-white/10 bg-[#1b1d28]/95"}`}>
            <span className="flex-1">{tx(t.text)}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label={tx("Dismiss")} className="text-white/40 hover:text-white"><X size={15} /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const footerLinks: [string, [string, string][]][] = [
  ["Play", [["/", "Cases"], ["/battles", "Battles"], ["/upgrade", "Upgrade"], ["/arcade", "Arcade"], ["/compare", "Compare cases"]]],
  ["Community", [["/ranking", "Ranking"], ["/pass", "Battle pass"], ["/wheel", "Prize wheels"], ["/rewards", "Rewards"], ["/collection", "Collection"], ["/account", "Account"]]],
  ["Company", [["/how-it-works", "How it works"], ["/privacy", "Privacy policy"], ["/terms", "Terms of use"]]]
];

export function SiteFooter() {
  const tx = useT();
  return (
    <footer className="relative mt-16 border-t border-[#e8ad3e]/10 bg-[#07100a]/95 pb-20 lg:pb-0">
      <div className="mx-auto grid max-w-[1500px] gap-8 px-4 pt-10 lg:grid-cols-[1.3fr_2fr] lg:px-6">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-sm text-white/50">{tx("The free CS2 case simulator with public odds. Open, upgrade and battle with demo dollars — no deposits, no real money.")}</p>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-wider text-white/45">
            {["Public odds", "No real money", "Bots labelled"].map((b) => <span key={b} className="rounded-md border border-white/10 px-2 py-1">{tx(b)}</span>)}
          </div>
          <LangSwitch className="h-8 w-fit" />
        </div>
        <nav className="grid grid-cols-2 gap-6 sm:grid-cols-3" aria-label={tx("Footer")}>
          {footerLinks.map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-3 text-xs font-black uppercase tracking-[.16em] text-white/70">{tx(title)}</h3>
              <ul className="space-y-2 text-sm">
                {links.map(([href, label]) => <li key={href}><Link href={href} className="text-white/50 transition hover:text-[#e8ad3e]">{tx(label)}</Link></li>)}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mx-auto mt-8 max-w-[1500px] border-t border-white/[.06] px-4 py-6 text-xs text-white/40 lg:px-6">
        <div className="space-y-2">
          <p><strong className="text-white/70">{tx("SKINOVA is an independent CS2 collection simulator and is not affiliated with, endorsed by or connected to Valve.")}</strong>{tx(" CS2 names, item renders and case art belong to their owners; images come from the community CSGO-API catalogue.")}</p>
          <p>{tx("The dollar balance, cases and drops are a free demo with no real value. They cannot be bought, withdrawn, traded, transferred or sent to Steam. Every case shows its exact odds before opening and returns less than its price on average — a higher price is not a better deal. Dollar amounts are approximate market references from a fixed public snapshot, shown for information only; SKINOVA never buys or sells items for money. Rankings, live feeds and battle opponents include simulated bots, always tagged “sim bot”.")}</p>
          <p className="pt-2 text-white/30">© {new Date().getFullYear()} SKINOVA · {tx("Independent project")}</p>
        </div>
      </div>
    </footer>
  );
}
