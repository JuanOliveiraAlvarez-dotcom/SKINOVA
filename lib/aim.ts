// Target rush: a free tactical shooting range. No entry cost and no random prize: the reward depends only on the
// score, following the table below (shown before playing). Rewards are prize-wheel spins, never bought.
export const AIM_DURATION_MS = 40_000;
/** Rounds per day that pay a reward; after that you can keep playing for the best score. */
export const AIM_REWARDED_RUNS = 3;
/** Points per training bot taken down: by the body or with a headshot, and the rarer gold bots. */
export const AIM_POINTS = { body: 1, head: 2, gold: 3, goldHead: 5 } as const;
/** Player health; bots that stay in sight shoot back. */
export const AIM_HP = 100;
/** Highest score accepted (well above what is humanly possible in one round). */
export const aimScoreCap = 300;
/** Demo balance (cents) paid per point in a rewarded round, on top of the spins. */
export const AIM_COINS_PER_POINT = 20;

/** Score → prize-wheel spins (basic and gold). Every point also pays AIM_COINS_PER_POINT. */
export const aimTiers = [
  { min: 60, basic: 2, gold: 1 },
  { min: 45, basic: 3, gold: 0 },
  { min: 30, basic: 2, gold: 0 },
  { min: 15, basic: 1, gold: 0 }
] as const;

export const aimReward = (score: number) => {
  const t = aimTiers.find((x) => score >= x.min);
  return { basic: t?.basic ?? 0, gold: t?.gold ?? 0, coins: score * AIM_COINS_PER_POINT };
};
