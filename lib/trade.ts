// Trade-up contracts, the upgrader and case battles. Pure functions: the demo store applies the results.
// All items and the demo balance involved are fictional and have no monetary value.
import { cases, skins } from "@/lib/data/catalog";
import { itemValue } from "@/lib/economy";
import { cachedPools, rollDrop, tierOf, type Tier } from "@/lib/odds";
import type { Skin } from "@/types/catalog";
import { rollWear, wearOdds, type Wear } from "@/lib/wear";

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
/** Down to 0.1 %: targets up to ×900 your stake (the chance always shows before you confirm). */
export const MIN_UPGRADE_CHANCE = 0.1;
export const MAX_UPGRADE_INPUTS = 5;

/** Chance in % of turning items worth `input` coins into an item worth `target` coins. */
export function upgradeChance(input: number, target: number) {
  if (target <= input || input <= 0) return 0;
  return Math.min(MAX_UPGRADE_CHANCE, (input / target) * 100 * UPGRADE_EDGE);
}

/**
 * Wheel layout. One roll in [0, 100) is the needle position (0 = 12 o'clock, clockwise):
 *   win      centred on 12 o'clock: [100 - chance/2, 100) and [0, chance/2)
 *   Boost    right after the win zone: [chance/2, chance/2 + 3) → next upgrade gets ×1.2 chance
 *   Defuse   small fixed zone at 6 o'clock: [48, 52) → automatic upgrade: your upgrade is re-spun at the same
 *            chance; if it hits, the weapon keeps climbing with automatic 50 % spins (each win swaps it for a
 *            pricier version, ≈ ×1.4: better wear of the same skin first, then the same weapon). The first miss
 *            stops the climb and you keep the last item won (at most 10 climbs).
 *   rest     lose
 * The zones never overlap (chance ≤ 75 → win + Boost end by 40.5). Long-run return ≈ 96–97 % of the stake.
 */
/** Wheel spin length; the prize is credited when it ends. */
export const UPGRADE_SPIN_MS = 3400;
/** Length of each automatic Defuse streak spin. */
export const UPGRADE_STREAK_SPIN_MS = 1500;
export const UPGRADE_BOOST_ZONE = 3;
export const UPGRADE_DEFUSE_ZONE = 4;
/** Centre of the Defuse zone: the bottom of the wheel. */
export const UPGRADE_DEFUSE_AT = 50;
export const UPGRADE_BOOST_MULT = 1.2;
/** Chance of each automatic climb step after the Defuse re-spin hits. */
export const UPGRADE_STREAK_CHANCE = 50;
/** Each climb step aims at an item worth about this much more. */
export const UPGRADE_CLIMB_MULT = 1.4;
export const UPGRADE_STREAK_MAX = 10;
export type UpgradeOutcome = "win" | "boost" | "defuse" | "lose";

export const inWinZone = (pos: number, chance: number) => pos < chance / 2 || pos >= 100 - chance / 2;

export function upgradeZones(chance: number) {
  return {
    winFrom: 100 - chance / 2, winTo: chance / 2,
    boostFrom: chance / 2, boostTo: chance / 2 + UPGRADE_BOOST_ZONE,
    defuseFrom: UPGRADE_DEFUSE_AT - UPGRADE_DEFUSE_ZONE / 2, defuseTo: UPGRADE_DEFUSE_AT + UPGRADE_DEFUSE_ZONE / 2
  };
}

export function upgradeOutcome(pos: number, chance: number): UpgradeOutcome {
  const z = upgradeZones(chance);
  if (inWinZone(pos, chance)) return "win";
  if (pos >= z.boostFrom && pos < z.boostTo) return "boost";
  if (pos >= z.defuseFrom && pos < z.defuseTo) return "defuse";
  return "lose";
}

export type ClimbItem = { skinId: string; wear: Wear | null; value: number };
/** The Defuse auto-upgrade: needle positions, the chance of each spin and the item each spin aims at. */
export type DefuseClimb = { rolls: number[]; chances: number[]; items: ClimbItem[] };

/** Next rung of the climb: ×1.3–2 the value, same skin (better wear) first, then the same weapon, closest to ×1.4. */
export function nextClimb(cur: ClimbItem): ClimbItem | null {
  const weapon = skins.find((s) => s.id === cur.skinId)?.weapon;
  const goal = cur.value * UPGRADE_CLIMB_MULT;
  const pool = targetVariants.filter((t) => t.value >= cur.value * 1.3 && t.value <= cur.value * 2);
  if (!pool.length) return null;
  const rank = (t: (typeof pool)[number]) => (t.skin.id === cur.skinId ? 0 : t.skin.weapon === weapon ? 1 : 2);
  const best = [...pool].sort((a, b) => rank(a) - rank(b) || Math.abs(a.value - goal) - Math.abs(b.value - goal))[0];
  return { skinId: best.skin.id, wear: best.wear, value: best.value };
}

/** Decides the whole Defuse auto-upgrade up front: re-spin at `chance`, then 50 % climbs until the first miss. */
export function defuseClimb(target: ClimbItem, chance: number, rng: () => number = Math.random): DefuseClimb {
  const out: DefuseClimb = { rolls: [], chances: [], items: [] };
  let aim: ClimbItem | null = target;
  let c = chance;
  while (aim && out.rolls.length <= UPGRADE_STREAK_MAX) {
    const pos = rng() * 100;
    out.rolls.push(pos); out.chances.push(c); out.items.push(aim);
    if (!inWinZone(pos, c)) break;
    aim = nextClimb(aim);
    c = UPGRADE_STREAK_CHANCE;
  }
  return out;
}

/** The item kept at the end of a climb: the last one won (null if the re-spin missed). */
export function climbPrize(cl: { rolls: number[]; chances: number[]; items: ClimbItem[] }): ClimbItem | null {
  let prize: ClimbItem | null = null;
  cl.rolls.forEach((p, i) => { if (inWinZone(p, cl.chances[i])) prize = cl.items[i]; });
  return prize;
}

/** Average value of a climb relative to the first item won (50 % steps of ×1.4, capped). */
export const CLIMB_FACTOR = Array.from({ length: UPGRADE_STREAK_MAX }, (_, k) => 0.5 ** (k + 1) * UPGRADE_CLIMB_MULT ** k).reduce((a, x) => a + x, 0) + 0.5 ** UPGRADE_STREAK_MAX * UPGRADE_CLIMB_MULT ** UPGRADE_STREAK_MAX;

export function boostedChance(chance: number) {
  return Math.min(MAX_UPGRADE_CHANCE, chance * UPGRADE_BOOST_MULT);
}

export type UpgradeTarget = { key: string; skin: Skin; wear: Wear | null; value: number; chance: number };
/** Every item in every wear it exists in, each with its own price. */
export const targetVariants: Omit<UpgradeTarget, "chance">[] = skins
  .filter((s) => tierOf(s) !== null || s.goldTier)
  .flatMap((s): Omit<UpgradeTarget, "chance">[] => {
    const odds = wearOdds(s.id);
    return odds.length
      ? odds.map((o) => ({ key: `${s.id}|${o.wear}`, skin: s, wear: o.wear, value: itemValue(s.id, o.wear) }))
      : [{ key: s.id, skin: s, wear: null, value: itemValue(s.id) }];
  })
  .sort((a, b) => a.value - b.value);

export function upgradeTargets(input: number): UpgradeTarget[] {
  return targetVariants
    .filter((t) => t.value > input)
    .map((t) => ({ ...t, chance: upgradeChance(input, t.value) }))
    .filter((t) => t.chance >= MIN_UPGRADE_CHANCE);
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
  /** Wear and float of each drop (same shape as drops). */
  wears?: ({ wear: Wear; float: number } | null)[][];
  /** Pending prize id: paid when the arena reveals the winner (or on reload). */
  revealId?: string;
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
  const wears = drops.map((round) => round.map((id) => rollWear(id, rng)));
  const totals = players.map((_, p) => drops.reduce((sum, round, r) => sum + itemValue(round[p], wears[r][p]?.wear), 0));
  const best = mode === "crazy" ? Math.min(...totals) : Math.max(...totals);
  const tied = totals.map((t, i) => (t === best ? i : -1)).filter((i) => i >= 0);
  return { mode, caseIds, players, drops, wears, totals, winner: tied[Math.floor(rng() * tied.length)] };
}
