"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { priceTitle } from "@/components/price";
import { CaseArt } from "@/components/skin-art";
import { caseValueRange, coinsToUsd, formatUsd } from "@/lib/economy";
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

const short = (usd: number) => (usd >= 1000 ? `$${(usd / 1000).toFixed(usd >= 10000 ? 0 : 1)}k` : formatUsd(usd).replace(/\.00$/, ""));

export function CaseCard({ item, live = false, affordable = true }: { item: CaseItem; live?: boolean; affordable?: boolean }) {
  const event = events.find((e) => e.id === item.eventId);
  const range = caseValueRange(item);
  return (
    <Link
      href={`/case/${item.id}`}
      className="group flex flex-col rounded-2xl border border-white/[.06] bg-[#111512] p-2 transition hover:-translate-y-0.5 hover:border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a3f65c]"
      aria-label={`${item.name}, ${item.coinCost.toLocaleString("en-US")} Nova Coins. View contents and odds`}
    >
      <div className="relative">
        <CaseArt item={item} accent={event?.accent} height="h-36" showMeta={false} />
        {live && <span className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-md bg-[#a3f65c] px-1.5 py-0.5 text-[11px] font-bold text-[#101510]"><Zap size={11} /> XP ×2</span>}
      </div>
      <div className="px-1.5 pb-1 pt-2.5">
        <h3 className="truncate text-[15px] font-bold leading-tight">{item.name}</h3>
        <p className="truncate text-xs text-white/40" title={priceTitle}>{event ? event.name : `Items ${short(coinsToUsd(range.min))} – ${short(coinsToUsd(range.max))}`}</p>
        <div className={`mt-2.5 rounded-lg py-1.5 text-center text-sm font-bold tabular-nums transition ${affordable ? "bg-[#a3f65c]/10 text-[#c9ff9c] group-hover:bg-[#a3f65c] group-hover:text-[#101510]" : "bg-white/5 text-white/40"}`}>
          ◆ {item.coinCost.toLocaleString("en-US")}
        </div>
      </div>
    </Link>
  );
}
