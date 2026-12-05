"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { caseReturnPercent, formatMoney, formatUsd } from "@/lib/economy";
import { events } from "@/lib/data/events";
import type { CaseItem } from "@/types/catalog";

export type PriceTier = "Budget" | "Standard" | "Premium";
export const priceTiers: { id: PriceTier; title: string; note: string; max: number }[] = [
  { id: "Budget", title: "Budget cases", note: "Up to $10", max: 1000 },
  { id: "Standard", title: "Standard cases", note: "$10 – $50", max: 5000 },
  { id: "Premium", title: "Premium cases", note: "Over $50 · pricier items inside, same odds", max: Infinity }
];

export function priceTier(cost: number): PriceTier {
  return priceTiers.find((t) => cost <= t.max)!.id;
}

const toneGlow: Record<string, string> = { lime: "#7bd94b", red: "#ff4d4d", gold: "#ebb84c", violet: "#a670ff", blue: "#4e9dff", orange: "#ff8540" };

export const shortUsd = (usd: number) => (usd >= 1000 ? `$${(usd / 1000).toFixed(usd >= 10000 ? 0 : 1)}k` : formatUsd(usd).replace(/\.00$/, ""));

/** Case tile: floating case art over a coloured glow, name and price button. */
export function CaseCard({ item, live = false, affordable = true }: { item: CaseItem; live?: boolean; affordable?: boolean }) {
  const event = events.find((e) => e.id === item.eventId);
  const glow = event?.accent ?? toneGlow[item.tone] ?? "#ffa31a";
  const contain = item.imageFit === "contain";
  return (
    <Link
      href={`/case/${item.id}`}
      className="case-tile group relative flex flex-col items-center rounded-2xl px-2 pb-4 pt-3 text-center transition duration-300 hover:bg-white/[.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffa31a]"
      style={{ ["--tile-glow" as string]: `${glow}55` }}
      aria-label={`${item.name}, ${formatMoney(item.coinCost)} demo balance. View contents and odds`}
    >
      {live && <span className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-md bg-[#ffa31a] px-1.5 py-0.5 text-[10px] font-black uppercase text-[#1a1206]"><Zap size={10} /> XP ×2</span>}
      {event && <span className="absolute left-2 top-2 z-20 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider" style={{ color: event.accent }}>Event</span>}
      <div className="relative flex h-40 w-full items-center justify-center">
        <span className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50 blur-2xl transition duration-300 group-hover:opacity-90" style={{ background: glow }} aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
        <img
          src={item.image}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className={`case-image relative ${contain ? "h-36 w-auto max-w-full object-contain drop-shadow-[0_16px_20px_rgba(0,0,0,.7)]" : "h-32 w-32 rounded-2xl object-cover shadow-[0_16px_30px_-8px_rgba(0,0,0,.8)] ring-1 ring-white/10"}`}
        />
      </div>
      <h3 className="mt-2 w-full truncate text-[13px] font-black uppercase tracking-[.06em] text-white/90">{item.name}</h3>
      <div className={`mt-2 inline-flex items-center rounded-lg px-4 py-1.5 text-sm font-black tabular-nums transition ${affordable ? "bg-[#ffa31a] text-[#1a1206] shadow-[0_6px_18px_-6px_rgba(255,163,26,.7)] group-hover:bg-[#ffb84d]" : "bg-white/[.06] text-white/45"}`}>
        {formatMoney(item.coinCost)}
      </div>
      <div className="mt-1 text-[10px] font-semibold tabular-nums text-white/40">~{caseReturnPercent(item).toFixed(1)}% average coin return</div>
    </Link>
  );
}
