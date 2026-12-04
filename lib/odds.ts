import { skins } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import type { CaseItem, Skin } from "@/types/catalog";

export type Tier = "Mil-Spec" | "Restricted" | "Classified" | "Covert" | "Gold";

// Published CS2 case odds. They are identical for every case; only the item pool and price change.
export const tiers: { tier: Tier; chance: number; color: string; label: string }[] = [
  { tier: "Mil-Spec", chance: 79.92, color: "#4b69ff", label: "Mil-Spec" },
  { tier: "Restricted", chance: 15.98, color: "#8847ff", label: "Restricted" },
  { tier: "Classified", chance: 3.2, color: "#d32ce6", label: "Classified" },
  { tier: "Covert", chance: 0.64, color: "#eb4b4b", label: "Covert" },
  { tier: "Gold", chance: 0.26, color: "#f6d477", label: "★ Knife / Gloves" }
];

export function tierOf(skin: Skin): Tier | null {
  if (skin.goldTier) return "Gold";
  if (skin.caseEligible === false) return null;
  return ["Mil-Spec", "Restricted", "Classified", "Covert"].includes(skin.rarity) ? (skin.rarity as Tier) : null;
}

/** fallback: null when the case has its own items in the tier, otherwise a description of where drops come from. */
export type TierPool = { tier: Tier; chance: number; color: string; label: string; items: Skin[]; fromCatalogue: boolean; fallback: string | null };

/**
 * Items that can drop from a case, grouped by tier. A tier with no case-specific items falls back to
 * catalogue items of the same weapon types as the case (e.g. rifles for RIFLE LAB), then to the whole catalogue.
 */
export function casePools(item: CaseItem): TierPool[] {
  const own = skins.filter((skin) => item.featuredSkinIds.includes(skin.id));
  const types = new Set(own.filter((skin) => !skin.goldTier).map((skin) => weaponCategory(skin.weapon)));
  return tiers.map((t) => {
    const inCase = own.filter((skin) => tierOf(skin) === t.tier);
    if (inCase.length > 0) return { ...t, items: inCase, fromCatalogue: false, fallback: null };
    const sameType = skins.filter((skin) => tierOf(skin) === t.tier && types.has(weaponCategory(skin.weapon)));
    if (t.tier !== "Gold" && sameType.length > 0) {
      return { ...t, items: sameType, fromCatalogue: true, fallback: `any of ${sameType.length} catalogue ${[...types].join(" / ").toLowerCase()}` };
    }
    const all = skins.filter((skin) => tierOf(skin) === t.tier);
    return { ...t, items: all, fromCatalogue: true, fallback: `any of ${all.length} catalogue items` };
  });
}

/** Chance (in %) of one specific item dropping from the case. */
export function itemChance(pool: TierPool) {
  return pool.chance / pool.items.length;
}

export function rollDrop(pools: TierPool[], rng: () => number = Math.random): Skin {
  let roll = rng() * 100;
  for (const pool of pools) {
    if (roll < pool.chance) return pool.items[Math.floor(rng() * pool.items.length)];
    roll -= pool.chance;
  }
  const last = pools[pools.length - 1];
  return last.items[Math.floor(rng() * last.items.length)];
}

const poolCache = new Map<string, TierPool[]>();
/** Memoised casePools – case contents are static. */
export function cachedPools(item: CaseItem): TierPool[] {
  if (!poolCache.has(item.id)) poolCache.set(item.id, casePools(item));
  return poolCache.get(item.id)!;
}

export const tierRank: Record<Tier, number> = { "Mil-Spec": 0, Restricted: 1, Classified: 2, Covert: 3, Gold: 4 };

export function tierColor(tier: Tier) {
  return tiers.find((t) => t.tier === tier)!.color;
}

export function formatChance(value: number) {
  if (value >= 1) return `${value.toFixed(2)}%`;
  if (value >= 0.01) return `${value.toFixed(3)}%`;
  return `${value.toFixed(4)}%`;
}
