"use client";

import { rarityHex } from "@/components/skin-art";
import { formatMoney } from "@/lib/economy";
import type { CaseRoll } from "@/lib/odds";
import { useT } from "@/components/i18n";

export const GOLD = "#ffd23f";

export const isGold = (r: CaseRoll) => r.kind === "item" && !!r.skin.goldTier;
export const rollColor = (r: CaseRoll) => (r.kind === "cash" ? r.cash.color : r.skin.goldTier ? GOLD : rarityHex(r.skin.rarity));

/** The yellow "exclusive item" card: like CS2, a knife or gloves stays hidden on the reel until revealed. */
export function GoldMystery({ compact = false }: { compact?: boolean }) {
  const tx = useT();
  return (
    <div className="gold-mystery relative grid h-full w-full place-items-center overflow-hidden rounded-[10px]">
      <span className="gold-mystery-rays" aria-hidden="true" />
      <span className="gold-mystery-shine" aria-hidden="true" />
      <span className="gold-corner left-1 top-1 border-l border-t" aria-hidden="true" />
      <span className="gold-corner right-1 top-1 border-r border-t" aria-hidden="true" />
      <span className="gold-corner bottom-1 left-1 border-b border-l" aria-hidden="true" />
      <span className="gold-corner bottom-1 right-1 border-b border-r" aria-hidden="true" />
      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 64 64" className={`gold-emblem ${compact ? "h-9 w-9" : "h-14 w-14"}`} aria-hidden="true">
          <defs>
            <linearGradient id="gm-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff7c9" /><stop offset=".45" stopColor="#ffd23f" /><stop offset="1" stopColor="#b47400" /></linearGradient>
          </defs>
          <polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill="#140e02" stroke="url(#gm-gold)" strokeWidth="2.5" />
          <polygon points="32,10 51,21 51,43 32,54 13,43 13,21" fill="none" stroke="#ffd23f" strokeOpacity=".28" strokeWidth="1" />
          <polygon points="25,40 44,15.5 48.5,17.5 29.5,44" fill="url(#gm-gold)" />
          <path d="M23 38.5 L31 45.5" stroke="#ffd23f" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="18,48 24.5,42.5 27.5,45.5 21.5,51.5" fill="#d99a00" />
          <circle cx="32" cy="32" r="1.6" fill="#fff7c9" />
        </svg>
        <div className={`gold-text mt-1 font-black uppercase leading-tight tracking-[.16em] ${compact ? "text-[8px]" : "text-[10px]"}`}>{tx("★ Rare special")}</div>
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
  const tx = useT();
  const color = rollColor(entry);
  const mystery = hideGold && isGold(entry);
  const goldShown = !mystery && isGold(entry);
  return (
    <div
      className={`drop-tile relative shrink-0 overflow-hidden rounded-xl border transition-all duration-500 ${goldShown ? "gold-revealed" : ""} ${state === "win" ? `z-10 scale-[1.06] ${mystery ? "gold-charge" : "winner-flash"}` : ""} ${state === "dim" ? "opacity-30 saturate-50" : ""}`}
      style={{ width, height, borderColor: `${color}${state === "win" ? "cc" : "33"}`, background: goldShown ? "radial-gradient(90% 80% at 50% 40%, #6b4a0055, #17120a 70%), #120e05" : `linear-gradient(180deg, #16231c 0%, #13141c 55%, ${color}2e 100%)`, ["--win" as string]: color }}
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
                <div className={`w-full truncate text-center font-semibold text-white/55 ${compact ? "text-[9px]" : "text-[11px]"}`}>{tx(entry.cash.label)}</div>
                <div className={`w-full truncate pb-2 text-center font-black tabular-nums ${compact ? "text-[10px]" : "text-xs"}`}>{formatMoney(entry.cash.amount)}</div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
