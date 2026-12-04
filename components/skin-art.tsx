"use client";

import { useState } from "react";
import type { CaseItem, Skin } from "@/types/catalog";

// CS2 rarity colours, used for the glow and the rarity bar under every item.
const rarityColor: Record<string, string> = {
  "Mil-Spec": "#4b69ff",
  Restricted: "#8847ff",
  Classified: "#d32ce6",
  Covert: "#eb4b4b",
  Contraband: "#e4ae39",
  Extraordinary: "#f6d477",
  "★ Extraordinary": "#f6d477"
};

export function rarityHex(rarity: string) {
  return rarityColor[rarity] ?? "#9aa39a";
}

export function SkinArt({ skin, large = false }: { skin: Skin; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const color = skin.goldTier ? "#f6d477" : rarityHex(skin.rarity);
  const alt = `${skin.weapon} | ${skin.name} — ${skin.rarity} CS2 item render`;

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-xl border bg-[#0d110e] ${skin.goldTier ? "border-[#f6d477]/70 shadow-[inset_0_0_28px_rgba(246,212,119,.14),0_0_22px_rgba(246,212,119,.12)]" : "border-white/[.08]"} ${large ? "h-44" : "h-32"}`}
    >
      <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 55%, ${color}40, transparent 68%)` }} />
      {skin.goldTier && <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_20%,rgba(255,230,160,.2)_48%,transparent_72%)]" />}
      {skin.goldTier && <span className="absolute left-2 top-2 z-20 rounded-full border border-[#f6d477]/50 bg-[#3a2a0d]/80 px-2 py-1 text-[10px] font-black uppercase tracking-[.18em] text-[#ffe7a3]">★ Rare Gold Drop</span>}
      {failed ? (
        <div role="img" aria-label={`${alt} (image unavailable)`} className="relative z-10 px-3 text-center">
          <div className="text-[10px] font-bold uppercase tracking-[.16em] text-white/45">{skin.weapon}</div>
          <div className="display mt-1 text-lg font-bold leading-tight text-white/85">{skin.name}</div>
          <div className="mt-1 text-[10px] font-bold uppercase tracking-[.2em] text-white/30">Image unavailable</div>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- local WebP renders with a client-side fallback
        <img
          src={skin.image}
          alt={alt}
          width={360}
          height={360}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className={`relative z-10 h-[82%] w-auto max-w-[90%] object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,.65)] ${large ? "" : "p-1"}`}
        />
      )}
      <span className="absolute bottom-2 right-3 z-20 text-[10px] font-bold uppercase tracking-widest text-white/55">{skin.rarity}</span>
      <span className="absolute inset-x-0 bottom-0 z-20 h-[3px]" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
    </div>
  );
}

/** Small item image for feeds, lists and tables. */
export function ItemThumb({ skin, className = "h-11 w-14" }: { skin: Skin; className?: string }) {
  const [failed, setFailed] = useState(false);
  const color = skin.goldTier ? "#f6d477" : rarityHex(skin.rarity);
  return (
    <div className={`relative grid shrink-0 place-items-center overflow-hidden rounded-md bg-[#0d110e] ${className}`} style={{ background: `radial-gradient(circle at 50% 60%, ${color}45, #0d110e 70%)` }}>
      {failed ? (
        <span role="img" aria-label={`${skin.weapon} | ${skin.name} (image unavailable)`} className="px-1 text-center text-[11px] font-bold leading-tight text-white/60">{skin.weapon}</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- local WebP with a text fallback
        <img src={skin.image} alt={`${skin.weapon} | ${skin.name}`} loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-full w-full object-contain p-0.5" />
      )}
    </div>
  );
}

export function CaseArt({ item, accent, height = "h-48", showMeta = true }: { item: CaseItem; accent?: string; height?: string; showMeta?: boolean }) {
  const [failed, setFailed] = useState(false);
  const contain = item.imageFit === "contain";
  return (
    <div
      className={`case-art tone-${item.tone} relative flex ${height} items-center justify-center rounded-lg`}
      style={accent ? { background: `radial-gradient(ellipse at 50% 45%, ${accent}55, transparent 62%), linear-gradient(145deg, #1b2230, #0d1014 72%)` } : undefined}
    >
      {showMeta && <span className="absolute left-3 top-3 z-20 rounded bg-black/45 px-2 py-1 text-[10px] font-black tracking-[.15em] text-white/75">{item.tag}</span>}
      {failed ? (
        <div role="img" aria-label={`${item.name} case artwork (image unavailable)`} className="relative z-10 text-center">
          <div className="display text-2xl font-bold tracking-widest text-white/80">{item.name}</div>
          <div className="mt-1 text-[10px] font-bold uppercase tracking-[.2em] text-white/35">Case artwork unavailable</div>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- local WebP artwork with a client-side fallback
        <img
          src={item.image}
          alt={contain ? `${item.name} event case — CS2 case artwork` : `${item.name} case — original SKINOVA weapon-case illustration`}
          width={352}
          height={352}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className={contain ? "case-image relative z-0 h-[78%] w-auto max-w-[80%] object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,.7)]" : "case-image relative z-0 h-full w-full rounded-lg object-cover"}
        />
      )}
      {showMeta && <div className="absolute bottom-3 right-3 z-20 rounded bg-black/45 px-2 py-1 text-[11px] font-bold uppercase tracking-widest text-white/60">{item.featuredSkinIds.length} ITEMS IN POOL</div>}
    </div>
  );
}
