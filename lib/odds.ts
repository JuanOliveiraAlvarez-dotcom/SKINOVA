import { skins } from "@/lib/data/catalog";
import { referencePrices } from "@/lib/data/prices";
import { weaponCategory } from "@/lib/data/categories";
import type { CaseItem, Skin } from "@/types/catalog";

export type Tier = "Mil-Spec" | "Restricted" | "Classified" | "Covert" | "Gold";

// Reference CS2 rarity split. Each case starts from it and is then balanced on its own (see caseOdds).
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
function basePools(item: CaseItem): TierPool[] {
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

// ---------- Per-case balancing ----------
// Every case gets its own rarity odds plus three demo-balance outcomes (partial refund, refund, bonus).
// Odds are tuned so each case returns a fixed share of its price on average (its category's target),
// always below 100 %, so no case can be used to grow the demo balance without limit.

export type CaseCategory = "Budget" | "Standard" | "Premium" | "Event";
export type CashKind = "partial" | "refund" | "bonus";
export type CashOutcome = { kind: CashKind; label: string; multiplier: number; chance: number; amount: number; color: string };

export const categoryProfiles: Record<CaseCategory, { target: number; note: string; cash: { kind: CashKind; label: string; multiplier: number; chance: number }[] }> = {
  Budget: { target: 0.92, note: "frequent small refunds, low variance", cash: [
    { kind: "partial", label: "Half back", multiplier: 0.5, chance: 10 },
    { kind: "refund", label: "Full refund", multiplier: 1, chance: 4 },
    { kind: "bonus", label: "Double back", multiplier: 2, chance: 1 }
  ] },
  Standard: { target: 0.9, note: "balanced items and refunds", cash: [
    { kind: "partial", label: "Half back", multiplier: 0.5, chance: 8 },
    { kind: "refund", label: "Full refund", multiplier: 1, chance: 3 },
    { kind: "bonus", label: "2.5× back", multiplier: 2.5, chance: 0.8 }
  ] },
  Premium: { target: 0.88, note: "fewer refunds, more value in rare items", cash: [
    { kind: "partial", label: "Half back", multiplier: 0.5, chance: 6 },
    { kind: "refund", label: "Full refund", multiplier: 1, chance: 2 },
    { kind: "bonus", label: "Triple back", multiplier: 3, chance: 0.5 }
  ] },
  Event: { target: 0.91, note: "limited themes with a bigger bonus", cash: [
    { kind: "partial", label: "Half back", multiplier: 0.5, chance: 8 },
    { kind: "refund", label: "Full refund", multiplier: 1, chance: 3 },
    { kind: "bonus", label: "2.5× back", multiplier: 2.5, chance: 1 }
  ] }
};
const cashColor: Record<CashKind, string> = { partial: "#7d8aa8", refund: "#3fd18c", bonus: "#ffa31a" };

export function caseCategory(item: CaseItem): CaseCategory {
  if (item.eventId) return "Event";
  return item.coinCost <= 1000 ? "Budget" : item.coinCost <= 5000 ? "Standard" : "Premium";
}

const value = (id: string) => Math.max(1, Math.round((referencePrices[id]?.price ?? 0) * 100));
const avgValue = (p: TierPool) => p.items.reduce((a, s) => a + value(s.id), 0) / p.items.length;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

export type CaseOdds = { category: CaseCategory; pools: TierPool[]; cash: CashOutcome[]; expectedValue: number; returnRate: number; itemOnlyRate: number; tilt: number };

/**
 * Upper rarities are scaled by one factor t (Mil-Spec takes the rest) and t is solved so that
 * items + demo-balance outcomes return the category target. Odds are rounded to 0.001 % and the
 * rounded numbers are the ones used for rolling, so what is shown is exactly what is drawn.
 */
function balance(item: CaseItem): CaseOdds {
  const category = caseCategory(item);
  const profile = categoryProfiles[category];
  const base = basePools(item);
  const cash: CashOutcome[] = profile.cash.map((c) => ({ ...c, amount: Math.round(item.coinCost * c.multiplier), color: cashColor[c.kind] }));
  const cashChance = cash.reduce((a, c) => a + c.chance, 0);
  const cashEv = cash.reduce((a, c) => a + (c.chance / 100) * c.amount, 0);
  const itemMass = 100 - cashChance;
  const avgs = base.map(avgValue);
  const upShare = tiers.slice(1).reduce((a, t) => a + t.chance, 0) / 100;
  const weights = (t: number) => base.map((_, i) => (i === 0 ? 1 - t * upShare : (t * tiers[i].chance) / 100));
  const itemsEv = (t: number) => (itemMass / 100) * weights(t).reduce((a, w, i) => a + w * avgs[i], 0);
  const goal = profile.target * item.coinCost - cashEv;
  let lo = 0.2, hi = 0.95 / upShare;
  for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (itemsEv(mid) < goal) lo = mid; else hi = mid; }
  const tilt = (lo + hi) / 2;
  const w = weights(tilt);
  const upper = base.slice(1).map((p, i) => round3(itemMass * w[i + 1]));
  const chances = [round3(itemMass - upper.reduce((a, c) => a + c, 0)), ...upper];
  const pools = base.map((p, i) => ({ ...p, chance: chances[i] }));
  const expectedValue = pools.reduce((a, p) => a + (p.chance / 100) * avgValue(p), 0) + cashEv;
  const itemsOnly = pools.reduce((a, p) => a + (p.chance / itemMass) * avgValue(p), 0);
  return { category, pools, cash, expectedValue, returnRate: expectedValue / item.coinCost, itemOnlyRate: itemsOnly / item.coinCost, tilt };
}

const oddsCache = new Map<string, CaseOdds>();
export function caseOdds(item: CaseItem): CaseOdds {
  if (!oddsCache.has(item.id)) oddsCache.set(item.id, balance(item));
  return oddsCache.get(item.id)!;
}

/** Balanced item pools of a case (chances in % of one opening; they sum to 100 minus the cash outcomes). */
export function casePools(item: CaseItem): TierPool[] {
  return caseOdds(item).pools;
}

/** Item odds with the standard CS2 split, used only to set a case's price. */
export function referencePools(item: CaseItem): TierPool[] {
  return basePools(item);
}

export type CaseRoll = { kind: "item"; skin: Skin } | { kind: "cash"; cash: CashOutcome };

/** One opening: a demo-balance outcome or an item, using exactly the published odds. */
export function rollCase(item: CaseItem, rng: () => number = Math.random): CaseRoll {
  const { cash, pools } = caseOdds(item);
  let roll = rng() * 100;
  for (const c of cash) {
    if (roll < c.chance) return { kind: "cash", cash: c };
    roll -= c.chance;
  }
  for (const pool of pools) {
    if (roll < pool.chance) return { kind: "item", skin: pool.items[Math.floor(rng() * pool.items.length)] };
    roll -= pool.chance;
  }
  const last = pools[pools.length - 1];
  return { kind: "item", skin: last.items[Math.floor(rng() * last.items.length)] };
}

/** Chance (in %) of one specific item dropping from the case. */
export function itemChance(pool: TierPool) {
  return pool.chance / pool.items.length;
}

/** An item only (cash outcomes excluded, item odds renormalised). Used by battles, filler cards and bots. */
export function rollDrop(pools: TierPool[], rng: () => number = Math.random): Skin {
  let roll = rng() * pools.reduce((a, p) => a + p.chance, 0);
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
