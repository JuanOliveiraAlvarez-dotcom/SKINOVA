// Streak upgrader: one item climbs step by step. Each spin aims at an item worth about ×mult; a hit swaps your
// item for it and the streak goes on. Every 2 hits earn a defuse kit (max 3): a miss with a kit spends the kit
// and you keep your item and streak. You can cash out between spins. Demo items only — no real value.
//
// Fair odds: kits are insurance, so the chance per spin is set so that even the best possible play (cashing out
// at the ideal moment, with every kit, up to STREAK_MAX_WINS hits) returns at most STREAK_RTP of what you put in. The chance comes from an
// exact value calculation (below), not a guess, and is shown on the wheel before every spin.
import { targetVariants, type ClimbItem } from "@/lib/trade";

export const STREAK_MULTS = [1.5, 2, 3, 5, 10] as const;
export type StreakMult = (typeof STREAK_MULTS)[number];
export const STREAK_KIT_EVERY = 2;
export const STREAK_MAX_KITS = 3;
/** Highest long-run return of any strategy. */
export const STREAK_RTP = 0.94;
/** Spin length (shorter with "skip animation"). */
export const STREAK_SPIN_MS = 2600;
export const STREAK_FAST_MS = 700;

/** Most hits in one streak: after that you cash out. Keeps the best possible return finite and exact. */
export const STREAK_MAX_WINS = 10;

/**
 * Best value (× the current item) of a streak with n hits so far, k kits and w hits towards the next kit, when
 * every spin has chance p of multiplying the item by r and you may cash out at any time (exact backward induction
 * over every state, so it is the return of the best possible strategy).
 */
function bestValue(p: number, r: number) {
  const E = STREAK_KIT_EVERY, K = STREAK_MAX_KITS, N = STREAK_MAX_WINS;
  const V: number[][][] = Array.from({ length: N + 1 }, () => Array.from({ length: K + 1 }, () => new Array(E).fill(1)));
  for (let n = N - 1; n >= 0; n--) {
    for (let w = 0; w < E; w++) {
      for (let k = 0; k <= K; k++) {
        const w2 = (w + 1) % E;
        const k2 = Math.min(K, k + (w2 === 0 ? 1 : 0));
        V[n][k][w] = Math.max(1, p * r * V[n + 1][k2][w2] + (1 - p) * (k > 0 ? V[n][k - 1][w] : 0));
      }
    }
  }
  return (n: number, k: number, w: number) => V[n][k][w];
}

const cache = new Map<number, number>();
/** Chance (0–1) of one spin at a nominal ×r, so that starting a streak with no kits returns at most STREAK_RTP. */
export function streakChance(r: number): number {
  const hit = cache.get(r);
  if (hit !== undefined) return hit;
  let lo = 0, hi = 1 / r;
  for (let i = 0; i < 50; i++) {
    const p = (lo + hi) / 2;
    const V = bestValue(p, r);
    // First spin from no kits: a hit leaves 1 hit towards the next kit.
    const after = 1 % STREAK_KIT_EVERY;
    const first = p * r * V(1, after === 0 ? 1 : 0, after);
    if (first <= STREAK_RTP) lo = p; else hi = p;
  }
  cache.set(r, lo);
  return lo;
}

/** The item a spin aims at: closest to ×mult (between ×0.95 and ×1.35 of it), same skin first, then same weapon. */
export function streakTarget(cur: ClimbItem, mult: number, skinWeapon: (id: string) => string | undefined): ClimbItem | null {
  const goal = cur.value * mult;
  const pool = targetVariants.filter((t) => t.value >= goal * 0.95 && t.value <= goal * 1.35 && t.value > cur.value);
  if (!pool.length) return null;
  const weapon = skinWeapon(cur.skinId);
  const rank = (t: (typeof pool)[number]) => (t.skin.id === cur.skinId ? 0 : t.skin.weapon === weapon ? 1 : 2);
  const best = [...pool].sort((a, b) => rank(a) - rank(b) || Math.abs(a.value - goal) - Math.abs(b.value - goal))[0];
  return { skinId: best.skin.id, wear: best.wear, value: best.value };
}

/** Chance in % for a spin from `cur` to `target` at nominal ×mult: scaled so chance × real ratio stays the same. */
export function spinChance(cur: ClimbItem, target: ClimbItem, mult: number) {
  return Math.min(95, streakChance(mult) * (mult / (target.value / cur.value)) * 100);
}

/** Chance in % of clearing the current step when the kits you hold are spent on misses. */
export const withKits = (chancePct: number, kits: number) => (1 - (1 - chancePct / 100) ** (kits + 1)) * 100;

export type StreakRun = { item: ClimbItem; startValue: number; mult: StreakMult; wins: number; kits: number; toKit: number; spins: number; kitsUsed: number };
export type StreakOutcome = "win" | "saved" | "lost";
export type StreakSpin = { roll: number; chance: number; outcome: StreakOutcome; from: ClimbItem; target: ClimbItem; kitEarned: boolean; run: StreakRun | null };
