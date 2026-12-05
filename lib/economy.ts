// Demo economy. Every item has an approximate market reference price in USD (a fixed snapshot, see
// lib/data/prices.ts). Inside SKINOVA that reference only sets a value in fictional Nova Coins:
// Balances are stored in cents of a demo dollar that cannot be deposited, withdrawn or exchanged for anything real.
import { referencePrices, PRICE_SNAPSHOT } from "@/lib/data/prices";
import { cachedPools } from "@/lib/odds";
import type { CaseItem, Skin } from "@/types/catalog";

export { PRICE_SNAPSHOT };
export const COINS_PER_USD = 100;
/** A case costs its expected content value plus 10 %, so opening is never a guaranteed profit. */
export const CASE_MARGIN = 1.1;

export function itemUsd(skinId: string): number {
  return referencePrices[skinId]?.price ?? 0;
}

export function itemWear(skinId: string): string | null {
  return referencePrices[skinId]?.wear ?? null;
}

/** Demo value in cents: what selling the item inside the simulator pays. */
export function itemValue(skinId: string): number {
  return Math.max(1, Math.round(itemUsd(skinId) * COINS_PER_USD));
}

export function caseExpectedValue(item: CaseItem): number {
  return cachedPools(item).reduce((sum, pool) => {
    if (!pool.items.length) return sum;
    const avg = pool.items.reduce((a, s) => a + itemValue(s.id), 0) / pool.items.length;
    return sum + (pool.chance / 100) * avg;
  }, 0);
}

const rangeCache = new Map<string, { min: number; max: number }>();
export function caseValueRange(item: CaseItem) {
  if (!rangeCache.has(item.id)) {
    const values = cachedPools(item).flatMap((p) => p.items.map((s) => itemValue(s.id)));
    rangeCache.set(item.id, { min: Math.min(...values), max: Math.max(...values) });
  }
  return rangeCache.get(item.id)!;
}

export const formatUsd = (usd: number) =>
  `$${usd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** USD reference for an amount in cents (display only). */
export const coinsToUsd = (coins: number) => coins / COINS_PER_USD;

/** Demo balance in cents → "$1,234.56". */
export const formatMoney = (cents: number) => formatUsd(Math.round(cents) / 100);

export function sumValue(ids: string[]) {
  return ids.reduce((a, id) => a + itemValue(id), 0);
}

const topCache = new Map<string, Skin[]>();
/** The most valuable items a case can drop (unique), for previews. */
export function caseTopItems(item: CaseItem, n = 3): Skin[] {
  if (!topCache.has(item.id)) {
    const own = cachedPools(item).filter((p) => !p.fromCatalogue).flatMap((p) => p.items);
    const pool = own.length >= n ? own : cachedPools(item).flatMap((p) => p.items);
    topCache.set(item.id, [...new Map(pool.map((s) => [s.id, s])).values()].sort((a, b) => itemValue(b.id) - itemValue(a.id)).slice(0, 8));
  }
  return topCache.get(item.id)!.slice(0, n);
}
