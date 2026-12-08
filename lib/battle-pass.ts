// Season battle pass. Free for everyone: there is no paid track and nothing can be bought.
// A season lasts one calendar month; pass XP comes from playing, and each tier unlocks a reward
// (demo balance, prize-wheel spins, a free case opening, a catalogue item or a profile title).
import { cases, skins } from "@/lib/data/catalog";
import { itemValue } from "@/lib/economy";
import { tierOf } from "@/lib/odds";
import type { WheelKind } from "@/lib/wheel";

export const PASS_TIERS = 30;
export const PASS_XP_PER_TIER = 500;

/** Pass XP for each activity (shown on the pass page). */
export const passXp = {
  caseOpened: 20,
  battle: 40,
  upgrade: 25,
  contract: 25,
  aimRound: 30,
  checkIn: 50,
  mission: 60,
  weekly: 250
} as const;

/** Season key, e.g. "2026-12" (local time). */
export const seasonKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
/** Season 1 is December 2026. */
export function seasonNumber(key = seasonKey()) {
  const [y, m] = key.split("-").map(Number);
  return Math.max(1, (y - 2026) * 12 + (m - 12) + 1);
}
/** When the current season ends (start of next month, local time). */
export function seasonEnd(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
}

export type PassReward =
  | { kind: "coins"; amount: number }
  | { kind: "case"; caseId: string }
  | { kind: "item"; skinId: string }
  | { kind: "title"; title: string }
  | { kind: "spin"; wheel: WheelKind; count: number };

/** Cosmetic titles; the season number is filled in by the page. */
export const passTitles: Record<number, string> = { 5: "Recruit", 15: "Contender", 25: "Elite", 30: "Season {0} legend" };

/** Small deterministic hash so every player gets the same rewards in a season. */
function seeded(key: string, salt: string) {
  let h = 2166136261;
  for (const c of key + salt) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
const pick = <T,>(list: T[], key: string, salt: string) => list[seeded(key, salt) % list.length];

function rewardsFor(key: string): PassReward[] {
  const byPrice = [...cases].sort((a, b) => a.coinCost - b.coinCost);
  const band = (lo: number, hi: number) => byPrice.slice(Math.floor(byPrice.length * lo), Math.max(Math.floor(byPrice.length * lo) + 1, Math.floor(byPrice.length * hi)));
  const ofTier = (t: string) => skins.filter((s) => tierOf(s) === t);
  // The finale is a knife or gloves from the middle of the price range: a real highlight of the season.
  const gold = ofTier("Gold").sort((a, b) => itemValue(a.id) - itemValue(b.id));
  // Covert items worth showing off: the upper half by price.
  const covert = ofTier("Covert").sort((a, b) => itemValue(a.id) - itemValue(b.id));
  const caseTiers: Record<number, [number, number]> = { 4: [0.1, 0.35], 9: [0.25, 0.5], 14: [0.4, 0.65], 19: [0.55, 0.8], 24: [0.65, 0.9], 29: [0.8, 1] };
  const spinTiers: Record<number, [WheelKind, number]> = { 2: ["basic", 1], 6: ["basic", 2], 11: ["basic", 2], 13: ["gold", 1], 16: ["basic", 3], 21: ["gold", 1], 23: ["basic", 3], 26: ["gold", 2] };
  const list: PassReward[] = [];
  for (let tier = 1; tier <= PASS_TIERS; tier++) {
    if (passTitles[tier] && tier !== 30) list.push({ kind: "title", title: passTitles[tier] });
    else if (spinTiers[tier]) list.push({ kind: "spin", wheel: spinTiers[tier][0], count: spinTiers[tier][1] });
    else if (caseTiers[tier]) list.push({ kind: "case", caseId: pick(band(...caseTiers[tier]), key, `case-${tier}`).id });
    else if (tier === 8) list.push({ kind: "item", skinId: pick(ofTier("Restricted"), key, "item-8").id });
    else if (tier === 10 || tier === 18) list.push({ kind: "item", skinId: pick(ofTier("Classified"), key, `item-${tier}`).id });
    else if (tier === 20 || tier === 27) list.push({ kind: "item", skinId: pick(covert.slice(Math.floor(covert.length / 2)), key, `item-${tier}`).id });
    else if (tier === 30) list.push({ kind: "item", skinId: pick(gold.slice(Math.floor(gold.length * 0.25), Math.max(Math.floor(gold.length * 0.25) + 1, Math.floor(gold.length * 0.6))), key, "item-30").id });
    else list.push({ kind: "coins", amount: tier === 28 ? 15000 : 1000 + 150 * tier });
  }
  return list;
}

const cache = new Map<string, PassReward[]>();
/** Rewards of a season, tier 1 first. */
export function seasonRewards(key = seasonKey()) {
  if (!cache.has(key)) cache.set(key, rewardsFor(key));
  return cache.get(key)!;
}

/** Tier reached for an amount of pass XP (0 = none yet). */
export const passTier = (xp: number) => Math.min(PASS_TIERS, Math.floor(xp / PASS_XP_PER_TIER));
