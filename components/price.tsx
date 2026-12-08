"use client";

import { Check } from "lucide-react";
import { SkinArt, rarityHex } from "@/components/skin-art";
import { PRICE_SNAPSHOT, formatMoney, formatUsd, itemUsd } from "@/lib/economy";
import type { Skin } from "@/types/catalog";
import { wearName, type Wear } from "@/lib/wear";
import { useT } from "@/components/i18n";

export const priceTitle = `Approximate market reference (${PRICE_SNAPSHOT.source}, snapshot ${PRICE_SNAPSHOT.date}). Shown for information only — SKINOVA items cannot be sold for real money.`;
/** Same note, translatable: tx(PRICE_TITLE, priceTitleVars). */
export const PRICE_TITLE = "Approximate market reference ({0}, snapshot {1}). Shown for information only — SKINOVA items cannot be sold for real money.";
export const priceTitleVars = [PRICE_SNAPSHOT.source, PRICE_SNAPSHOT.date];

export const rarityColor = (skin: Skin) => (skin.goldTier ? "#f6d477" : rarityHex(skin.rarity));

/** "$12.34" reference price with an explanatory tooltip. */
export function Usd({ skinId, wear, className = "" }: { skinId: string; wear?: Wear | null; className?: string }) {
  const tx = useT();
  return <span className={`tabular-nums ${className}`} title={wear ? `${tx(wearName[wear])} · ${tx(PRICE_TITLE, priceTitleVars)}` : tx("Average over the wears it drops in · {0}", [tx(PRICE_TITLE, priceTitleVars)])}>{formatUsd(itemUsd(skinId, wear))}</span>;
}

/** "FN · 0.0412" wear tag of an owned or dropped item. */
export function WearTag({ wear, float, className = "" }: { wear?: Wear | null; float?: number; className?: string }) {
  if (!wear) return null;
  return <span className={`inline-flex items-center gap-1 rounded bg-white/[.07] px-1.5 py-0.5 text-[10px] font-black tabular-nums text-white/70 ${className}`} title={`${wearName[wear]}${float != null ? ` · float ${float.toFixed(6)}` : ""}`}>{wear}{float != null && <span className="font-semibold text-white/45">{float.toFixed(4)}</span>}</span>;
}

/** A fictional demo-dollar balance amount. */
export function CoinsWithUsd({ coins, className = "" }: { coins: number; className?: string }) {
  return (
    <span className={`tabular-nums ${className}`}>
      {formatMoney(coins)}
    </span>
  );
}

export function PriceNote({ className = "" }: { className?: string }) {
  const tx = useT();
  return (
    <p className={`text-xs text-white/40 ${className}`}>{tx("$ = approximate market reference (")}{PRICE_SNAPSHOT.source}, {PRICE_SNAPSHOT.date}{tx("), informational only. The snapshot sets fictional demo-dollar values; this balance cannot be bought, withdrawn, transferred or exchanged for anything real.")}</p>
  );
}

/** Compact, clean item tile used across collection, upgrader, contracts and battles. */
export function ItemTile({ skin, subtitle, selected, onClick, disabled, children, compact = false, wear, float }: {
  skin: Skin; subtitle?: React.ReactNode; selected?: boolean; onClick?: () => void; disabled?: boolean; children?: React.ReactNode; compact?: boolean; wear?: Wear | null; float?: number;
}) {
  const tx = useT();
  const color = rarityColor(skin);
  const body = (
    <>
      {selected && <span className="absolute right-2 top-2 z-10 grid h-5 w-5 place-items-center rounded-full bg-[#e8ad3e] text-[#1a1306]"><Check size={13} strokeWidth={3} /></span>}
      <SkinArt skin={skin} />
      <div className={`px-1 ${compact ? "pt-1.5" : "pt-2"}`}>
        <div className="truncate text-[11px] text-white/45">{skin.weapon}{wear ? ` · ${wearName[wear]}` : ""}</div>
        <div className="truncate text-sm font-semibold">{skin.name}</div>
        {subtitle && <div className="truncate text-[11px]" style={{ color }}>{tx(subtitle)}</div>}
        <div className="mt-1 flex items-center justify-between gap-1"><Usd skinId={skin.id} wear={wear} className="text-sm font-bold text-white" /><WearTag wear={wear} float={float} /></div>
      </div>
      {children}
    </>
  );
  const cls = `relative rounded-xl border bg-[#14201a] p-1.5 text-left transition ${selected ? "border-[#e8ad3e]/70 ring-1 ring-[#e8ad3e]/40" : "border-white/[.07]"}`;
  const style = { boxShadow: `inset 0 -2px 0 ${color}` };
  return onClick ? (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={selected} className={`${cls} hover:border-white/25 disabled:cursor-not-allowed disabled:opacity-40`} style={style}>{body}</button>
  ) : (
    <div className={cls} style={style}>{body}</div>
  );
}

/** Compact marker for simulated players. Every bot entry in the UI carries it. */
export function BotBadge({ className = "" }: { className?: string }) {
  const tx = useT();
  return (
    <span title={tx("Simulated bot run by SKINOVA — not a real player, not a real result")} className={`inline-flex items-center rounded border border-amber-300/30 bg-amber-300/10 px-1 text-[10px] font-bold uppercase leading-4 tracking-wide text-amber-200/90 ${className}`}>{tx("sim bot")}</span>
  );
}
