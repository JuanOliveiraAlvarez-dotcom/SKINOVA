"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Activity, Bot, Gem, Trophy, Users } from "lucide-react";
import { PlayersBoard } from "@/components/players-board";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { BotBadge, Usd } from "@/components/price";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { useNow } from "@/components/use-now";
import { botHighlights, botInventories, recentBotActivity, type ActivityEntry } from "@/lib/demo-activity";
import { coinsToUsd, formatMoney, formatUsd, itemValue } from "@/lib/economy";
import { tierOf } from "@/lib/odds";
import type { Skin } from "@/types/catalog";
import { useT } from "@/components/i18n";

const periods = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "all", label: "30 days" }
] as const;

function ago(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

function PlayerTag({ player, bot }: { player: string; bot: boolean }) {
  const tx = useT();
  return bot
    ? <span className="inline-flex items-center gap-1 text-white/70"><Bot size={13} className="text-amber-200/70" />{player} <BotBadge /></span>
    : <span className="text-[#f5cf80]">{player} <span className="rounded bg-[#e8ad3e]/10 px-1 text-[10px] font-bold uppercase">{tx("you")}</span></span>;
}

type Board = "drops" | "value" | "players";

export default function RankingPage() {
  const tx = useT();
  const { state, hydrated, value } = useDemo();
  const now = useNow(30_000);
  const [board, setBoard] = useState<Board>("drops");
  const [period, setPeriod] = useState<(typeof periods)[number]["id"]>("today");

  const mine = useMemo<ActivityEntry[]>(() => (hydrated ? state.drops : []).flatMap((d) => {
    const skin = skinById.get(d.skinId);
    const caseItem = caseById.get(d.caseId);
    if (!skin || !caseItem) return [];
    return [{ key: d.uid, player: state.name, bot: false, skin, tier: tierOf(skin) ?? "Mil-Spec", caseItem, at: d.at }];
  }), [hydrated, state.drops, state.name]);

  const ranking = useMemo(() => {
    if (now === null) return [];
    const start = period === "today" ? new Date(new Date(now).setHours(0, 0, 0, 0)).getTime() : period === "week" ? now - 7 * 86400000 : now - 30 * 86400000;
    return [...botHighlights(now), ...mine]
      .filter((e) => e.at >= start && e.at <= now)
      .sort((a, b) => itemValue(b.skin.id) - itemValue(a.skin.id) || b.at - a.at)
      .slice(0, 30);
  }, [now, period, mine]);

  const values = useMemo(() => {
    if (now === null) return [];
    const best = state.inventory.reduce<Skin | null>((a, i) => { const s = skinById.get(i.skinId)!; return !a || itemValue(s.id) > itemValue(a.id) ? s : a; }, null);
    const you = hydrated ? [{ player: state.name, bot: false, value, items: state.inventory.length, best }] : [];
    return [...botInventories(now).map((b) => ({ ...b, bot: true })), ...you].sort((a, b) => b.value - a.value);
  }, [now, hydrated, state.inventory, state.name, value]);

  const recent = useMemo(() => (now === null ? [] : [...mine.slice(0, 10), ...recentBotActivity(now, 20)].sort((a, b) => b.at - a.at).slice(0, 20)), [now, mine]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-black">{tx("Ranking & activity")}</h1>
        <p className="mt-1 text-sm text-white/50">{tx("Players tagged ")}<BotBadge />{tx(" are simulated by SKINOVA — not real people or real results. ")}<a href="/how-it-works" className="text-[#e8ad3e] hover:underline">{tx("How it works")}</a></p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/10 bg-[#14201a] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 rounded-lg border border-white/10 p-1" role="tablist">
              <button type="button" role="tab" aria-selected={board === "drops"} onClick={() => setBoard("drops")} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${board === "drops" ? "bg-white/[.08]" : "text-white/55 hover:text-white"}`}><Trophy size={15} />{tx("Best drops")}</button>
              <button type="button" role="tab" aria-selected={board === "value"} onClick={() => setBoard("value")} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${board === "value" ? "bg-white/[.08]" : "text-white/55 hover:text-white"}`}><Gem size={15} />{tx("Collection value")}</button>
              <button type="button" role="tab" aria-selected={board === "players"} onClick={() => setBoard("players")} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${board === "players" ? "bg-white/[.08]" : "text-white/55 hover:text-white"}`}><Users size={15} />{tx("Real players")}</button>
            </div>
            {board === "drops" && (
              <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 p-1" role="tablist" aria-label={tx("Period")}>
                {periods.map((p) => <button key={p.id} type="button" role="tab" aria-selected={period === p.id} onClick={() => setPeriod(p.id)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${period === p.id ? "bg-white/[.08]" : "text-white/55 hover:text-white"}`}>{tx(p.label)}</button>)}
              </div>
            )}
          </div>

          {board === "players" ? <PlayersBoard /> : board === "drops" ? (
            <ol className="divide-y divide-white/[.06]">
              {ranking.map((e, i) => {
                const color = e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity);
                return (
                  <li key={e.key} className="flex items-center gap-3 py-2.5">
                    <span className="w-6 text-right font-bold tabular-nums text-white/45">{i + 1}</span>
                    <ItemThumb skin={e.skin} className="h-12 w-14" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                      <div className="truncate text-sm"><span style={{ color }}>{e.skin.goldTier ? tx("★ Gold") : e.skin.rarity}</span><span className="text-white/45"> · <Link href={`/case/${e.caseItem.id}`} className="hover:underline">{e.caseItem.name}</Link></span></div>
                      <div className="truncate text-sm"><PlayerTag player={e.player} bot={e.bot} /> <span className="text-xs text-white/40">· {now ? tx(ago(now - e.at)) : ""}</span></div>
                    </div>
                    <Usd skinId={e.skin.id} className="shrink-0 font-bold" />
                  </li>
                );
              })}
              {now !== null && ranking.length === 0 && <li className="py-8 text-center text-sm text-white/45">{tx("No Classified or better drops in this period yet.")}</li>}
            </ol>
          ) : (
            <>
              <p className="mb-2 text-sm text-white/50">{tx("Total reference value of each collection. Bot collections are simulated and refresh daily.")}</p>
              <ol className="divide-y divide-white/[.06]">
                {values.map((v, i) => (
                  <li key={`${v.player}-${i}`} className={`flex items-center gap-3 py-2.5 ${v.bot ? "" : "rounded-lg bg-[#e8ad3e]/[.05]"}`}>
                    <span className="w-6 text-right font-bold tabular-nums text-white/45">{i + 1}</span>
                    {v.best ? <ItemThumb skin={v.best} className="h-12 w-14" /> : <span className="h-12 w-14 rounded-lg bg-white/5" />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm"><PlayerTag player={v.player} bot={v.bot} /></div>
                      <div className="truncate text-xs text-white/45">{v.items}{tx(" items")}{v.best ? tx(" · best: {0} | {1}", [v.best.weapon, v.best.name]) : ""}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-bold tabular-nums">{formatUsd(coinsToUsd(v.value))}</div>
                      <div className="text-xs tabular-nums text-white/40">{formatMoney(v.value)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
        <section className="rounded-2xl border border-white/10 bg-[#14201a] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Activity size={18} className="text-[#e8ad3e]" />{tx("Recent openings")}</h2>
          <ul className="space-y-2">
            {recent.map((e) => (
              <li key={e.key} className="flex items-center gap-2.5 rounded-lg bg-black/20 p-1.5" style={{ boxShadow: `inset 3px 0 0 ${e.skin.goldTier ? "#f6d477" : rarityHex(e.skin.rarity)}` }}>
                <ItemThumb skin={e.skin} />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="truncate font-semibold">{e.skin.weapon} | {e.skin.name}</div>
                  <div className="truncate text-xs"><PlayerTag player={e.player} bot={e.bot} /> <span className="text-white/40">· {e.caseItem.name} · {now ? tx(ago(now - e.at)) : ""}</span></div>
                </div>
                <Usd skinId={e.skin.id} className="shrink-0 text-xs font-semibold text-white/70" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
