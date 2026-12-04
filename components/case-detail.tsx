"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { CaseArt, SkinArt } from "@/components/skin-art";
import { events, eventKindLabel } from "@/lib/data/events";
import { casePools, formatChance, itemChance } from "@/lib/odds";
import type { CaseItem } from "@/types/catalog";

export function CaseDetail({ item, coins, opening, onClose, onOpen }: { item: CaseItem; coins: number; opening: boolean; onClose: () => void; onOpen: () => void }) {
  const event = events.find((e) => e.id === item.eventId);
  const pools = casePools(item);
  const affordable = coins >= item.coinCost;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm md:p-8" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-detail-title"
        initial={{ y: 24, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 12, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl rounded-2xl border border-white/10 bg-[#111612] p-5 shadow-2xl md:p-7"
        style={event ? { borderColor: `${event.accent}66` } : undefined}
      >
        <button type="button" onClick={onClose} aria-label="Close case details" className="absolute right-4 top-4 z-10 rounded-lg border border-white/10 p-2 text-white/60 transition hover:text-white">
          <X size={18} />
        </button>
        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
          <div>
            <CaseArt item={item} accent={event?.accent} height="h-64" showMeta={false} />
            {event && (
              <div className="mt-3 rounded-lg border px-3 py-2 text-[10px]" style={{ borderColor: `${event.accent}55`, background: `${event.accent}12` }}>
                <div className="font-black uppercase tracking-[.18em]" style={{ color: event.accent }}>{eventKindLabel[event.kind]} event · {event.period}</div>
                <div className="mt-1 text-white/55">{event.name} — {event.tagline}</div>
              </div>
            )}
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-[.2em] text-[#a3f65c]">{item.tag}</div>
            <h2 id="case-detail-title" className="display mt-1 text-5xl font-black">{item.name}</h2>
            <p className="mt-2 text-xs text-white/45">{item.description}</p>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {pools.map((pool) => (
                <div key={pool.tier} className="rounded-lg border border-white/10 bg-black/25 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest" style={{ color: pool.color }}>
                    <i className="inline-block h-2 w-2 rounded-full" style={{ background: pool.color }} />
                    {pool.label}
                  </div>
                  <div className="mt-1 text-sm font-bold tabular-nums">{pool.chance.toFixed(2)}%</div>
                  <div className="text-[9px] text-white/35">{pool.fallback ?? `${pool.items.length} item${pool.items.length === 1 ? "" : "s"}`}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              <div className="text-sm font-bold">
                <span className="mr-1 text-[#a3f65c]">◆</span>
                {item.coinCost.toLocaleString("en-US")} <span className="text-[10px] font-medium text-white/40">NOVA COINS · DEMO</span>
              </div>
              <button type="button" onClick={onOpen} disabled={!affordable || opening} className="rounded-lg bg-[#a3f65c] px-5 py-3 text-[10px] font-black uppercase tracking-widest text-[#101510] transition hover:bg-[#c1ff8a] disabled:opacity-40">
                {affordable ? `Open for ${item.coinCost.toLocaleString("en-US")}` : "Not enough Nova Coins"}
              </button>
              <span className="text-[9px] text-white/35">Fictional drops · no monetary value</span>
            </div>
          </div>
        </div>

        <div className="mt-7 space-y-6">
          {pools.filter((pool) => !pool.fromCatalogue).map((pool) => (
            <section key={pool.tier} aria-label={`${pool.label} items`}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[10px] font-black uppercase tracking-[.2em]" style={{ color: pool.color }}>{pool.label} · {pool.chance.toFixed(2)}%</h3>
                <span className="text-[9px] text-white/35">{formatChance(itemChance(pool))} per item</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {pool.items.map((skin) => (
                  <div key={skin.id} className="rounded-lg border border-white/[.06] bg-[#0f140f] p-1.5">
                    <SkinArt skin={skin} />
                    <div className="px-1 pt-2 text-[9px] font-bold text-white/40">{skin.weapon}</div>
                    <div className="truncate px-1 text-xs font-bold">{skin.name}</div>
                    <div className="px-1 pb-1 text-[9px] tabular-nums text-white/35">{formatChance(itemChance(pool))}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
          {pools.some((pool) => pool.fromCatalogue) && (
            <p className="rounded-lg border border-dashed border-white/10 px-4 py-3 text-[10px] text-white/40">
              Tiers marked “any of … catalogue” have no case-specific items: a drop in those tiers is chosen evenly from the SKINOVA catalogue items of that rarity (same weapon types as this case where possible, otherwise the whole catalogue).
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
