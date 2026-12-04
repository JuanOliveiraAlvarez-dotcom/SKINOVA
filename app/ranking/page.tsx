"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Activity, Bot, Trophy } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { useNow } from "@/components/use-now";
import { botHighlights, recentBotActivity, type ActivityEntry } from "@/lib/demo-activity";
import { tierOf, tierRank } from "@/lib/odds";

const periods = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "all", label: "All time (30 days)" }
] as const;

function ago(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

function PlayerTag({ e }: { e: ActivityEntry }) {
  return e.bot
    ? <span className="inline-flex items-center gap-1 text-amber-200/75"><Bot size={13} />{e.player} <span className="rounded bg-amber-300/10 px-1 text-[11px]">demo bot</span></span>
    : <span className="text-[#c9ff9c]">{e.player} <span className="rounded bg-[#a3f65c]/10 px-1 text-[11px]">you · demo</span></span>;
}

export default function RankingPage() {
  const { state, hydrated } = useDemo();
  const now = useNow(30_000);
  const [period, setPeriod] = useState<(typeof periods)[number]["id"]>("today");

  const mine = useMemo<ActivityEntry[]>(() => (hydrated ? state.drops : []).flatMap((d) => {
    const skin = skinById.get(d.skinId);
    const caseItem = caseById.get(d.caseId);
    if (!skin || !caseItem) return [];
    return [{ key: d.uid, player: state.name, bot: false, skin, tier: tierOf(skin) ?? "Mil-Spec", caseItem, at: d.at }];
  }), [hydrated, state.drops, state.name]);

  const ranking = useMemo(() => {
    if (now === null) return [];
    const start = period === "today" ? new Date(new Date(now).setHours(0, 0, 0, 0)).getTime() : period === "week" ? now - 7 * 86400000 : 0;
    return [...botHighlights(now), ...mine]
      .filter((e) => e.at >= start && e.at <= now)
      .sort((a, b) => tierRank[b.tier] - tierRank[a.tier] || b.at - a.at)
      .slice(0, 30);
  }, [now, period, mine]);

  const recent = useMemo(() => (now === null ? [] : [...mine.slice(0, 10), ...recentBotActivity(now, 20)].sort((a, b) => b.at - a.at).slice(0, 20)), [now, mine]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-black">Ranking & activity</h1>
        <p className="mt-1 rounded-lg border border-amber-300/25 bg-amber-300/[.06] px-3 py-2 text-sm text-amber-100/80">
          <strong>Demo data.</strong> Entries marked “demo bot” are simulated by SKINOVA to show how the ranking works — they are not real players or real results. Entries marked “you” are your own demo drops in this browser.
        </p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/10 bg-[#121713] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Trophy size={18} className="text-[#a3f65c]" />Best demo drops</h2>
            <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 p-1" role="tablist">
              {periods.map((p) => <button key={p.id} type="button" role="tab" aria-selected={period === p.id} onClick={() => setPeriod(p.id)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${period === p.id ? "bg-white/[.08]" : "text-white/55 hover:text-white"}`}>{p.label}</button>)}
            </div>
          </div>
          <ol className="divide-y divide-white/[.06]">
            {ranking.map((e, i) => {
              const color = e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity);
              return (
                <li key={e.key} className="flex items-center gap-3 py-2.5">
                  <span className="w-6 text-right font-bold tabular-nums text-white/45">{i + 1}</span>
                  <ItemThumb skin={e.skin} className="h-12 w-14" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                    <div className="truncate text-sm sm:hidden"><PlayerTag e={e} /></div>
                    <div className="truncate text-sm"><span style={{ color }}>{e.skin.goldTier ? "★ Gold" : e.skin.rarity}</span><span className="text-white/45"> · <Link href={`/case/${e.caseItem.id}`} className="hover:underline">{e.caseItem.name}</Link></span></div>
                  </div>
                  <div className="hidden text-right text-sm sm:block"><PlayerTag e={e} /><div className="text-xs text-white/40">{now ? ago(now - e.at) : ""}</div></div>
                </li>
              );
            })}
            {now !== null && ranking.length === 0 && <li className="py-8 text-center text-sm text-white/45">No Classified or better drops in this period yet.</li>}
          </ol>
        </section>
        <section className="rounded-2xl border border-white/10 bg-[#121713] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Activity size={18} className="text-[#a3f65c]" />Recent openings</h2>
          <ul className="space-y-2">
            {recent.map((e) => (
              <li key={e.key} className="flex items-center gap-2.5 rounded-lg bg-black/20 p-1.5" style={{ boxShadow: `inset 3px 0 0 ${e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity)}` }}>
                <ItemThumb skin={e.skin} />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                  <div className="truncate text-xs"><PlayerTag e={e} /> <span className="text-white/40">· {e.caseItem.name} · {now ? ago(now - e.at) : ""}</span></div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
