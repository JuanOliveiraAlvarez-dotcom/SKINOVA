"use client";

import { Star } from "lucide-react";
import { rarityHex } from "@/components/skin-art";
import { formatMoney } from "@/lib/economy";
import type { CaseRoll } from "@/lib/odds";

export const GOLD = "#ffd23f";

export const isGold = (r: CaseRoll) => r.kind === "item" && !!r.skin.goldTier;
export const rollColor = (r: CaseRoll) => (r.kind === "cash" ? r.cash.color : r.skin.goldTier ? GOLD : rarityHex(r.skin.rarity));

/** The yellow "exclusive item" card: like CS2, a knife or gloves stays hidden on the reel until revealed. */
export function GoldMystery({ compact = false }: { compact?: boolean }) {
  return (
    <div className="gold-mystery relative grid h-full w-full place-items-center overflow-hidden rounded-[10px]">
      <span className="gold-mystery-shine" aria-hidden="true" />
      <div className="relative text-center">
        <Star className={`mx-auto fill-[#3a2600] text-[#3a2600] ${compact ? "h-7 w-7" : "h-10 w-10"}`} strokeWidth={1.5} />
        <div className={`mt-1 font-black uppercase leading-tight tracking-[.12em] text-[#3a2600] ${compact ? "text-[8px]" : "text-[10px]"}`}>Exclusive<br />item</div>
      </div>
    </div>
  );
}

/**
 * Drop card used on every reel. `hideGold` shows knives/gloves as the yellow mystery card.
 * state: "win" lights the card up, "dim" fades it when another card won.
 */
export function DropCard({ entry, width, height, state = "idle", hideGold = true, compact = false }: {
  entry: CaseRoll; width: number | string; height: number; state?: "idle" | "win" | "dim"; hideGold?: boolean; compact?: boolean;
}) {
  const color = rollColor(entry);
  const mystery = hideGold && isGold(entry);
  return (
    <div
      className={`drop-tile relative shrink-0 overflow-hidden rounded-xl border transition-all duration-500 ${state === "win" ? `z-10 scale-[1.06] ${mystery ? "gold-charge" : "winner-flash"}` : ""} ${state === "dim" ? "opacity-30 saturate-50" : ""}`}
      style={{ width, height, borderColor: `${color}${state === "win" ? "cc" : "33"}`, background: `linear-gradient(180deg, #191b26 0%, #13141c 55%, ${color}2e 100%)`, ["--win" as string]: color }}
    >
      {mystery ? (
        <div className="absolute inset-1.5"><GoldMystery compact={compact} /></div>
      ) : (
        <>
          <span className="absolute left-1/2 top-[42%] h-[60%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-xl" style={{ background: color }} aria-hidden="true" />
          <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color, boxShadow: `0 0 14px ${color}` }} />
          <div className="relative flex h-full flex-col items-center px-2 pt-2">
            {entry.kind === "item" ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                <img src={entry.skin.image} alt="" draggable={false} className={`w-full flex-1 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,.65)] ${compact ? "max-h-[62%]" : "max-h-[64%]"}`} />
                <div className={`mt-auto w-full truncate text-center font-semibold text-white/55 ${compact ? "text-[9px]" : "text-[11px]"}`}>{entry.skin.weapon}</div>
                <div className={`w-full truncate pb-2 text-center font-bold ${compact ? "text-[10px]" : "text-xs"}`}>{entry.skin.name}</div>
              </>
            ) : (
              <>
                <div className="grid flex-1 place-items-center">
                  <div className={`grid place-items-center rounded-full border-2 font-black ${compact ? "h-10 w-10 text-lg" : "h-14 w-14 text-2xl"}`} style={{ borderColor: color, color, boxShadow: `0 0 22px ${color}66, inset 0 0 12px ${color}44` }}>$</div>
                </div>
                <div className={`w-full truncate text-center font-semibold text-white/55 ${compact ? "text-[9px]" : "text-[11px]"}`}>{entry.cash.label}</div>
                <div className={`w-full truncate pb-2 text-center font-black tabular-nums ${compact ? "text-[10px]" : "text-xs"}`}>{formatMoney(entry.cash.amount)}</div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
