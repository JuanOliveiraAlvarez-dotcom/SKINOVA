"use client";

import { motion } from "framer-motion";
import { CaseArt } from "@/components/skin-art";
import { events, eventKindLabel } from "@/lib/data/events";
import type { CaseItem } from "@/types/catalog";

export function CaseCard({ item, coins, opening, onView, onOpen }: { item: CaseItem; coins: number; opening: boolean; onView: () => void; onOpen: () => void }) {
  const event = events.find((e) => e.id === item.eventId);
  return (
    <motion.article
      whileHover={{ y: -7, scale: 1.015 }}
      transition={{ type: "spring", stiffness: 280, damping: 20 }}
      className="case-card soft-border flex flex-col rounded-xl bg-[#141915] p-3"
      style={event ? { borderColor: `${event.accent}55` } : undefined}
    >
      <button type="button" onClick={onView} className="block w-full text-left" aria-label={`View contents and odds of ${item.name}`}>
        <CaseArt item={item} accent={event?.accent} />
      </button>
      <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
        {event && (
          <div className="mb-1 text-[8px] font-black uppercase tracking-[.2em]" style={{ color: event.accent }}>
            {eventKindLabel[event.kind]} event · {event.name}
          </div>
        )}
        <h3 className="display text-2xl font-bold">{item.name}</h3>
        <p className="mt-1 min-h-8 text-[10px] text-white/40">{item.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-xs font-bold">
            <span className="mr-1 text-[#a3f65c]">◆</span>
            {item.coinCost.toLocaleString("en-US")} <span className="text-[9px] font-medium text-white/35">NOVA COINS</span>
          </span>
          <div className="flex gap-1.5">
            <button type="button" onClick={onView} className="rounded-md border border-white/15 px-2.5 py-2 text-[9px] font-bold uppercase tracking-wider text-white/70 transition hover:border-white/40">
              Contents
            </button>
            <button type="button" onClick={onOpen} disabled={coins < item.coinCost || opening} className="rounded-md bg-[#a3f65c] px-3 py-2 text-[9px] font-black uppercase tracking-wider text-[#101510] transition hover:bg-[#c1ff8a] disabled:opacity-40">
              {opening ? "Opening…" : "Open"}
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
