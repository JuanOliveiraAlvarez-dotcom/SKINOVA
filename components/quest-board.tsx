"use client";

// Mission board: today's and this week's offers. Each shows its exact reward before it is accepted;
// progress counts from the moment it is accepted.
import Link from "next/link";
import { Check, Eye, Gift, Globe2, Layers, Package, Share2, Shuffle, Skull, Swords, Target, Trophy, Users } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { useT } from "@/components/i18n";
import { rarityColor } from "@/components/price";
import { useNow } from "@/components/use-now";
import { formatMoney, itemValue } from "@/lib/economy";
import { formatCountdown, nextMidnight } from "@/lib/progression";
import { DAILY_ACCEPT_LIMIT, dailyQuests, weeklyQuests, type Quest, type QuestKind } from "@/lib/quests";

const BATTLE_KINDS: QuestKind[] = ["online-play", "online-win", "battle-play", "battle-win", "rounds-win", "play-2v2", "play-crazy", "share"];
const icons: Record<QuestKind, typeof Swords> = {
  "online-play": Globe2, "online-win": Trophy, "battle-play": Swords, "battle-win": Trophy, "rounds-win": Target, "open-case": Package,
  "open-any": Layers, "play-2v2": Users, "play-crazy": Skull, modes: Shuffle, share: Share2
};
const where: Partial<Record<QuestKind, string>> = {
  "online-play": "/battles/online", "online-win": "/battles/online", "play-2v2": "/battles/online", share: "/battles/online",
  "battle-play": "/battles", "battle-win": "/battles", "rounds-win": "/battles", "play-crazy": "/battles"
};

function Reward({ q }: { q: Quest }) {
  const tx = useT();
  if (q.reward.skinId) {
    const s = skinById.get(q.reward.skinId);
    if (!s) return null;
    return (
      <span className="flex items-center gap-1.5 rounded-lg border px-1.5 py-1" style={{ borderColor: `${rarityColor(s)}66`, background: `${rarityColor(s)}14` }} title={`${s.weapon} | ${s.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
        <img src={s.image} alt="" className="h-7 w-10 object-contain" />
        <span className="leading-tight">
          <span className="block max-w-[7.5rem] truncate text-[10px] text-white/70">{s.weapon} | {s.name}</span>
          <span className="block text-xs font-black tabular-nums text-[#f5cf80]">{tx("Item · {0}", [formatMoney(itemValue(s.id))])}</span>
        </span>
      </span>
    );
  }
  return <span className="rounded-lg bg-[#3fd18c]/12 px-2 py-1 text-sm font-black tabular-nums text-[#3fd18c]">+{formatMoney(q.reward.coins ?? 0)}</span>;
}

function QuestRow({ q, locked }: { q: Quest; locked: boolean }) {
  const tx = useT();
  const { state, acceptQuest, claimQuest } = useDemo();
  const e = state.quests?.[q.id];
  const Icon = icons[q.kind];
  const done = !!e && e.progress >= q.goal;
  const c = q.caseId ? caseById.get(q.caseId) : null;
  const go = where[q.kind] ?? (c ? `/case/${c.id}` : null);
  return (
    <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border p-2.5 ${e?.claimed ? "border-white/[.05] opacity-60" : done ? "border-[#3fd18c]/50 bg-[#3fd18c]/[.05]" : e ? "border-[#e8ad3e]/30 bg-[#e8ad3e]/[.04]" : "border-white/[.07] bg-black/20"}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/[.05]">
        {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
        {c ? <img src={c.image} alt="" className="h-8 w-8 object-contain" /> : <Icon size={17} className="text-[#e8ad3e]" />}
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <div className="text-sm font-bold">{tx(q.title, q.args)}</div>
        <div className="text-[11px] text-white/45">{tx(q.note)}</div>
        {e && !e.claimed && (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#e8ad3e] transition-all" style={{ width: `${(e.progress / q.goal) * 100}%` }} /></div>
            <span className="text-[11px] tabular-nums text-white/55">{e.progress}/{q.goal}</span>
          </div>
        )}
      </div>
      <Reward q={q} />
      {e?.claimed ? <span className="flex items-center gap-1 text-xs font-bold text-white/50"><Check size={14} />{tx(" Claimed")}</span>
        : done ? <button type="button" onClick={() => { claimQuest(q.id); sfx.coin(); }} className="rounded-lg bg-[#3fd18c] px-3 py-1.5 text-xs font-black uppercase text-[#06210f] hover:brightness-110"><Gift size={13} className="mr-1 inline" />{tx("Claim")}</button>
        : e ? (go ? <Link href={go} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold uppercase text-white/70 hover:border-white/35">{tx("Go")}</Link> : <span className="text-xs text-white/45">{tx("In progress")}</span>)
        : <button type="button" onClick={() => { acceptQuest(q.id); sfx.click(); }} disabled={locked} title={locked ? tx("You can accept up to {0} daily missions", [DAILY_ACCEPT_LIMIT]) : undefined} className="rounded-lg bg-[#e8ad3e] px-3 py-1.5 text-xs font-black uppercase text-[#1a1306] hover:bg-[#f2c264] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40">{tx("Accept")}</button>}
    </li>
  );
}

export function QuestBoard({ battleOnly = false, title = "Mission board" }: { battleOnly?: boolean; title?: string }) {
  const tx = useT();
  const { state, hydrated } = useDemo();
  const now = useNow(60_000);
  if (!hydrated || now === null) return <div className="h-40 animate-pulse rounded-2xl bg-white/[.03]" />;
  const date = new Date(now);
  const daily = dailyQuests(date);
  const weekly = weeklyQuests(date);
  const accepted = daily.filter((q) => state.quests?.[q.id]).length;
  const show = (l: Quest[]) => (battleOnly ? l.filter((q) => BATTLE_KINDS.includes(q.kind)) : l);
  const d = show(daily);
  const w = show(weekly);
  if (!d.length && !w.length) return null;
  return (
    <section className="rounded-2xl border border-white/10 bg-[#14201a] p-4 md:p-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Target size={19} className="text-[#e8ad3e]" />{tx(title)}</h2>
        <p className="text-sm text-white/50">{tx("Accept a mission to start it: the reward is shown up front and progress counts from then on.")}</p>
        {battleOnly && <Link href="/rewards" className="ml-auto flex items-center gap-1 text-xs font-bold text-[#f5cf80] hover:underline"><Eye size={13} />{tx(" All missions")}</Link>}
      </div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        {d.length > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-black uppercase tracking-wide text-white/60">
              <span>{tx("Today · {0}/{1} accepted", [accepted, DAILY_ACCEPT_LIMIT])}</span>
              <span className="font-normal normal-case text-white/40">{tx("New offers in {0}", [formatCountdown(nextMidnight(date).getTime() - now)])}</span>
            </div>
            <ul className="space-y-1.5">{d.map((q) => <QuestRow key={q.id} q={q} locked={accepted >= DAILY_ACCEPT_LIMIT} />)}</ul>
          </div>
        )}
        {w.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-black uppercase tracking-wide text-white/60">{tx("This week · no limit")}</div>
            <ul className="space-y-1.5">{w.map((q) => <QuestRow key={q.id} q={q} locked={false} />)}</ul>
          </div>
        )}
      </div>
    </section>
  );
}
