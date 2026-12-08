"use client";

// Online case battles: lobby, creation, rooms (waiting → ready → live → finished), invites, spectators,
// history, stats and the weekly ranking. Rounds are rolled by the server; every screen replays them on the
// server's clock, so players and spectators see the same round at the same time.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Bot, Check, Clock, Copy, Crown, Eye, Globe2, History, Lock, LogIn, Minus, Plus, RotateCcw, Search, Share2, Skull, Swords, Trash2, Trophy, Users, Wifi, WifiOff, X } from "lucide-react";
import { useAccount } from "@/components/account";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { GOLD } from "@/components/drop-card";
import { confetti, sfx } from "@/components/fx";
import { useT } from "@/components/i18n";
import { BotBadge, rarityColor } from "@/components/price";
import { QuestBoard } from "@/components/quest-board";
import { STRIP_LENGTH, VerticalReel, WINNER_INDEX, randomStop } from "@/components/roulette";
import { cases } from "@/lib/data/catalog";
import { formatMoney } from "@/lib/economy";
import { cachedPools, rollDrop, tierOf, tierRank, type CaseRoll } from "@/lib/odds";
import {
  BATTLE_MAX_ONLINE_ROUNDS, OPEN_BATTLE_TTL_MS, battleLink, onlineApi, prizeItems, roundWinners, seatsOf, spinMs,
  type BattleFormat, type BattleStats, type BattleStatus, type BattleView, type HistoryBattle, type LobbyBattle, type OnlineMode, type Ranking
} from "@/lib/online-battles";
import { RpcError } from "@/lib/supabase";

const TEAM_COLORS = ["#e8ad3e", "#4e9dff"];
const SEAT_COLORS: Record<BattleFormat, string[]> = { "1v1": ["#e8ad3e", "#4e9dff"], "2v2": ["#e8ad3e", "#f5cf80", "#4e9dff", "#8fc1ff"] };
const STATUS: Record<BattleStatus, { label: string; color: string }> = {
  waiting: { label: "Waiting for players", color: "#e8ad3e" },
  ready: { label: "Ready", color: "#3fd18c" },
  live: { label: "Live", color: "#ff4d6d" },
  finished: { label: "Finished", color: "#9fb3a6" },
  cancelled: { label: "Cancelled", color: "#9fb3a6" }
};
const CANCEL_REASON: Record<string, string> = {
  expired: "Nobody filled the seats within 15 minutes, so the battle was cancelled.",
  host_left: "The host disconnected before the start, so the battle was cancelled.",
  host_cancelled: "The host cancelled the battle."
};

const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again in a moment.");
/** Demo-dollar result with its sign in front: +$1.20 / −$3.90. */
const signed = (cents: number) => `${cents >= 0 ? "+" : "−"}${formatMoney(Math.abs(cents))}`;
const teamName = (team: number) => (team === 0 ? "Team gold" : "Team blue");

function useTicker(everyMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), everyMs); return () => window.clearInterval(t); }, [everyMs]);
  return now;
}

function useToken() {
  const { user, session, ready } = useAccount();
  const token = useCallback(async () => (await session())?.accessToken, [session]);
  return { user, token, ready };
}

function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatMoney(v));
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: "easeOut" }); return () => c.stop(); }, [value, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

function StatusChip({ status, className = "" }: { status: BattleStatus; className?: string }) {
  const tx = useT();
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${className}`} style={{ background: `${s.color}22`, color: s.color }}>
      {(status === "live" || status === "waiting") && <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: s.color }} />}
      {tx(s.label)}
    </span>
  );
}

function ModeTag({ mode, format }: { mode: OnlineMode; format: BattleFormat }) {
  const tx = useT();
  return (
    <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wide">
      {mode === "crazy" ? <Skull size={14} className="text-[#ff4d6d]" /> : <Swords size={14} className="text-[#e8ad3e]" />}
      {format} · {mode === "crazy" ? tx("Crazy") : tx("Classic")}
    </span>
  );
}

function CaseStrip({ ids, max = 6, size = "h-9 w-9" }: { ids: string[]; max?: number; size?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1 overflow-hidden">
      {ids.slice(0, max).map((id, i) => {
        const c = caseById.get(id);
        // eslint-disable-next-line @next/next/no-img-element -- local case art
        return c ? <img key={i} src={c.image} alt={c.name} title={c.name} className={`${size} shrink-0 rounded object-contain`} /> : null;
      })}
      {ids.length > max && <span className="shrink-0 text-xs font-bold text-white/45">+{ids.length - max}</span>}
    </span>
  );
}

/** Copies a link, or opens the phone's share sheet when there is one. Counts for the share mission. */
function useShare() {
  const { trackShare } = useDemo();
  const [done, setDone] = useState<string | null>(null);
  const run = useCallback(async (id: string, url: string, text?: string, native = false) => {
    let ok = false;
    if (native && typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title: "SKINOVA", text, url }); ok = true; } catch { /* closed */ }
    } else {
      try { await navigator.clipboard.writeText(text ? `${text} ${url}` : url); ok = true; } catch { /* no clipboard */ }
    }
    if (ok) { trackShare(); setDone(id); window.setTimeout(() => setDone((d) => (d === id ? null : d)), 2000); }
  }, [trackShare]);
  return { run, done };
}

// ---------- tabs shared with the bots page ----------
export function BattleModeTabs({ active }: { active: "online" | "bots" }) {
  const tx = useT();
  const tabs = [
    { id: "online", href: "/battles/online", icon: Globe2, title: "Online", note: "Real players · server rounds" },
    { id: "bots", href: "/battles", icon: Bot, title: "Against bots", note: "Solo · simulated opponents" }
  ] as const;
  return (
    <nav aria-label={tx("Battle type")} className="grid grid-cols-2 gap-2 sm:max-w-xl">
      {tabs.map(({ id, href, icon: Icon, title, note }) => (
        <Link key={id} href={href} aria-current={active === id ? "page" : undefined} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition ${active === id ? "border-[#e8ad3e]/70 bg-[#e8ad3e]/10" : "border-white/[.08] bg-black/20 hover:border-white/25"}`}>
          <Icon size={20} className={active === id ? "text-[#e8ad3e]" : "text-white/50"} />
          <span className="min-w-0">
            <span className="block text-sm font-black uppercase tracking-wide">{tx(title)}</span>
            <span className="block truncate text-[11px] text-white/45">{tx(note)}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}

// ---------- page ----------
export function OnlineBattles() {
  const params = useSearchParams();
  const code = params.get("b");
  return (
    <div className="space-y-5">
      <BattleModeTabs active="online" />
      {code ? <BattleRoom key={code} code={code.toUpperCase()} joinKey={params.get("k")} viewKey={params.get("v")} /> : <OnlineHub />}
    </div>
  );
}

function NotSwitchedOn() {
  const tx = useT();
  return (
    <div className="rounded-2xl border border-amber-300/30 bg-amber-300/[.06] p-4 text-sm text-amber-100/90">
      <p className="font-bold">{tx("Online battles are not switched on yet.")}</p>
      <p className="mt-1 text-amber-100/70">{tx("The site owner still has to install the battle server (supabase/battles.sql). Battles against bots work meanwhile.")}</p>
    </div>
  );
}

function SignInBanner() {
  const tx = useT();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-[#0f1913] p-3 text-sm">
      <LogIn size={18} className="text-[#e8ad3e]" />
      <p className="min-w-0 flex-1 text-white/70">{tx("Sign in to create or join online battles. You can watch public battles without an account.")}</p>
      <Link href="/account" className="rounded-lg bg-[#e8ad3e] px-3 py-1.5 text-xs font-black uppercase text-[#1a1306] hover:bg-[#f2c264]">{tx("Sign in")}</Link>
    </div>
  );
}

function OnlineHub() {
  const tx = useT();
  const { user, token } = useToken();
  const [lobby, setLobby] = useState<LobbyBattle[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "open" | "live" | "done">("all");

  const load = useCallback(async () => {
    try { setLobby(await onlineApi.lobby(await token())); setError(null); setMissing(false); }
    catch (e) { if (e instanceof RpcError && e.missing) setMissing(true); else setError(errText(e)); }
  }, [token]);
  useEffect(() => { void load(); const t = window.setInterval(load, 5000); return () => window.clearInterval(t); }, [load]);

  const shown = (lobby ?? []).filter((b) => filter === "all" || (filter === "open" ? b.status === "waiting" : filter === "live" ? b.status === "live" || b.status === "ready" : b.status === "finished"));
  const filters = [["all", "All"], ["open", "Open seats"], ["live", "Live"], ["done", "Finished battles"]] as const;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display flex items-center gap-2 text-4xl font-black sm:text-5xl"><Globe2 className="text-[#e8ad3e]" size={34} />{tx("Online battles")}</h1>
        <p className="mt-1 max-w-3xl text-sm text-white/55">{tx("Play against real people: everyone opens the same cases each round and the highest total takes the items. The server rolls every round, so no browser can change a result. Demo dollars only — nothing can be bought or withdrawn.")}</p>
      </div>
      {missing && <NotSwitchedOn />}
      {!user && !missing && <SignInBanner />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="lobby-title" className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3fd18c] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#3fd18c]" /></span>
            <h2 id="lobby-title" className="text-sm font-black uppercase tracking-[.12em]">{tx("Public battles")}</h2>
            <div className="ml-auto flex gap-1" role="tablist" aria-label={tx("Filter battles")}>
              {filters.map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)} className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase ${filter === id ? "bg-white/10 text-white" : "text-white/45 hover:text-white"}`}>{tx(label)}</button>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-300">{tx(error)}</p>}
          <div className="space-y-1.5">
            {lobby === null && !missing && Array.from({ length: 3 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-white/[.03]" />)}
            {lobby !== null && shown.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-white/45">{filter === "open" || filter === "all" ? tx("No open battles right now. Create one and share the link!") : tx("Nothing here right now.")}</p>
            )}
            {shown.map((b) => <LobbyRow key={b.code} b={b} />)}
          </div>
        </section>
        <CreateBattle disabled={missing} />
      </div>

      <QuestBoard battleOnly title="Battle missions" />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <MyBattles />
        <WeeklyRanking />
      </div>
      <p className="text-[11px] leading-relaxed text-white/40">{tx("Each case uses its published odds. Rounds are rolled on the server when the last seat is filled and revealed on a shared clock; a probability is not a guarantee of any result. Bots in online battles are added only by the host to fill empty seats and are always labelled. Demo dollars are fictional and have no cash value.")}</p>
    </div>
  );
}

function LobbyRow({ b }: { b: LobbyBattle }) {
  const tx = useT();
  const filled = b.seats.length;
  const mine = b.seats.some((s) => s.me);
  const open = b.status === "waiting";
  return (
    <Link href={`/battles/online?b=${b.code}`} className="group flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-white/[.06] bg-[#0f1913] px-3 py-2.5 transition hover:border-white/20">
      <div className="flex w-[8.5rem] shrink-0 flex-col gap-1">
        <StatusChip status={b.status} className="self-start" />
        <ModeTag mode={b.mode} format={b.format} />
      </div>
      <div className="order-last flex min-w-0 basis-full items-center gap-2 sm:order-none sm:basis-0 sm:flex-1">
        <CaseStrip ids={b.cases} />
      </div>
      <div className="flex items-center gap-1" title={b.seats.map((s) => s.name).join(", ")}>
        {Array.from({ length: b.size }, (_, i) => {
          const s = b.seats.find((x) => x.seat === i);
          return <span key={i} className={`grid h-6 w-6 place-items-center rounded-md text-[10px] font-black ${s ? (s.bot ? "bg-amber-300/15 text-amber-200" : "text-[#1a1306]") : "border border-dashed border-white/20 text-white/30"}`} style={s && !s.bot ? { background: SEAT_COLORS[b.format][i] } : undefined}>{s ? (s.bot ? <Bot size={12} /> : s.name.slice(0, 1).toUpperCase()) : "+"}</span>;
        })}
        <span className="ml-1 text-xs tabular-nums text-white/45">{filled}/{b.size}</span>
      </div>
      <div className="ml-auto text-right sm:ml-0">
        <div className="text-sm font-black tabular-nums">{formatMoney(b.cost)}</div>
        <div className="text-[10px] uppercase text-white/40">{b.status === "finished" && b.pot !== null ? tx("pot {0}", [formatMoney(b.pot)]) : tx("{0} rounds", [b.cases.length])}</div>
      </div>
      <span className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black uppercase ${open && !mine ? "bg-[#e8ad3e] text-[#1a1306] group-hover:bg-[#f2c264]" : "border border-white/15 group-hover:border-[#e8ad3e]/60"}`}>
        {mine ? tx("Open") : open ? tx("Join") : <><Eye size={13} />{tx(" Watch")}</>}
      </span>
    </Link>
  );
}

// ---------- create ----------
function CreateBattle({ disabled }: { disabled: boolean }) {
  const tx = useT();
  const router = useRouter();
  const { user, token } = useToken();
  const { state, hydrated, onlinePay } = useDemo();
  const [format, setFormat] = useState<BattleFormat>("1v1");
  const [mode, setMode] = useState<OnlineMode>("classic");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cost = picked.reduce((a, id) => a + (caseById.get(id)?.coinCost ?? 0), 0);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...cases].filter((c) => !q || c.name.toLowerCase().includes(q)).sort((a, b) => a.coinCost - b.coinCost);
  }, [query]);
  const count = (id: string) => picked.filter((x) => x === id).length;
  const add = (id: string) => { if (picked.length < BATTLE_MAX_ONLINE_ROUNDS) { sfx.click(); setPicked([...picked, id]); } };
  const remove = (id: string) => { const i = picked.lastIndexOf(id); if (i >= 0) setPicked(picked.filter((_, j) => j !== i)); };

  const create = async () => {
    setError(null);
    if (!user) { router.push("/account"); return; }
    if (state.coins < cost) { setError("Not enough demo balance."); return; }
    setBusy(true);
    try {
      const t = await token();
      if (!t) throw new Error("Your session has expired. Sign in again.");
      const v = await onlineApi.create(t, format, mode, visibility, picked);
      const payErr = onlinePay(v.code, v.cost, undefined, user.id);
      if (payErr) { await onlineApi.leave(t, v.code); throw new Error(payErr); }
      router.push(`/battles/online?b=${v.code}`);
    } catch (e) { setError(errText(e)); setBusy(false); }
  };

  const opt = <V extends string>(value: V, current: V, set: (v: V) => void, label: string, note: string, Icon: typeof Swords, color = "#e8ad3e") => (
    <button type="button" onClick={() => set(value)} aria-pressed={current === value} className={`rounded-xl border p-2.5 text-left transition ${current === value ? "bg-white/[.05]" : "border-white/[.07] hover:border-white/20"}`} style={current === value ? { borderColor: color } : undefined}>
      <span className="flex items-center gap-1.5 text-sm font-black uppercase"><Icon size={15} style={{ color }} />{tx(label)}</span>
      <span className="mt-0.5 block text-[11px] leading-snug text-white/45">{tx(note)}</span>
    </button>
  );

  return (
    <section aria-labelledby="create-title" className="space-y-3 rounded-2xl border border-white/[.07] bg-[#0f1913] p-4 xl:sticky xl:top-20 xl:self-start">
      <h2 id="create-title" className="flex items-center gap-2 text-sm font-black uppercase tracking-[.1em]"><Plus size={16} className="text-[#e8ad3e]" />{tx("Create a battle")}</h2>
      <div className="grid grid-cols-2 gap-2">
        {opt("1v1", format, setFormat, "1 vs 1", "Two players, winner takes all", Users)}
        {opt("2v2", format, setFormat, "2 vs 2", "Teams of two, team total decides", Users, "#4e9dff")}
        {opt("classic", mode, setMode, "Classic", "Highest total wins", Swords)}
        {opt("crazy", mode, setMode, "Crazy", "Lowest total wins", Skull, "#ff4d6d")}
        {opt("public", visibility, setVisibility, "Public", "Listed in the lobby", Globe2, "#3fd18c")}
        {opt("private", visibility, setVisibility, "Private", "Invite link only", Lock, "#b98cff")}
      </div>
      <div>
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-xs font-black uppercase tracking-wide">{tx("Rounds")}</span>
          <span className="text-xs tabular-nums text-white/45">{picked.length}/{BATTLE_MAX_ONLINE_ROUNDS}</span>
          {picked.length > 0 && <button type="button" onClick={() => setPicked([])} className="ml-auto flex items-center gap-1 text-[11px] text-white/45 hover:text-white"><Trash2 size={12} />{tx(" Clear")}</button>}
        </div>
        {picked.length === 0 ? <p className="rounded-lg border border-dashed border-white/10 py-3 text-center text-xs text-white/45">{tx("Add cases below: each one is a round")}</p> : (
          <ol className="flex flex-wrap gap-1">
            {picked.map((id, i) => (
              <li key={i}>
                <button type="button" onClick={() => setPicked(picked.filter((_, j) => j !== i))} title={tx("Remove")} className="group relative block rounded-lg border border-white/[.07] bg-black/25 p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                  <img src={caseById.get(id)!.image} alt={caseById.get(id)!.name} className="h-9 w-9 object-contain" />
                  <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/70 opacity-0 transition group-hover:opacity-100"><X size={13} /></span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      <label className="relative block">
        <span className="sr-only">{tx("Search cases")}</span>
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx("Search cases…")} className="field w-full py-2 pl-8" />
      </label>
      <div className="grid max-h-72 grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-4">
        {list.map((c) => {
          const n = count(c.id);
          return (
            <div key={c.id} className={`relative rounded-lg border p-1.5 text-center ${n ? "border-[#e8ad3e]/60 bg-[#e8ad3e]/[.06]" : "border-white/[.06] bg-black/20"}`}>
              {n > 0 && <span className="absolute right-1 top-1 rounded bg-[#e8ad3e] px-1 text-[10px] font-black text-[#1a1306]">×{n}</span>}
              <button type="button" onClick={() => add(c.id)} className="block w-full" aria-label={tx("Add {0}", [c.name])}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                <img src={c.image} alt="" className="mx-auto h-12 w-auto max-w-full object-contain" />
                <span className="block truncate text-[10px] font-bold uppercase">{c.name}</span>
              </button>
              <div className="mt-1 flex items-center justify-between">
                <button type="button" onClick={() => remove(c.id)} disabled={!n} aria-label={tx("Remove one {0}", [c.name])} className="grid h-5 w-5 place-items-center rounded bg-white/[.06] disabled:opacity-30"><Minus size={11} /></button>
                <span className="text-[10px] font-black tabular-nums text-[#f5cf80]">{formatMoney(c.coinCost)}</span>
                <button type="button" onClick={() => add(c.id)} disabled={picked.length >= BATTLE_MAX_ONLINE_ROUNDS} aria-label={tx("Add one {0}", [c.name])} className="grid h-5 w-5 place-items-center rounded bg-white/[.06] disabled:opacity-30"><Plus size={11} /></button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="space-y-1 rounded-xl bg-black/25 p-3 text-sm">
        <div className="flex justify-between"><span className="text-white/55">{tx("Entry per player")}</span><span className="font-black tabular-nums">{formatMoney(cost)}</span></div>
        <div className="flex justify-between"><span className="text-white/55">{tx("Players")}</span><span className="font-bold">{seatsOf(format)}</span></div>
        <div className="flex justify-between"><span className="text-white/55">{tx("Pot (avg.)")}</span><span className="font-bold text-white/75">{tx("about {0}× your entry", [seatsOf(format)])}</span></div>
        <div className="flex justify-between"><span className="text-white/55">{tx("Balance")}</span><span className="font-bold tabular-nums">{hydrated ? formatMoney(state.coins) : "—"}</span></div>
      </div>
      <button type="button" onClick={create} disabled={disabled || busy || picked.length === 0 || (!!user && hydrated && state.coins < cost)} className="w-full rounded-xl bg-[#e8ad3e] px-4 py-3 text-sm font-black uppercase tracking-[.06em] text-[#1a1306] shadow-[0_10px_30px_-10px_rgba(232,173,62,.8)] hover:bg-[#f2c264] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
        {!user ? tx("Sign in to create") : busy ? tx("Creating…") : tx("Create battle · {0}", [formatMoney(cost)])}
      </button>
      {error && <p className="text-sm text-red-300">{tx(error)}</p>}
      <p className="text-[11px] leading-snug text-white/40">{tx("Your entry is paid when the battle is created and refunded if it is cancelled or you leave before it starts.")}</p>
    </section>
  );
}

// ---------- room ----------
function BattleRoom({ code, joinKey, viewKey }: { code: string; joinKey: string | null; viewKey: string | null }) {
  const tx = useT();
  const router = useRouter();
  const { user, token, ready } = useToken();
  const { state, hydrated, onlinePay, onlineSettle } = useDemo();
  const [v, setV] = useState<BattleView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const offset = useRef(0);
  const vRef = useRef<BattleView | null>(null);
  const settle = useRef(onlineSettle);
  settle.current = onlineSettle;
  const key = joinKey ?? viewKey;

  const apply = useCallback((view: BattleView, t0: number) => {
    offset.current = Date.parse(view.server_now) - (t0 + Date.now()) / 2;
    vRef.current = view;
    setV(view);
  }, []);

  const load = useCallback(async () => {
    const t0 = Date.now();
    try {
      const t = await token();
      const view = await onlineApi.view(code, key, t);
      apply(view, t0);
      setError(null);
      if (t && user) settle.current(view, user.id);
    } catch (e) {
      if (e instanceof RpcError && e.missing) setMissing(true); else setError(errText(e));
    }
  }, [code, key, token, user, apply]);

  useEffect(() => {
    if (!ready) return;
    let stop = false;
    let timer = 0;
    const tick = async () => {
      await load();
      if (stop) return;
      const st = vRef.current?.status;
      if (st === "finished" || st === "cancelled") return;
      timer = window.setTimeout(tick, st === "live" || st === "ready" ? 1000 : 2500);
    };
    void tick();
    return () => { stop = true; window.clearTimeout(timer); };
  }, [load, ready]);

  const act = async (fn: (t: string) => Promise<void>) => {
    setError(null);
    if (!user) { router.push("/account"); return; }
    setBusy(true);
    try {
      const t = await token();
      if (!t) throw new Error("Your session has expired. Sign in again.");
      await fn(t);
    } catch (e) { setError(errText(e)); }
    setBusy(false);
  };

  const join = (team?: number) => act(async (t) => {
    if (v && state.coins < v.cost) throw new Error("Not enough demo balance.");
    const t0 = Date.now();
    const nv = await onlineApi.join(t, code, joinKey, team ?? null);
    if (nv.you !== null && user) {
      const payErr = onlinePay(code, nv.cost, joinKey ?? undefined, user.id);
      if (payErr) { await onlineApi.leave(t, code); throw new Error(payErr); }
    }
    apply(nv, t0);
    sfx.click();
  });
  const leave = () => act(async (t) => { await onlineApi.leave(t, code); await load(); });
  const fillBots = () => act(async (t) => { const t0 = Date.now(); apply(await onlineApi.fillBots(t, code), t0); await load(); });
  const rematch = () => act(async (t) => {
    if (!v || !user) return;
    if (state.coins < v.cost) throw new Error("Not enough demo balance.");
    const nv = await onlineApi.create(t, v.format, v.mode, v.visibility, v.cases);
    const payErr = onlinePay(nv.code, nv.cost, undefined, user.id);
    if (payErr) { await onlineApi.leave(t, nv.code); throw new Error(payErr); }
    router.push(`/battles/online?b=${nv.code}`);
  });

  if (missing) return <NotSwitchedOn />;
  if (!v) {
    return error ? (
      <div className="rounded-2xl border border-white/[.08] bg-[#0f1913] p-6 text-center">
        <p className="text-white/80">{tx(error)}</p>
        <Link href="/battles/online" className="mt-3 inline-block rounded-lg border border-white/15 px-4 py-2 text-sm font-bold hover:border-white/35">{tx("Back to the lobby")}</Link>
      </div>
    ) : <div className="h-96 animate-pulse rounded-2xl bg-white/[.03]" />;
  }

  const canJoin = v.status === "waiting" && v.you === null && (v.visibility === "public" || !!v.keys?.join);
  const started = v.status === "live" || v.status === "finished" || v.status === "ready";
  return (
    <div className="space-y-3">
      <RoomHeader v={v} />
      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">{tx(error)}</p>}
      {v.status === "cancelled" && (
        <div className="rounded-2xl border border-white/[.08] bg-[#0f1913] p-5 text-center">
          <X className="mx-auto text-white/50" />
          <p className="mt-1 font-bold">{tx(CANCEL_REASON[v.cancel_reason ?? ""] ?? "This battle was cancelled.")}</p>
          <p className="mt-1 text-sm text-white/55">{tx("Entries paid for it are refunded to each player's demo balance.")}</p>
          <Link href="/battles/online" className="mt-3 inline-block rounded-lg border border-white/15 px-4 py-2 text-sm font-bold hover:border-white/35">{tx("Back to the lobby")}</Link>
        </div>
      )}
      {(v.status === "waiting") && <WaitingRoom v={v} canJoin={canJoin} busy={busy} signedIn={!!user} balanceOk={!hydrated || state.coins >= v.cost} onJoin={join} onLeave={leave} onFillBots={fillBots} />}
      {v.status === "finished" && <BattleSummary v={v} busy={busy} onRematch={v.you !== null ? rematch : undefined} />}
      {started && <ClockArena v={v} offset={offset.current} />}
      {v.status !== "cancelled" && <SharePanel v={v} />}
      {v.you === null && v.status !== "cancelled" && (
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-white/45"><Eye size={13} />{tx("You are watching as a spectator: you can see everything but cannot change anything.")}</p>
      )}
    </div>
  );
}

function RoomHeader({ v }: { v: BattleView }) {
  const tx = useT();
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[.07] bg-[#0f1913]">
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(600px 200px at 50% 0%, ${v.mode === "crazy" ? "#ff4d6d" : "#e8ad3e"}1f, transparent 70%)` }} />
      <div className="relative flex flex-wrap items-center gap-3 p-3 md:p-4">
        <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: v.mode === "crazy" ? "#ff4d6d22" : "#e8ad3e22" }}>{v.mode === "crazy" ? <Skull className="text-[#ff4d6d]" /> : <Swords className="text-[#e8ad3e]" />}</span>
        <div className="min-w-0">
          <div className="display flex flex-wrap items-center gap-2 text-2xl font-black leading-none">
            {v.mode === "crazy" ? tx("Crazy battle") : tx("Case battle")} · {v.format}
            <StatusChip status={v.status} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/45">
            <span className="font-mono font-bold tracking-wider text-white/70">#{v.code}</span>
            <span>{v.visibility === "private" ? <><Lock size={11} className="mr-0.5 inline" />{tx("Private")}</> : <><Globe2 size={11} className="mr-0.5 inline" />{tx("Public")}</>}</span>
            <span>{v.mode === "crazy" ? tx("Lowest total wins") : tx("Highest total wins")}</span>
          </div>
        </div>
        <div className="ml-auto grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-black/30 px-3 py-1.5"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{tx("Rounds")}</div><div className="text-lg font-black tabular-nums">{v.cases.length}</div></div>
          <div className="rounded-lg bg-black/30 px-3 py-1.5"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{tx("Entry")}</div><div className="text-lg font-black tabular-nums">{formatMoney(v.cost)}</div></div>
          <div className="rounded-lg bg-black/30 px-3 py-1.5"><div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{tx("Players")}</div><div className="text-lg font-black tabular-nums">{v.seats.length}/{seatsOf(v.format)}</div></div>
        </div>
      </div>
      <div className="relative flex gap-1.5 overflow-x-auto px-3 pb-3 md:px-4" style={{ scrollbarWidth: "none" }}>
        {v.cases.map((id, r) => {
          const c = caseById.get(id);
          return (
            <div key={r} className="relative flex w-[72px] shrink-0 flex-col items-center rounded-xl border border-white/[.06] bg-black/20 px-1 pb-1 pt-1.5">
              <span className="absolute left-1.5 top-1 text-[9px] font-black text-white/35">{r + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
              {c && <img src={c.image} alt={c.name} className="h-9 w-auto object-contain" />}
              <div className="w-full truncate text-center text-[9px] font-bold uppercase text-white/60">{c?.name ?? id}</div>
              <div className="text-[9px] font-black tabular-nums text-[#f5cf80]">{c ? formatMoney(c.coinCost) : ""}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SeatCard({ v, seat, color }: { v: BattleView; seat: BattleView["seats"][number]; color: string }) {
  const tx = useT();
  return (
    <div className="flex items-center gap-2.5 rounded-xl border bg-black/25 p-2.5" style={{ borderColor: `${color}55` }}>
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl text-base font-black" style={{ background: `${color}22`, color, boxShadow: `inset 0 0 0 1px ${color}66` }}>
        {seat.bot ? <Bot size={18} /> : seat.name.slice(0, 1).toUpperCase()}
        {seat.host && <Crown size={13} className="absolute -top-2 left-1/2 -translate-x-1/2 text-[#ffd23f]" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-bold">{seat.me ? tx("{0} (you)", [seat.name]) : seat.name}</span>
          {seat.bot && <BotBadge />}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-white/45">
          {seat.bot ? tx("Added by the host") : seat.online ? <><Wifi size={11} className="text-[#3fd18c]" />{tx(" Connected")}</> : <><WifiOff size={11} className="text-amber-300" />{tx(" Reconnecting…")}</>}
          {seat.host && <span>· {tx("Host")}</span>}
          {v.format === "2v2" && <span>· {tx(teamName(seat.team))}</span>}
        </div>
      </div>
    </div>
  );
}

function WaitingRoom({ v, canJoin, busy, signedIn, balanceOk, onJoin, onLeave, onFillBots }: {
  v: BattleView; canJoin: boolean; busy: boolean; signedIn: boolean; balanceOk: boolean;
  onJoin: (team?: number) => void; onLeave: () => void; onFillBots: () => void;
}) {
  const tx = useT();
  const now = useTicker(1000);
  const left = Math.max(0, Date.parse(v.created_at) + OPEN_BATTLE_TTL_MS - (now + 0));
  const n = seatsOf(v.format);
  const teams = [0, 1].map((t) => Array.from({ length: n }, (_, i) => i).filter((i) => (v.format === "2v2" ? Math.floor(i / 2) : i) === t));
  return (
    <section className="space-y-3 rounded-2xl border border-white/[.07] bg-[#0f1913] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Clock size={16} className="text-[#e8ad3e]" />
        <h2 className="text-sm font-black uppercase tracking-[.1em]">{tx("Waiting for players")} · {v.seats.length}/{n}</h2>
        <span className="ml-auto text-xs tabular-nums text-white/45">{tx("Cancelled automatically in {0} if not full", [`${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`])}</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        {teams.map((seats, t) => (
          <div key={t} className={`space-y-2 ${t === 1 ? "col-start-3" : ""}`}>
            {v.format === "2v2" && <div className="text-[11px] font-black uppercase tracking-wide" style={{ color: TEAM_COLORS[t] }}>{tx(teamName(t))}</div>}
            {seats.map((i) => {
              const seat = v.seats.find((s) => s.seat === i);
              const color = SEAT_COLORS[v.format][i];
              return seat ? <SeatCard key={i} v={v} seat={seat} color={color} /> : (
                <div key={i} className="flex min-h-[62px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 p-2 text-center">
                  <span className="text-xs text-white/40">{tx("Free seat")}</span>
                  {canJoin && (
                    <button type="button" onClick={() => onJoin(v.format === "2v2" ? t : undefined)} disabled={busy || (signedIn && !balanceOk)} className="rounded-lg bg-[#e8ad3e] px-3 py-1.5 text-xs font-black uppercase text-[#1a1306] hover:bg-[#f2c264] disabled:opacity-40">
                      {signedIn ? tx("Join · {0}", [formatMoney(v.cost)]) : tx("Sign in to join")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        <div className="col-start-2 row-start-1 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-xs font-black text-white/60">VS</div>
      </div>
      {canJoin && signedIn && !balanceOk && <p className="text-sm text-amber-200/80">{tx("Not enough demo balance to join.")}</p>}
      {!canJoin && v.you === null && v.visibility === "private" && <p className="text-sm text-white/55">{tx("This is a private battle: you need the invite link to take a seat.")}</p>}
      {v.you !== null && (
        <div className="flex flex-wrap items-center gap-2 border-t border-white/[.06] pt-3">
          {v.is_host && v.seats.length < n && (
            <button type="button" onClick={onFillBots} disabled={busy} className="flex items-center gap-1.5 rounded-lg border border-amber-300/40 px-3 py-2 text-xs font-bold uppercase text-amber-100 hover:bg-amber-300/10 disabled:opacity-40"><Bot size={14} />{tx(" Fill empty seats with bots")}</button>
          )}
          <button type="button" onClick={onLeave} disabled={busy} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-bold uppercase text-white/70 hover:border-white/35 disabled:opacity-40"><X size={14} />{v.is_host ? tx(" Cancel battle (refund)") : tx(" Leave (refund)")}</button>
          <span className="text-[11px] text-white/40">{tx("Players who close the page lose their seat after 90 seconds; if the host is away 2 minutes the battle is cancelled and everyone is refunded.")}</span>
        </div>
      )}
    </section>
  );
}

/** One seat's reel for the current round: it spins only for the time left in the round's spin. */
function SeatReel({ caseId, dropId, remaining, accent, muted, cardH, windowH }: { caseId: string; dropId: string; remaining: number; accent: string; muted: boolean; cardH: number; windowH: number }) {
  const [dur] = useState(() => Math.max(500, remaining));
  const [stop] = useState(randomStop);
  const strip = useMemo(() => {
    const c = caseById.get(caseId);
    const drop = skinById.get(dropId);
    if (!c || !drop) return null;
    const pools = cachedPools(c);
    return Array.from({ length: STRIP_LENGTH }, (_, i): CaseRoll => ({ kind: "item", skin: i === WINNER_INDEX ? drop : rollDrop(pools) }));
  }, [caseId, dropId]);
  if (!strip) return <div className="rounded-xl bg-[#08100b]" style={{ height: windowH }} />;
  return <VerticalReel strip={strip} stop={stop} durationMs={dur} muted={muted} revealWinner showGold accent={accent} cardH={cardH} windowH={windowH} onDone={() => {}} />;
}

function BigDrop({ id, value, win, windowH }: { id: string; value: number; win: boolean; windowH: number }) {
  const s = skinById.get(id);
  const color = s ? (s.goldTier ? GOLD : rarityColor(s)) : "#888";
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid place-items-center rounded-xl text-center" style={{ height: windowH, background: `radial-gradient(circle at 50% 40%, ${color}33, #08100b 70%)`, boxShadow: win ? `inset 0 0 0 2px ${color}` : undefined }}>
      <div className="px-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
        {s && <img src={s.image} alt={`${s.weapon} | ${s.name}`} className="mx-auto h-20 w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,.6)]" />}
        <div className="mt-1 truncate text-[11px] text-white/60">{s ? `${s.weapon} | ${s.name}` : id}</div>
        <div className="text-lg font-black tabular-nums" style={{ color: s?.goldTier ? GOLD : undefined }}>{formatMoney(value)}</div>
        {win && <div className="text-[10px] font-black uppercase tracking-wide text-[#ffd23f]">★ Round</div>}
      </div>
    </motion.div>
  );
}

/** Replays the server's rounds on the shared clock: round r spins from starts_at + r·round_ms. */
function ClockArena({ v, offset }: { v: BattleView; offset: number }) {
  const tx = useT();
  const local = useTicker(v.status === "finished" ? 1000 : 120);
  const now = local + offset;
  const start = Date.parse(v.starts_at!);
  const R = v.cases.length;
  const spin = spinMs(v.round_ms);
  const t = now - start;
  const cur = Math.max(0, Math.min(R, Math.floor(t / v.round_ms)));
  const phase = t - cur * v.round_ms;
  const over = v.status === "finished" || t >= R * v.round_ms;
  const revealed = over ? v.rounds.length : Math.min(v.rounds.length, cur + (phase >= spin ? 1 : 0));
  const n = seatsOf(v.format);
  const viewer = v.you ?? 0;
  const totals = Array.from({ length: n }, (_, s) => v.rounds.slice(0, revealed).reduce((a, r) => a + (r[s]?.[1] ?? 0), 0));
  const teamTotals = [0, 1].map((tm) => totals.reduce((a, x, s) => a + ((v.format === "2v2" ? Math.floor(s / 2) : s) === tm ? x : 0), 0));
  const cardH = n === 4 ? 84 : 100;
  const windowH = n === 4 ? 210 : 250;

  // Sounds and confetti follow the reveal, never ahead of it.
  const lastRevealed = useRef(revealed);
  useEffect(() => {
    if (revealed > lastRevealed.current && revealed > 0) {
      const round = v.rounds[revealed - 1];
      sfx.reveal(Math.max(...round.map(([id]) => { const sk = skinById.get(id); return sk ? tierRank[tierOf(sk) ?? "Mil-Spec"] : 0; })));
      if (round.some(([id]) => skinById.get(id)?.goldTier)) confetti([GOLD, "#fff1a8", "#ffffff"], 70);
    }
    lastRevealed.current = revealed;
  }, [revealed, v.rounds]);

  const countdown = Math.ceil((start - now) / 1000);
  const lead = revealed === 0 ? -1 : teamTotals[0] === teamTotals[1] ? -1 : (v.mode === "crazy" ? teamTotals[0] < teamTotals[1] : teamTotals[0] > teamTotals[1]) ? 0 : 1;
  const sum = teamTotals[0] + teamTotals[1];

  return (
    <section className="space-y-2">
      {/* team bar */}
      <div className="rounded-2xl border border-white/[.07] bg-[#0f1913] p-3">
        <div className="flex items-center justify-between text-sm font-black">
          <span style={{ color: TEAM_COLORS[0] }}>{v.format === "2v2" ? tx(teamName(0)) : v.seats.find((s) => s.seat === 0)?.name} {lead === 0 && <Crown size={13} className="inline text-[#ffd23f]" />}</span>
          <span className="text-xs text-white/45">{countdown > 0 ? tx("Starts in {0}", [countdown]) : over ? tx("All rounds revealed") : tx("Round {0}/{1}", [Math.min(cur + 1, R), R])}</span>
          <span style={{ color: TEAM_COLORS[1] }}>{lead === 1 && <Crown size={13} className="inline text-[#ffd23f]" />} {v.format === "2v2" ? tx(teamName(1)) : v.seats.find((s) => s.seat === 1)?.name}</span>
        </div>
        <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-white/[.06]">
          <motion.div className="h-full" style={{ background: TEAM_COLORS[0] }} animate={{ width: sum ? `${(teamTotals[0] / sum) * 100}%` : "50%" }} />
          <motion.div className="h-full" style={{ background: TEAM_COLORS[1] }} animate={{ width: sum ? `${(teamTotals[1] / sum) * 100}%` : "50%" }} />
        </div>
        <div className="mt-1 flex justify-between text-base font-black tabular-nums"><CountUp value={teamTotals[0]} /><CountUp value={teamTotals[1]} /></div>
      </div>

      {countdown > 0 && (
        <motion.div key={countdown} initial={{ scale: 1.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-2 text-center">
          <div className="display text-6xl font-black text-[#e8ad3e]">{countdown}</div>
          <div className="text-xs uppercase tracking-[.2em] text-white/50">{tx("Battle ready · get set")}</div>
        </motion.div>
      )}

      <div className={`grid gap-2 ${n === 2 ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>
        {Array.from({ length: n }, (_, s) => {
          const seat = v.seats.find((x) => x.seat === s);
          const color = SEAT_COLORS[v.format][s];
          const round = v.rounds[cur];
          const winners = round && cur < R ? roundWinners(round, v.mode) : [];
          const won = over && v.winner_team !== null && seat?.team === v.winner_team;
          const mine = v.rounds.slice(0, revealed).map((r, i) => ({ id: r[s][0], value: r[s][1], round: i, best: roundWinners(r, v.mode).includes(s) })).reverse();
          return (
            <div key={s} className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-[#0f1913] transition ${won ? "border-[#ffd23f]/70 shadow-[0_0_40px_rgba(255,210,63,.18)]" : "border-white/[.07]"} ${over && v.winner_team !== null && !won ? "opacity-60" : ""}`}>
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
              <div className="flex flex-col items-center gap-0.5 px-2 pb-2 pt-3 text-center">
                <div className="flex max-w-full items-center gap-1">
                  <span className="truncate text-sm font-bold">{seat ? (seat.me ? tx("{0} (you)", [seat.name]) : seat.name) : "—"}</span>
                  {seat?.bot && <BotBadge />}
                </div>
                <CountUp value={totals[s]} className={`text-xl font-black tabular-nums ${won ? "text-[#ffd23f]" : ""}`} />
              </div>
              <div className="px-1.5">
                {over ? (
                  <div className="grid h-[88px] place-items-center rounded-xl text-center" style={{ background: won ? "radial-gradient(circle at 50% 40%, rgba(255,210,63,.22), #08100b 70%)" : "#08100b" }}>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-[.16em] text-white/40">{won ? tx("Takes home") : tx("Total")}</div>
                      <div className={`text-xl font-black tabular-nums ${won ? "text-[#ffd23f]" : "text-white/70"}`}>{formatMoney(won ? seat?.prize ?? 0 : totals[s])}</div>
                    </div>
                  </div>
                ) : countdown > 0 ? (
                  <div className="grid place-items-center rounded-xl bg-[#08100b] text-white/20" style={{ height: windowH }}><Swords size={28} /></div>
                ) : round ? (
                  phase < spin
                    ? <SeatReel key={`${cur}-${s}`} caseId={v.cases[cur]} dropId={round[s][0]} remaining={spin - phase} accent={color} muted={s !== viewer} cardH={cardH} windowH={windowH} />
                    : <BigDrop key={`big-${cur}-${s}`} id={round[s][0]} value={round[s][1]} win={winners.includes(s)} windowH={windowH} />
                ) : <div className="animate-pulse rounded-xl bg-[#08100b]" style={{ height: windowH }} />}
              </div>
              <div className="grid max-h-[300px] grid-cols-1 gap-1.5 overflow-y-auto p-1.5 sm:grid-cols-2" style={{ scrollbarWidth: "thin" }}>
                <AnimatePresence initial={false}>
                  {mine.map((d) => {
                    const sk = skinById.get(d.id);
                    const c = sk ? (sk.goldTier ? GOLD : rarityColor(sk)) : "#888";
                    return (
                      <motion.div key={d.round} layout initial={{ opacity: 0, scale: 0.85, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="relative rounded-lg border p-1.5" style={{ borderColor: `${c}55`, background: `linear-gradient(180deg,#16231c,${c}26)` }} title={sk ? `${sk.weapon} | ${sk.name}` : d.id}>
                        <span className="absolute left-1.5 top-1 text-[9px] font-black text-white/30">{d.round + 1}</span>
                        {d.best && <Trophy size={10} className="absolute right-1.5 top-1 text-[#ffd23f]" />}
                        {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                        {sk && <img src={sk.image} alt="" className="mx-auto h-9 w-full object-contain" />}
                        <div className="truncate text-center text-[10px] text-white/55">{sk?.name ?? d.id}</div>
                        <div className="text-center text-[11px] font-black tabular-nums" style={{ color: sk?.goldTier ? GOLD : undefined }}>{formatMoney(d.value)}</div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
      {!over && countdown <= 0 && <p className="text-center text-[11px] text-white/35">{tx("Rounds were rolled by the server before the start; the reels only reveal them, at the same moment for everyone.")}</p>}
    </section>
  );
}

function BattleSummary({ v, busy, onRematch }: { v: BattleView; busy: boolean; onRematch?: () => void }) {
  const tx = useT();
  const me = v.you;
  const winners = v.seats.filter((s) => s.team === v.winner_team);
  const youWon = me !== null && winners.some((s) => s.seat === me);
  const myPrize = me !== null ? prizeItems(v, me) : [];
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const t = window.setTimeout(() => {
      if (youWon) { sfx.win(); confetti(["#e8ad3e", GOLD, "#ffffff"], 160); } else if (me !== null) sfx.lose(); else sfx.click();
    }, 250);
    return () => window.clearTimeout(t);
  }, [youWon, me]);
  const title = v.format === "2v2" ? tx("{0} wins!", [tx(teamName(v.winner_team ?? 0))]) : tx("{0} wins!", [winners[0]?.name ?? "—"]);
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className={`relative overflow-hidden rounded-2xl border p-5 ${youWon ? "border-[#ffd23f]/50" : "border-white/10 bg-[#0f1913]"}`} style={youWon ? { background: "radial-gradient(520px 170px at 50% 0%, rgba(255,210,63,.18), #0f1913 70%)" } : undefined}>
      <div className="text-center">
        <Crown className="mx-auto text-[#ffd23f]" size={30} />
        <h2 className="display mt-1 text-4xl font-black">{youWon ? tx("You win the battle!") : title}</h2>
        {v.format === "2v2" && <p className="text-sm text-white/60">{winners.map((s) => s.name).join(" & ")}</p>}
        <p className="mt-1 text-sm text-white/60">
          {me === null ? tx("Pot: {0} in items (demo value).", [formatMoney(v.pot ?? 0)])
            : youWon ? tx("{0} items worth {1} were added to your collection.", [myPrize.length, formatMoney(myPrize.reduce((a, i) => a + i.value, 0))])
            : tx("Not this time: your {0} entry went into the pot.", [formatMoney(v.cost)])}
        </p>
      </div>
      <div className={`mt-4 grid gap-2 ${v.seats.length === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2"}`}>
        {v.seats.map((s) => (
          <div key={s.seat} className={`rounded-xl border p-2.5 text-center ${s.team === v.winner_team ? "border-[#ffd23f]/40 bg-[#ffd23f]/[.05]" : "border-white/[.07] bg-black/20"}`}>
            <div className="flex items-center justify-center gap-1 truncate text-sm font-bold">{s.me ? tx("{0} (you)", [s.name]) : s.name}{s.bot && <BotBadge />}</div>
            <div className="text-lg font-black tabular-nums">{formatMoney(s.total ?? 0)}</div>
            <div className="text-[11px] text-white/45">{tx("{0} rounds won", [s.rounds_won ?? 0])}</div>
            {s.team === v.winner_team && <div className="text-xs font-black text-[#ffd23f]">{tx("Takes {0}", [formatMoney(s.prize ?? 0)])}</div>}
          </div>
        ))}
      </div>
      <details className="mt-3 rounded-xl border border-white/[.07] bg-black/20 p-3">
        <summary className="cursor-pointer text-sm font-bold">{tx("Round by round")}</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead><tr className="text-white/45"><th className="py-1 pr-2">#</th><th className="py-1 pr-2">{tx("Case")}</th>{v.seats.map((s) => <th key={s.seat} className="truncate py-1 pr-2">{s.name}</th>)}</tr></thead>
            <tbody>
              {v.rounds.map((r, i) => {
                const w = roundWinners(r, v.mode);
                return (
                  <tr key={i} className="border-t border-white/[.05]">
                    <td className="py-1 pr-2 text-white/40">{i + 1}</td>
                    <td className="py-1 pr-2">{caseById.get(v.cases[i])?.name ?? v.cases[i]}</td>
                    {v.seats.map((s) => {
                      const [id, value] = r[s.seat];
                      const sk = skinById.get(id);
                      return <td key={s.seat} className={`py-1 pr-2 ${w.includes(s.seat) ? "font-black text-[#ffd23f]" : "text-white/70"}`} title={sk ? `${sk.weapon} | ${sk.name}` : id}>{formatMoney(value)}{w.includes(s.seat) ? " ★" : ""}</td>;
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/battles/online" className="flex items-center gap-1.5 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-bold hover:border-white/35"><Swords size={15} />{tx(" Back to the lobby")}</Link>
        {onRematch && <button type="button" onClick={onRematch} disabled={busy} className="flex items-center gap-1.5 rounded-xl bg-[#e8ad3e] px-5 py-2.5 text-sm font-black text-[#1a1306] hover:bg-[#f2c264] disabled:opacity-40"><RotateCcw size={15} />{tx(" Rematch · {0}", [formatMoney(v.cost)])}</button>}
      </div>
    </motion.section>
  );
}

function SharePanel({ v }: { v: BattleView }) {
  const tx = useT();
  const { run, done } = useShare();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  if (!origin) return null;
  const priv = v.visibility === "private";
  const invite = v.status === "waiting" && (!priv || v.keys?.join) ? battleLink(origin, v.code, priv ? v.keys?.join : undefined, "join") : null;
  const watch = !priv || v.keys?.view ? battleLink(origin, v.code, priv ? v.keys?.view : undefined, "view") : null;
  const winners = v.seats.filter((s) => s.team === v.winner_team).map((s) => s.name).join(" & ");
  const resultText = v.status === "finished" ? tx("{0} won a {1} case battle on SKINOVA: {2} pot (demo dollars).", [winners, v.format, formatMoney(v.pot ?? 0)]) : tx("Join my {0} case battle on SKINOVA ({1} entry, demo dollars).", [v.format, formatMoney(v.cost)]);
  const btn = (id: string, icon: React.ReactNode, label: string, onClick: () => void, primary = false) => (
    <button type="button" onClick={onClick} className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-black uppercase ${primary ? "bg-[#e8ad3e] text-[#1a1306] hover:bg-[#f2c264]" : "border border-white/15 hover:border-white/35"}`}>
      {done === id ? <Check size={14} /> : icon}{done === id ? tx(" Copied") : tx(label)}
    </button>
  );
  return (
    <section className="rounded-2xl border border-white/[.07] bg-[#0f1913] p-4">
      <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-[.1em]"><Share2 size={15} className="text-[#e8ad3e]" />{v.status === "finished" ? tx("Share the result") : tx("Invite and share")}</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {invite && btn("invite", <Copy size={14} />, " Copy invite link", () => run("invite", invite), true)}
        {invite && btn("invite-share", <Share2 size={14} />, " Send invite", () => run("invite-share", invite, resultText, true))}
        {watch && btn("watch", <Eye size={14} />, " Copy spectator link", () => run("watch", watch))}
        {watch && v.status === "finished" && btn("result", <Share2 size={14} />, " Share result", () => run("result", watch, resultText, true), true)}
      </div>
      <p className="mt-2 text-[11px] text-white/40">{priv ? tx("Private battle: the invite link lets friends take a seat; the spectator link only lets people watch.") : tx("Public battle: anyone with the link can watch, and join while seats are free.")}</p>
    </section>
  );
}

// ---------- history, stats, ranking ----------
function MyBattles() {
  const tx = useT();
  const { user, token } = useToken();
  const [list, setList] = useState<HistoryBattle[] | null>(null);
  const [stats, setStats] = useState<BattleStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!user) return;
    let off = false;
    (async () => {
      try {
        const t = await token();
        if (!t) return;
        const [h, s] = await Promise.all([onlineApi.history(t), onlineApi.stats(t)]);
        if (!off) { setList(h); setStats(s); }
      } catch (e) { if (!off && !(e instanceof RpcError && e.missing)) setError(errText(e)); }
    })();
    return () => { off = true; };
  }, [user, token]);
  const tiles: [string, string][] = stats ? [
    ["Played", String(stats.played)], ["Wins", String(stats.wins)],
    ["Win rate", stats.played ? `${Math.round((stats.wins / stats.played) * 100)}%` : "—"], ["Rounds won", String(stats.rounds_won)],
    ["Result", signed(stats.net)], ["Best drop", stats.best_drop ? formatMoney(stats.best_drop) : "—"]
  ] : [];
  return (
    <section aria-labelledby="mine-title" className="rounded-2xl border border-white/[.07] bg-[#0f1913] p-4">
      <h2 id="mine-title" className="flex items-center gap-2 text-sm font-black uppercase tracking-[.1em]"><History size={15} className="text-[#e8ad3e]" />{tx("My battles")}</h2>
      {!user ? <p className="mt-3 text-sm text-white/50">{tx("Sign in to keep a history of your online battles.")}</p> : (
        <>
          {error && <p className="mt-2 text-sm text-red-300">{tx(error)}</p>}
          {stats && (
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {tiles.map(([k, val]) => <div key={k} className="rounded-lg bg-black/25 px-2 py-1.5 text-center"><div className="text-[10px] font-bold uppercase text-white/40">{tx(k)}</div><div className="truncate text-sm font-black tabular-nums">{val}</div></div>)}
            </div>
          )}
          <div className="mt-3 max-h-80 space-y-1 overflow-y-auto pr-1">
            {list === null && <div className="h-24 animate-pulse rounded-lg bg-white/[.03]" />}
            {list?.length === 0 && <p className="py-4 text-center text-sm text-white/45">{tx("No online battles yet.")}</p>}
            {list?.map((b) => (
              <Link key={b.code} href={`/battles/online?b=${b.code}${b.visibility === "private" ? `&v=${b.view_key}` : ""}`} className="flex items-center gap-2 rounded-lg border border-white/[.05] bg-black/20 px-2.5 py-2 text-xs hover:border-white/20">
                <span className={`w-16 shrink-0 rounded px-1.5 py-0.5 text-center text-[10px] font-black uppercase ${b.won === true ? "bg-[#3fd18c]/15 text-[#3fd18c]" : b.won === false ? "bg-[#ff4d6d]/15 text-[#ff8da1]" : "bg-white/[.06] text-white/50"}`}>{b.won === true ? tx("Won") : b.won === false ? tx("Lost") : tx(STATUS[b.status].label)}</span>
                <ModeTag mode={b.mode} format={b.format} />
                <span className="min-w-0 flex-1 truncate text-white/50">{b.players.filter((_, i) => i !== b.you).map((p) => p.name).join(", ")}</span>
                <span className="shrink-0 font-black tabular-nums">{b.prize !== null ? (b.prize > 0 ? `+${formatMoney(b.prize)}` : `−${formatMoney(b.cost)}`) : formatMoney(b.cost)}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function WeeklyRanking() {
  const tx = useT();
  const { token } = useToken();
  const [r, setR] = useState<Ranking | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    (async () => {
      try { const x = await onlineApi.ranking(await token()); if (!off) setR(x); }
      catch (e) { if (!off && !(e instanceof RpcError && e.missing)) setError(errText(e)); }
    })();
    return () => { off = true; };
  }, [token]);
  const now = useTicker(60_000);
  const left = r ? Math.max(0, Date.parse(r.week_end) - now) : 0;
  return (
    <section aria-labelledby="rank-title" className="rounded-2xl border border-white/[.07] bg-[#0f1913] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="rank-title" className="flex items-center gap-2 text-sm font-black uppercase tracking-[.1em]"><Trophy size={15} className="text-[#ffd23f]" />{tx("Weekly ranking")}</h2>
        {r && <span className="ml-auto text-[11px] text-white/45">{tx("Resets in {0}d {1}h (Monday 00:00 UTC)", [Math.floor(left / 86400000), Math.floor((left % 86400000) / 3600000)])}</span>}
      </div>
      {error && <p className="mt-2 text-sm text-red-300">{tx(error)}</p>}
      <ol className="mt-3 space-y-1">
        {r === null && !error && <div className="h-24 animate-pulse rounded-lg bg-white/[.03]" />}
        {r?.rows.length === 0 && <p className="py-4 text-center text-sm text-white/45">{tx("No battles finished this week yet. The first win takes the top spot!")}</p>}
        {r?.rows.map((row, i) => (
          <li key={i} className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${row.me ? "border border-[#e8ad3e]/50 bg-[#e8ad3e]/10" : "bg-black/20"}`}>
            <span className={`w-6 text-center font-black ${i < 3 ? "text-[#ffd23f]" : "text-white/45"}`}>{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-bold">{row.me ? tx("{0} (you)", [row.name]) : row.name}</span>
            <span className="w-14 text-right tabular-nums text-white/60">{tx("{0} W", [row.wins])}/{row.played}</span>
            <span className="hidden w-16 text-right tabular-nums text-white/45 sm:block">{tx("{0} rds", [row.rounds_won])}</span>
            <span className={`w-20 text-right font-black tabular-nums ${row.net >= 0 ? "text-[#3fd18c]" : "text-white/60"}`}>{signed(row.net)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[11px] text-white/40">{tx("Real players only (bots never rank). Ordered by battles won, then demo result. Demo dollars have no cash value.")}</p>
    </section>
  );
}
