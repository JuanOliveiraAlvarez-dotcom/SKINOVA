// Season battle pass. Free for everyone: there is no paid track and nothing can be bought.
// A season lasts one calendar month; pass XP comes from playing, and each tier unlocks a reward
// (demo balance, a free case opening, a catalogue item or a profile title).
import { cases, skins } from "@/lib/data/catalog";
import { itemValue } from "@/lib/economy";
import { tierOf } from "@/lib/odds";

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
  | { kind: "title"; title: string };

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
  // The Gold reward is one of the cheaper knives/gloves, so the season finale feels special without flooding value.
  const gold = ofTier("Gold").sort((a, b) => itemValue(a.id) - itemValue(b.id));
  const caseTiers: Record<number, [number, number]> = { 4: [0, 0.25], 9: [0.15, 0.4], 14: [0.3, 0.55], 19: [0.45, 0.7], 24: [0.6, 0.85], 29: [0.75, 0.95] };
  const list: PassReward[] = [];
  for (let tier = 1; tier <= PASS_TIERS; tier++) {
    if (passTitles[tier] && tier !== 30) list.push({ kind: "title", title: passTitles[tier] });
    else if (caseTiers[tier]) list.push({ kind: "case", caseId: pick(band(...caseTiers[tier]), key, `case-${tier}`).id });
    else if (tier === 10) list.push({ kind: "item", skinId: pick(ofTier("Restricted"), key, "item-10").id });
    else if (tier === 20) list.push({ kind: "item", skinId: pick(ofTier("Classified"), key, "item-20").id });
    else if (tier === 27) list.push({ kind: "item", skinId: pick(ofTier("Covert"), key, "item-27").id });
    else if (tier === 30) list.push({ kind: "item", skinId: pick(gold.slice(0, Math.max(1, Math.ceil(gold.length / 4))), key, "item-30").id });
    else list.push({ kind: "coins", amount: 300 + 40 * tier });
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
