// Wear (exterior) and float of an item, like CS2. Every drop gets one: Factory New, Minimal Wear, Field-Tested,
// Well-Worn or Battle-Scarred, each with its own market reference price (lib/data/wear-prices.ts).
import { wearData } from "@/lib/data/wear-prices";

export type Wear = "FN" | "MW" | "FT" | "WW" | "BS";
export const WEARS: Wear[] = ["FN", "MW", "FT", "WW", "BS"];
export const wearName: Record<Wear, string> = { FN: "Factory New", MW: "Minimal Wear", FT: "Field-Tested", WW: "Well-Worn", BS: "Battle-Scarred" };
/** Float range of each wear tier. */
export const WEAR_RANGES: Record<Wear, [number, number]> = { FN: [0, 0.07], MW: [0.07, 0.15], FT: [0.15, 0.38], WW: [0.38, 0.45], BS: [0.45, 1] };
/**
 * Weight of each wear tier: the better the wear, the rarer it is (FN 3 · MW 9 · FT 20 · WW 28 · BS 40).
 * A skin only drops in the wears its float range covers; the weights of those wears are renormalised to
 * 100 %, so the order always holds: Factory New is the rarest wear of every skin, Battle-Scarred (or the
 * worst wear it exists in) the most common. The float is uniform inside the tier.
 */
export const WEAR_TIER_SHARE: Record<Wear, number> = { FN: 3, MW: 9, FT: 20, WW: 28, BS: 40 };

const byName = new Map<string, Wear>(WEARS.map((w) => [wearName[w], w]));
export const wearFromName = (name: string | null | undefined): Wear | null => (name ? byName.get(name) ?? null : null);
export const isWear = (w: unknown): w is Wear => typeof w === "string" && (WEARS as string[]).includes(w);

export type WearOdds = { wear: Wear; chance: number; lo: number; hi: number; usd: number };
const oddsCache = new Map<string, WearOdds[]>();

/** Wears an item can drop in, with their chance in % (adds up to 100), float range and reference price. */
export function wearOdds(skinId: string): WearOdds[] {
  const cached = oddsCache.get(skinId);
  if (cached) return cached;
  const d = wearData[skinId];
  const rows: (WearOdds & { weight: number })[] = [];
  if (d) {
    const [min, max] = d.f;
    for (const w of WEARS) {
      const [a, b] = WEAR_RANGES[w];
      const lo = Math.max(a, min), hi = Math.min(b, max);
      const usd = d.p[w];
      if (hi <= lo || usd == null) continue;
      rows.push({ wear: w, weight: WEAR_TIER_SHARE[w], lo, hi, usd, chance: 0 });
    }
  }
  const total = rows.reduce((a, r) => a + r.weight, 0);
  const out = rows.map(({ weight, ...r }) => ({ ...r, chance: (weight / total) * 100 }));
  oddsCache.set(skinId, out);
  return out;
}

export function wearUsd(skinId: string, wear: Wear): number | undefined {
  return wearData[skinId]?.p[wear];
}

/** Average reference price over the wears an item drops in (what one random drop is worth on average). */
export function expectedWearUsd(skinId: string): number | undefined {
  const odds = wearOdds(skinId);
  if (!odds.length) return undefined;
  return odds.reduce((a, o) => a + (o.chance / 100) * o.usd, 0);
}

/** Rolls the wear and float of one drop with the odds above. Null for items without wear data. */
export function rollWear(skinId: string, rng: () => number = Math.random): { wear: Wear; float: number } | null {
  const odds = wearOdds(skinId);
  if (!odds.length) return null;
  let r = rng() * 100;
  for (const o of odds) {
    if (r < o.chance) return { wear: o.wear, float: o.lo + rng() * (o.hi - o.lo) };
    r -= o.chance;
  }
  const last = odds[odds.length - 1];
  return { wear: last.wear, float: last.lo + rng() * (last.hi - last.lo) };
}

/** A float inside the tier of a given wear (used when a specific wear is won, e.g. an upgrade target). */
export function floatFor(skinId: string, wear: Wear, rng: () => number = Math.random): number {
  const o = wearOdds(skinId).find((x) => x.wear === wear);
  const [lo, hi] = o ? [o.lo, o.hi] : WEAR_RANGES[wear];
  return lo + rng() * (hi - lo);
}
