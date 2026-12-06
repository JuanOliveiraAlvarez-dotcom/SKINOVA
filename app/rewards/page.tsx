"use client";

import Link from "next/link";
import { Award, CalendarCheck, CalendarClock, CheckCircle2, Flag, Gift, LifeBuoy, Target, TrendingUp, Zap } from "lucide-react";
import { achievementProgress, useDemo, skinById } from "@/components/demo-store";
import { achievements } from "@/lib/achievements";
import { confetti, sfx } from "@/components/fx";
import { formatMoney } from "@/lib/economy";
import { ItemThumb } from "@/components/skin-art";
import { useNow, useRotation } from "@/components/use-now";
import { events } from "@/lib/data/events";
import {
  CHECK_IN_BASE, EVENT_XP_MULTIPLIER, REFILL_AMOUNT, REFILL_THRESHOLD, checkInReward, collectionSets, formatCountdown, isYesterday,
  levelCoinReward, levelItemRewards, missions, nextMidnight, weekKey, weeklyChallenges, xpForDrop
} from "@/lib/progression";

function Card({ icon, title, note, children }: { icon: React.ReactNode; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#171923] p-4 md:p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold">{icon}{title}</h2>
      {note && <p className="mt-0.5 text-sm text-white/50">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

const btn = "rounded-lg bg-[#ffa31a] px-4 py-2 text-sm font-bold text-[#1a1206] transition hover:bg-[#ffb84d] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40";

export default function RewardsPage() {
  const { state, hydrated, level, checkIn, claimMission, claimRefill, claimSet, claimAchievement, claimWeekly } = useDemo();
  const now = useNow(30_000);
  const rotation = useRotation();
  const renew = now ? `Renews in ${formatCountdown(nextMidnight(new Date(now)).getTime() - now)} (00:00 your local time)` : "Renews daily at 00:00 local time";
  const nextStreak = state.streak.last && (state.daily.checkedIn || isYesterday(state.streak.last)) ? state.streak.count + (state.daily.checkedIn ? 0 : 1) : 1;
  const owned = new Set(state.inventory.map((i) => i.skinId));
  const nextItemLevel = Object.keys(levelItemRewards).map(Number).find((l) => l > level.level);

  if (!hydrated) return <p className="text-white/50">Loading…</p>;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-black">Free rewards</h1>
        <p className="text-sm text-white/55">Daily rewards, missions, achievements and collection goals — all free.</p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Card icon={<CalendarCheck size={19} className="text-[#ffa31a]" />} title="Daily check-in" note={`Once per day. ${renew}.`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-2xl font-black">{formatMoney(state.daily.checkedIn ? checkInReward(state.streak.count) : checkInReward(nextStreak))}</div>
              <div className="text-sm text-white/55">Streak: day {state.daily.checkedIn ? state.streak.count : nextStreak} · {CHECK_IN_BASE} + 100 per streak day (max 7)</div>
            </div>
            <button type="button" className={btn} onClick={() => { checkIn(); sfx.coin(); }} disabled={state.daily.checkedIn}>{state.daily.checkedIn ? "Claimed today" : "Check in"}</button>
          </div>
        </Card>

        <Card icon={<TrendingUp size={19} className="text-[#ffa31a]" />} title={`Level ${level.level}`} note="XP comes from every resolved drop: higher rarity, more XP.">
          <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ffa31a]" style={{ width: `${(level.into / level.needed) * 100}%` }} /></div>
          <div className="mt-1.5 flex justify-between text-sm text-white/55"><span>{level.into} / {level.needed} XP</span><span>Next level: {formatMoney(levelCoinReward(level.level + 1))}</span></div>
          <p className="mt-2 text-sm text-white/50">XP per drop: {Object.entries(xpForDrop).map(([t, x]) => `${t === "Gold" ? "Gold" : t} ${x}`).join(" · ")}.</p>
          {nextItemLevel && <div className="mt-3 flex items-center gap-3 rounded-lg bg-white/[.04] p-2"><ItemThumb skin={skinById.get(levelItemRewards[nextItemLevel])!} /><span className="text-sm">Level {nextItemLevel} bonus item: <strong>{skinById.get(levelItemRewards[nextItemLevel])!.weapon} | {skinById.get(levelItemRewards[nextItemLevel])!.name}</strong> (fictional)</span></div>}
        </Card>
      </div>

      <Card icon={<Target size={19} className="text-[#ffa31a]" />} title="Daily missions" note={`${missions.length} missions per day. ${renew}.`}>
        <ul className="divide-y divide-white/[.06]">
          {missions.map((m) => {
            const progress = Math.min(state.daily.progress[m.id] ?? 0, m.goal);
            const claimed = state.daily.claimed.includes(m.id);
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                {claimed ? <CheckCircle2 size={20} className="text-[#ffa31a]" /> : <span className="h-5 w-5 rounded-full border-2 border-white/20" />}
                <div className="min-w-[180px] flex-1">
                  <div className="font-semibold">{m.title}</div>
                  <div className="mt-1 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#ffa31a]" style={{ width: `${(progress / m.goal) * 100}%` }} /></div>
                </div>
                <span className="w-14 text-sm tabular-nums text-white/55">{progress}/{m.goal}</span>
                <span className="w-20 text-sm font-bold">{formatMoney(m.reward)}</span>
                <button type="button" className={btn} disabled={claimed || progress < m.goal} onClick={() => { claimMission(m.id); sfx.coin(); }}>{claimed ? "Claimed" : "Claim"}</button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card icon={<Flag size={19} className="text-[#ffa31a]" />} title="Weekly challenges" note={rotation.endsAt && now ? `New challenges with the event rotation in ${formatCountdown(rotation.endsAt.getTime() - now)} (Monday 00:00 local time). Rewards are demo dollars.` : "New challenges every Monday with the event rotation. Rewards are demo dollars."}>
        <div className="mb-3 flex flex-wrap gap-2">
          {rotation.live.map((id) => {
            const ev = events.find((e) => e.id === id);
            if (!ev) return null;
            return <Link key={id} href={`/#events`} className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold" style={{ borderColor: `${ev.accent}55`, color: ev.accent, background: `${ev.accent}14` }}><CalendarClock size={12} /> Live: {ev.name}</Link>;
          })}
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {weeklyChallenges.map((c) => {
            const w = state.weekly?.week === weekKey() ? state.weekly : null;
            const progress = Math.min(w?.progress[c.id] ?? 0, c.goal);
            const claimed = !!w?.claimed.includes(c.id);
            const done = progress >= c.goal;
            return (
              <li key={c.id} className={`rounded-xl border p-3 transition ${claimed ? "border-white/[.06] opacity-60" : done ? "border-[#ffa31a]/50 bg-[#ffa31a]/[.06]" : "border-white/[.08] bg-black/20"}`}>
                <div className="flex items-start gap-2">
                  {claimed ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#ffa31a]" /> : <Flag size={16} className="mt-0.5 shrink-0 text-white/35" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{c.title}</div>
                    <div className="text-xs text-white/45">{c.note}</div>
                  </div>
                  <span className="shrink-0 text-sm font-black tabular-nums">{formatMoney(c.reward)}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={c.goal} aria-valuenow={progress} aria-label={c.title}><div className="h-full rounded-full bg-[#ffa31a] transition-[width] duration-500" style={{ width: `${(progress / c.goal) * 100}%` }} /></div>
                  <span className="w-10 text-right text-xs tabular-nums text-white/55">{progress}/{c.goal}</span>
                  <button type="button" className="rounded-md bg-[#ffa31a] px-3 py-1 text-xs font-bold text-[#1a1206] disabled:bg-white/10 disabled:text-white/40" disabled={claimed || !done} onClick={() => { claimWeekly(c.id); sfx.coin(); }}>{claimed ? "Claimed" : "Claim"}</button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Card icon={<LifeBuoy size={19} className="text-[#ffa31a]" />} title="Limited bonus: free refill" note={`+${formatMoney(REFILL_AMOUNT)} once per day, only when your balance is below ${formatMoney(REFILL_THRESHOLD)} (the cheapest case). ${renew}.`}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-white/60">{state.daily.refillUsed ? "Used today." : state.coins >= REFILL_THRESHOLD ? "Available when you can no longer open any case." : "Available now."}</span>
            <button type="button" className={btn} onClick={claimRefill} disabled={state.daily.refillUsed || state.coins >= REFILL_THRESHOLD}>Claim refill</button>
          </div>
        </Card>
        <Card icon={<Zap size={19} className="text-[#ffa31a]" />} title={`Limited bonus: event XP ×${EVENT_XP_MULTIPLIER}`} note={rotation.endsAt && now ? `Live events rotate weekly. Next rotation in ${formatCountdown(rotation.endsAt.getTime() - now)} (Monday 00:00 local time).` : "Live events rotate weekly."}>
          <div className="flex flex-wrap gap-2">
            {rotation.live.map((id) => { const ev = events.find((e) => e.id === id)!; return <span key={id} className="rounded-lg border px-3 py-1.5 text-sm font-semibold" style={{ borderColor: `${ev.accent}66`, color: ev.accent }}>{ev.name}</span>; })}
          </div>
        </Card>
      </div>

      <Card icon={<Award size={19} className="text-[#ffa31a]" />} title="Achievements" note={`One-time goals with demo dollar rewards · ${state.achievements.length}/${achievements.length} claimed.`}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((a) => {
            const progress = Math.min(a.metric(achievementProgress(state)), a.goal);
            const claimed = state.achievements.includes(a.id);
            const done = progress >= a.goal;
            return (
              <div key={a.id} className={`rounded-lg border p-3 ${claimed ? "border-[#ffa31a]/25 bg-[#ffa31a]/[.04]" : "border-white/[.08] bg-black/20"}`}>
                <div className="flex items-start justify-between gap-2"><div><div className="font-semibold">{a.title}</div><div className="text-sm text-white/50">{a.description}</div></div><span className="shrink-0 text-sm font-bold">{formatMoney(a.reward)}</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#ffa31a]" style={{ width: `${(progress / a.goal) * 100}%` }} /></div>
                <div className="mt-2 flex items-center justify-between text-sm"><span className="tabular-nums text-white/50">{a.goal >= 1000 ? `${formatMoney(progress)} / ${formatMoney(a.goal)}` : `${progress}/${a.goal}`}</span>
                  <button type="button" className={btn} disabled={!done || claimed} onClick={() => { claimAchievement(a.id); sfx.win(); confetti(undefined, 60); }}>{claimed ? "Claimed" : "Claim"}</button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card icon={<Gift size={19} className="text-[#ffa31a]" />} title="Collection goals" note="One-time rewards for completing a set (gold knives and gloves are not required).">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {collectionSets.map((set) => {
            const have = set.itemIds.filter((id) => owned.has(id)).length;
            const done = have === set.itemIds.length;
            const claimed = state.claimedSets.includes(set.id);
            return (
              <div key={set.id} className="rounded-lg border border-white/[.08] bg-black/20 p-3">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{set.name}</span><span className="text-sm font-bold">{formatMoney(set.reward)}</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full" style={{ width: `${(have / set.itemIds.length) * 100}%`, background: set.accent }} /></div>
                <div className="mt-2 flex items-center justify-between text-sm"><span className="text-white/55">{have}/{set.itemIds.length} items</span>
                  <button type="button" className={btn} disabled={!done || claimed} onClick={() => claimSet(set.id)}>{claimed ? "Claimed" : "Claim"}</button>
                </div>
              </div>
            );
          })}
        </div>
        <Link href="/collection#sets" className="mt-3 inline-block text-sm font-semibold text-[#ffa31a] hover:underline">See missing items per set</Link>
      </Card>
    </div>
  );
}
