// Trade-up contracts, the upgrader and case battles. Pure functions: the demo store applies the results.
// All items and the demo balance involved are fictional and have no monetary value.
import { cases, skins } from "@/lib/data/catalog";
import { itemValue } from "@/lib/economy";
import { cachedPools, rollDrop, tierOf, type Tier } from "@/lib/odds";
import type { Skin } from "@/types/catalog";

const caseMap = new Map(cases.map((c) => [c.id, c]));

// ---------- Trade-up contracts ----------
/** How many items of one tier a contract needs. Covert → knife/gloves takes 5, like CS2's 2025 trade-up rule. */
export const CONTRACT_SIZE: Partial<Record<Tier, number>> = { "Mil-Spec": 10, Restricted: 10, Classified: 10, Covert: 5 };
export const NEXT_TIER: Partial<Record<Tier, Tier>> = { "Mil-Spec": "Restricted", Restricted: "Classified", Classified: "Covert", Covert: "Gold" };

export type ContractInput = { skinId: string; caseId: string | null };

/** Items an input can turn into: the next tier of the case it came from, or of the whole catalogue. */
function outputPool(caseId: string | null, tier: Tier): Skin[] {
  const c = caseId ? caseMap.get(caseId) : undefined;
  const pool = c ? cachedPools(c).find((p) => p.tier === tier)?.items : undefined;
  return pool && pool.length ? pool : skins.filter((s) => tierOf(s) === tier);
}

export function contractTier(inputs: ContractInput[]): Tier | null {
  const t = new Set(inputs.map((i) => tierOf(skins.find((s) => s.id === i.skinId)!)));
  if (t.size !== 1) return null;
  const tier = [...t][0];
  return tier && NEXT_TIER[tier] ? tier : null;
}

/** Each input has an equal share; within its share every item of its output pool is equally likely. */
export function contractOutcomes(inputs: ContractInput[]): { skin: Skin; chance: number }[] {
  const tier = contractTier(inputs);
  if (!tier) return [];
  const next = NEXT_TIER[tier]!;
  const odds = new Map<string, number>();
  for (const input of inputs) {
    const pool = outputPool(input.caseId, next);
    for (const s of pool) odds.set(s.id, (odds.get(s.id) ?? 0) + 100 / inputs.length / pool.length);
  }
  return [...odds].map(([id, chance]) => ({ skin: skins.find((s) => s.id === id)!, chance })).sort((a, b) => b.chance - a.chance || itemValue(b.skin.id) - itemValue(a.skin.id));
}

export function rollContract(inputs: ContractInput[], rng: () => number = Math.random): { skin: Skin; caseId: string | null } {
  const tier = contractTier(inputs)!;
  const source = inputs[Math.floor(rng() * inputs.length)];
  const pool = outputPool(source.caseId, NEXT_TIER[tier]!);
  return { skin: pool[Math.floor(rng() * pool.length)], caseId: source.caseId };
}

// ---------- Upgrader ----------
/** The upgrader keeps 10 % of the value, like case prices, and never offers more than a 75 % chance. */
export const UPGRADE_EDGE = 0.9;
export const MAX_UPGRADE_CHANCE = 75;
export const MIN_UPGRADE_CHANCE = 1;
export const MAX_UPGRADE_INPUTS = 5;

/** Chance in % of turning items worth `input` coins into an item worth `target` coins. */
export function upgradeChance(input: number, target: number) {
  if (target <= input || input <= 0) return 0;
  return Math.min(MAX_UPGRADE_CHANCE, (input / target) * 100 * UPGRADE_EDGE);
}

/**
 * Bonus zones sit on the wheel right after the win zone, inside the losing part, so they never take
 * anything away from the win chance. One roll in [0, 100) decides everything:
 *   [0, chance)                     win the target
 *   [chance, +BOOST)                Boost: your next upgrade gets ×1.2 chance (still capped at 75 %)
 *   [.., +DEFUSE)                   Defuse kit: 25 % of what you put in comes back as demo balance
 *   rest                            lose
 * Long-run return stays below 100 % (about 91–92 % of what you put in).
 */
/** Wheel spin length; the prize is credited when it ends. */
export const UPGRADE_SPIN_MS = 4400;
export const UPGRADE_BOOST_ZONE = 3;
export const UPGRADE_DEFUSE_ZONE = 4;
export const UPGRADE_BOOST_MULT = 1.2;
export const UPGRADE_DEFUSE_BACK = 0.25;
export type UpgradeOutcome = "win" | "boost" | "defuse" | "lose";

export function upgradeOutcome(roll: number, chance: number): UpgradeOutcome {
  if (roll < chance) return "win";
  if (roll < chance + UPGRADE_BOOST_ZONE) return "boost";
  if (roll < chance + UPGRADE_BOOST_ZONE + UPGRADE_DEFUSE_ZONE) return "defuse";
  return "lose";
}

export function boostedChance(chance: number) {
  return Math.min(MAX_UPGRADE_CHANCE, chance * UPGRADE_BOOST_MULT);
}

export function upgradeTargets(input: number) {
  return skins
    .filter((s) => tierOf(s) !== null || s.goldTier)
    .map((s) => ({ skin: s, value: itemValue(s.id), chance: upgradeChance(input, itemValue(s.id)) }))
    .filter((t) => t.value > input && t.chance >= MIN_UPGRADE_CHANCE)
    .sort((a, b) => a.value - b.value);
}

// ---------- Case battles ----------
export const BATTLE_MAX_ROUNDS = 30;
/**
 * Borrow: join for a fraction of the price. With borrow b you pay (1 - b) of the cases and, if you win,
 * receive (1 - b) of the pot as demo balance instead of the items. Same odds, smaller stake and payout.
 * Nothing is owed afterwards; it is all fictional demo money.
 */
export const BATTLE_BORROW_STEPS = [0, 0.2, 0.4, 0.6, 0.8] as const;
export const battleStake = (cost: number, borrow: number) => Math.round(cost * (1 - borrow));
/** classic: highest total takes everything · crazy: lowest total takes everything. */
export type BattleMode = "classic" | "crazy";
export const BATTLE_BOT_NAMES = ["Bot Alpha", "Bot Bravo", "Bot Charlie", "Bot Delta", "Bot Echo", "Bot Foxtrot"];

export type BattleResult = {
  mode: BattleMode;
  caseIds: string[];
  players: string[]; // index 0 is you, the others are demo bots
  drops: string[][]; // drops[round][player] = skin id
  totals: number[];
  winner: number;
  /** Share of your entry that was borrowed (0 = full entry, items go to the winner). */
  borrow?: number;
};

/**
 * Everyone opens the same cases with each case's item odds (demo-balance outcomes only apply to single
 * openings). Classic: highest total takes every item; crazy: lowest total does. Ties go to a random tied player.
 */
export function simulateBattle(caseIds: string[], bots: number, you: string, rng: () => number = Math.random, mode: BattleMode = "classic", names: string[] = BATTLE_BOT_NAMES): BattleResult {
  const players = you ? [you, ...names.slice(0, bots)] : names.slice(0, bots + 1);
  const drops = caseIds.map((id) => players.map(() => rollDrop(cachedPools(caseMap.get(id)!), rng).id));
  const totals = players.map((_, p) => drops.reduce((sum, round) => sum + itemValue(round[p]), 0));
  const best = mode === "crazy" ? Math.min(...totals) : Math.max(...totals);
  const tied = totals.map((t, i) => (t === best ? i : -1)).filter((i) => i >= 0);
  return { mode, caseIds, players, drops, totals, winner: tied[Math.floor(rng() * tied.length)] };
}
