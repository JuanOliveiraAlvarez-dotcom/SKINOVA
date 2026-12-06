"use client";

import Link from "next/link";
import { memo, useState, type PointerEvent } from "react";
import { Star, Zap } from "lucide-react";
import { caseReturnPercent, formatMoney, formatUsd, itemValue } from "@/lib/economy";
import { events } from "@/lib/data/events";
import { cachedPools, formatChance, profitChance } from "@/lib/odds";
import { rarityHex } from "@/components/skin-art";
import { skins } from "@/lib/data/catalog";
import type { CaseItem, Skin } from "@/types/catalog";
import { useT } from "@/components/i18n";

const skinById = new Map(skins.map((s) => [s.id, s]));

export type PriceTier = "Budget" | "Standard" | "Premium";
export const priceTiers: { id: PriceTier; title: string; note: string; max: number }[] = [
  { id: "Budget", title: "Budget cases", note: "Up to $10", max: 1000 },
  { id: "Standard", title: "Standard cases", note: "$10 – $50", max: 5000 },
  { id: "Premium", title: "Premium cases", note: "Over $50 · pricier items inside", max: Infinity }
];

export function priceTier(cost: number): PriceTier {
  return priceTiers.find((t) => cost <= t.max)!.id;
}

const groupColor: Record<string, string> = { community: "#3fd18c", knife: "#ff6b81", glove: "#b98bff", premium: "#ffd23f" };
const toneGlow: Record<string, string> = { lime: "#7bd94b", red: "#ff4d4d", gold: "#ebb84c", violet: "#a670ff", blue: "#4e9dff", orange: "#ff8540" };

export const shortUsd = (usd: number) => (usd >= 1000 ? `$${(usd / 1000).toFixed(usd >= 10000 ? 0 : 1)}k` : formatUsd(usd).replace(/\.00$/, ""));

const previewCache = new Map<string, { top: Skin[]; gold: number }>();
/** Three most valuable non-gold items of the case and the total knife/gloves chance. */
function casePreview(item: CaseItem) {
  if (!previewCache.has(item.id)) {
    const pools = cachedPools(item);
    const top = pools.filter((p) => p.tier !== "Gold").flatMap((p) => p.items).sort((a, b) => itemValue(b.id) - itemValue(a.id)).slice(0, 3);
    previewCache.set(item.id, { top, gold: pools.find((p) => p.tier === "Gold")?.chance ?? 0 });
  }
  return previewCache.get(item.id)!;
}

/** Mouse tilt: the tile leans toward the pointer in 3D and a glare follows it. */
function tilt(e: PointerEvent<HTMLAnchorElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `rotateX(${(-y * 16).toFixed(2)}deg) rotateY(${(x * 18).toFixed(2)}deg) translateY(-6px) scale(1.03)`;
  el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
  el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
}
function untilt(e: PointerEvent<HTMLAnchorElement>) { e.currentTarget.style.transform = ""; }

/** Case tile: case art on a lit pedestal, best items peeking out on hover, name and price button. */
export const CaseCard = memo(function CaseCard({ item, live = false, affordable = true }: { item: CaseItem; live?: boolean; affordable?: boolean }) {
  const tx = useT();
  // The hover peek renders load only once the pointer reaches the tile (saves ~3 images per case).
  const [peek, setPeek] = useState(false);
  const event = events.find((e) => e.id === item.eventId);
  const glow = event?.accent ?? toneGlow[item.tone] ?? "#ffa31a";
  const contain = item.imageFit === "contain";
  const { top, gold } = casePreview(item);
  return (
    <div className="tile-in" style={{ perspective: 900 }}>
    <Link
      href={`/case/${item.id}`}
      onPointerEnter={() => setPeek(true)}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      className="case-tile group relative flex h-full flex-col items-center overflow-hidden rounded-2xl border border-white/[.05] px-2 pb-4 pt-3 text-center transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform hover:border-white/[.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffa31a]"
      style={{ ["--tile-glow" as string]: `${glow}55`, background: `radial-gradient(120% 80% at 50% 0%, ${glow}1f, transparent 60%), linear-gradient(180deg, #171925, #11121a)` }}
      aria-label={tx("{0}, {1} demo dollars. View contents and odds", [item.name, formatMoney(item.coinCost)])}
    >
      <span className="case-shine pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="case-glare pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
      {live && <span className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-md bg-[#ffa31a] px-1.5 py-0.5 text-[10px] font-black uppercase text-[#1a1206]"><Zap size={10} />{tx(" XP ×2")}</span>}
      {item.community && <span className="absolute left-2 top-2 z-20 rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider" style={{ color: groupColor[item.group ?? "community"], background: `${groupColor[item.group ?? "community"]}22` }}>{item.tag}</span>}
      {event && <span className="absolute left-2 top-2 z-20 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider" style={{ color: event.accent }}>{tx("Event")}</span>}
      {gold > 0 && (
        <span className={`absolute ${live ? "top-8" : "top-2"} right-2 z-20 flex items-center gap-0.5 rounded-md bg-[#ffd23f]/15 px-1.5 py-0.5 text-[9px] font-black tabular-nums text-[#ffd23f] ring-1 ring-[#ffd23f]/30`} title={tx("Chance of a knife or gloves")}>
          <Star size={9} className="fill-[#ffd23f]" /> {formatChance(gold)}
        </span>
      )}
      <div className="relative flex h-40 w-full items-center justify-center">
        {/* pedestal */}
        <span className="absolute bottom-1 left-1/2 h-6 w-32 -translate-x-1/2 rounded-[50%] opacity-70 blur-[2px]" style={{ background: `radial-gradient(closest-side, ${glow}aa, ${glow}22 70%, transparent)` }} aria-hidden="true" />
        <span className="absolute bottom-2.5 left-1/2 h-3 w-24 -translate-x-1/2 rounded-[50%] border opacity-60" style={{ borderColor: `${glow}88` }} aria-hidden="true" />
        <span className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-2xl transition duration-300 group-hover:opacity-90" style={{ background: glow }} aria-hidden="true" />
        {/* best items fanning out behind the case on hover */}
        <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
          {peek && top.map((skin, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- local item render
            <img
              key={skin.id}
              src={skin.image}
              alt=""
              loading="lazy"
              decoding="async"
              className="case-peek absolute left-1/2 top-1/2 w-20 object-contain opacity-0"
              style={{ ["--peek-x" as string]: `${(i - 1) * 46}px`, ["--peek-r" as string]: `${(i - 1) * 14}deg`, filter: `drop-shadow(0 0 10px ${rarityHex(skin.rarity)})`, transitionDelay: `${i * 40}ms` }}
            />
          ))}
        </div>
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
      {item.community ? (
        <div className="mt-1.5 flex flex-wrap justify-center gap-1" aria-label={tx("Item odds")}>
          {[...item.community].sort((a, b) => b.chance - a.chance).slice(0, 4).map((e) => {
            const skin = skinById.get(e.skinId);
            const color = skin?.goldTier ? "#ffd23f" : skin ? rarityHex(skin.rarity) : "#888";
            return <span key={e.skinId} className="rounded px-1.5 py-0.5 text-[10px] font-black tabular-nums" style={{ color, background: `${color}1f`, boxShadow: `inset 0 0 0 1px ${color}44` }}>{Number(e.chance.toFixed(e.chance < 1 ? 2 : 1))}%</span>;
          })}
          {item.community.length > 4 && <span className="px-1 text-[10px] font-bold text-white/40">+{item.community.length - 4}</span>}
        </div>
      ) : (
      <div className="mt-1 flex h-1 w-20 overflow-hidden rounded-full bg-white/5" title={tx("Best items in this case")} aria-hidden="true">
        {top.map((skin) => <span key={skin.id} className="flex-1" style={{ background: rarityHex(skin.rarity) }} />)}
        {gold > 0 && <span className="flex-1 bg-[#ffd23f]" />}
      </div>
      )}
      <div className={`mt-2.5 inline-flex items-center rounded-lg px-4 py-1.5 text-sm font-black tabular-nums transition ${affordable ? "bg-[#ffa31a] text-[#1a1206] shadow-[0_6px_18px_-6px_rgba(255,163,26,.7)] group-hover:bg-[#ffb84d]" : "bg-white/[.06] text-white/45"}`}>
        {formatMoney(item.coinCost)}
      </div>
      <div className="mt-1 text-[10px] font-semibold tabular-nums text-white/40">{caseReturnPercent(item).toFixed(0)}{tx("% return · ")}<span className="text-[#3fd18c]/80">{profitChance(item).toFixed(1)}{tx("% ≥ price")}</span></div>
    </Link>
    </div>
  );
});
