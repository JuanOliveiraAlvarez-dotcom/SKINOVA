"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { priceTitle, rarityColor } from "@/components/price";
import { CaseArt, ItemThumb } from "@/components/skin-art";
import { caseTopItems, caseValueRange, coinsToUsd, formatUsd } from "@/lib/economy";
import { events } from "@/lib/data/events";
import type { CaseItem } from "@/types/catalog";

export type PriceTier = "Budget" | "Standard" | "Premium";
export const priceTiers: { id: PriceTier; title: string; note: string; max: number }[] = [
  { id: "Budget", title: "Budget", note: "Up to ◆ 1,000", max: 1000 },
  { id: "Standard", title: "Standard", note: "◆ 1,001 – 5,000", max: 5000 },
  { id: "Premium", title: "Premium", note: "Over ◆ 5,000 · pricier items inside, same odds", max: Infinity }
];

export function priceTier(cost: number): PriceTier {
  return priceTiers.find((t) => cost <= t.max)!.id;
}

const toneGlow: Record<string, string> = { lime: "#a3f65c", red: "#ff4d4d", gold: "#ebb84c", violet: "#a670ff", blue: "#4e9dff", orange: "#ff8540" };

export const shortUsd = (usd: number) => (usd >= 1000 ? `$${(usd / 1000).toFixed(usd >= 10000 ? 0 : 1)}k` : formatUsd(usd).replace(/\.00$/, ""));

export function CaseCard({ item, live = false, affordable = true }: { item: CaseItem; live?: boolean; affordable?: boolean }) {
  const event = events.find((e) => e.id === item.eventId);
  const range = caseValueRange(item);
  const top = caseTopItems(item, 3);
  const glow = event?.accent ?? toneGlow[item.tone] ?? "#a3f65c";
  return (
    <Link
      href={`/case/${item.id}`}
      className="case-tile group flex flex-col overflow-hidden rounded-2xl border border-white/[.06] bg-[#111512] transition duration-300 hover:-translate-y-1 hover:border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a3f65c]"
      style={{ ["--tile-glow" as string]: `${glow}66` }}
      aria-label={`${item.name}, ${item.coinCost.toLocaleString("en-US")} Nova Coins. View contents and odds`}
    >
      <div className="relative">
        <CaseArt item={item} accent={event?.accent} height="h-36" showMeta={false} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#111512] to-transparent" />
        {live && <span className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-md bg-[#a3f65c] px-1.5 py-0.5 text-[11px] font-bold text-[#101510]"><Zap size={11} /> XP ×2</span>}
        {event && <span className="absolute left-2 top-2 z-20 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur" style={{ color: event.accent }}>Event</span>}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3">
        <h3 className="truncate text-[15px] font-bold leading-tight">{item.name}</h3>
        <p className="truncate text-xs text-white/40" title={priceTitle}>{event ? event.name : `Items ${shortUsd(coinsToUsd(range.min))} – ${shortUsd(coinsToUsd(range.max))}`}</p>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {top.map((s) => <div key={s.id} className="flex-1 rounded-md" style={{ boxShadow: `inset 0 -2px 0 ${rarityColor(s)}` }}><ItemThumb skin={s} className="h-9 w-full" /></div>)}
        </div>
        <div className={`mt-2.5 rounded-lg py-1.5 text-center text-sm font-bold tabular-nums transition ${affordable ? "bg-[#a3f65c]/10 text-[#c9ff9c] group-hover:bg-[#a3f65c] group-hover:text-[#101510]" : "bg-white/5 text-white/40"}`}>
          ◆ {item.coinCost.toLocaleString("en-US")}
        </div>
      </div>
    </Link>
  );
}
