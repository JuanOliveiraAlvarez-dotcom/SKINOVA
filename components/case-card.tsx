"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { CaseArt } from "@/components/skin-art";
import { events, eventKindLabel } from "@/lib/data/events";
import type { CaseItem } from "@/types/catalog";

export function priceTier(cost: number) {
  return cost <= 100 ? "Budget" : cost <= 5000 ? "Standard" : "Premium";
}

export function CaseCard({ item, live = false, affordable = true }: { item: CaseItem; live?: boolean; affordable?: boolean }) {
  const event = events.find((e) => e.id === item.eventId);
  return (
    <Link
      href={`/case/${item.id}`}
      className="case-card group flex flex-col rounded-xl border border-white/[.07] bg-[#131814] p-2.5 transition hover:-translate-y-1 hover:border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a3f65c]"
      style={event ? { borderColor: `${event.accent}40` } : undefined}
      aria-label={`${item.name} — ${item.coinCost.toLocaleString("en-US")} Nova Coins. View contents and odds`}
    >
      <div className="relative">
        <CaseArt item={item} accent={event?.accent} height="h-40" showMeta={false} />
        <span className="absolute left-2 top-2 z-20 rounded bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white/85">{event ? `${eventKindLabel[event.kind]} event` : item.tag.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>
        {live && <span className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded bg-[#a3f65c] px-2 py-0.5 text-[11px] font-bold text-[#101510]"><Zap size={12} /> XP ×2</span>}
      </div>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <h3 className="display truncate text-xl font-bold leading-tight">{item.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-white/45">{event ? event.name : item.description}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className={`rounded-md px-2.5 py-1 text-sm font-bold tabular-nums ${affordable ? "bg-[#a3f65c]/10 text-[#c9ff9c]" : "bg-white/5 text-white/45"}`}>◆ {item.coinCost.toLocaleString("en-US")}</span>
          <span className="text-xs text-white/40">{item.featuredSkinIds.length} items</span>
        </div>
      </div>
    </Link>
  );
}
