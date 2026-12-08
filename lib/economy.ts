// Demo economy. A fixed market-reference snapshot (lib/data/prices.ts) sets a fictional dollar balance stored in cents.
// Demo dollars cannot be purchased, withdrawn, transferred or exchanged for anything real.
import { referencePrices, PRICE_SNAPSHOT } from "@/lib/data/prices";
import { cachedPools, caseOdds, referencePools } from "@/lib/odds";
import type { CaseItem, Skin } from "@/types/catalog";
import { wearUsd, type Wear } from "@/lib/wear";

export { PRICE_SNAPSHOT };
export const COINS_PER_USD = 100;
/** Target long-run demo-dollar return: 95 % of a case's expected item value. */
export const CASE_RETURN_TARGET = 0.95;
/** A case is priced from its expected item value at the disclosed target return. */
export const CASE_MARGIN = 1 / CASE_RETURN_TARGET;

/** Reference price in USD: of a given wear when known, otherwise the average over the wears it drops in. */
export function itemUsd(skinId: string, wear?: Wear | null): number {
  if (wear) { const w = wearUsd(skinId, wear); if (w != null) return w; }
  return referencePrices[skinId]?.price ?? 0;
}

export function itemWear(skinId: string): string | null {
  return referencePrices[skinId]?.wear ?? null;
}

/** Fictional demo-dollar amount paid when selling an item inside the simulator. */
export function itemValue(skinId: string, wear?: Wear | null): number {
  return Math.max(1, Math.round(itemUsd(skinId, wear) * COINS_PER_USD));
}

/** Average return of one opening (items + demo-balance outcomes), in cents. */
export function caseExpectedValue(item: CaseItem): number {
  return caseOdds(item).expectedValue;
}

/** Item value with the standard CS2 rarity split: the base used to price a case. */
export function caseBaseValue(item: CaseItem): number {
  return referencePools(item).reduce((sum, pool) => {
    if (!pool.items.length) return sum;
    const avg = pool.weights
      ? pool.items.reduce((a, s, i) => a + pool.weights![i] * itemValue(s.id), 0) / pool.weights.reduce((a, w) => a + w, 0)
      : pool.items.reduce((a, s) => a + itemValue(s.id), 0) / pool.items.length;
    return sum + (pool.chance / 100) * avg;
  }, 0);
}

/** Long-run expected item value as a share of the case's demo-dollar cost. */
export function caseReturnPercent(item: CaseItem): number {
  return item.coinCost > 0 ? (caseExpectedValue(item) / item.coinCost) * 100 : 0;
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

/** Convert demo-dollar cents to their informational USD reference equivalent. */
export const coinsToUsd = (coins: number) => coins / COINS_PER_USD;

/** Format an amount of fictional demo dollars stored in cents. */
export const formatMoney = (cents: number) => formatUsd(Math.round(cents) / 100);
/** Short form for tight spots: $12,345 → $12.3K, $1,234,567 → $1.23M (below $10,000 it is the full amount). */
export const formatMoneyShort = (cents: number) => {
  const d = Math.round(cents) / 100;
  if (Math.abs(d) < 10_000) return formatMoney(cents);
  // Rounded first, so $99,960 reads $100K (not $100.0K) and $999,999 reads $1.00M (not $1000K).
  const k1 = Math.round(d / 100) / 10;
  if (Math.abs(k1) < 100) return `$${k1.toFixed(1)}K`;
  const k0 = Math.round(d / 1000);
  if (Math.abs(k0) < 1000) return `$${k0}K`;
  return `$${(d / 1_000_000).toFixed(2)}M`;
};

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
