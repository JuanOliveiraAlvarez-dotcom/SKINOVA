// Target rush: a free reflex minigame. No entry cost and no random prize: the reward depends only on the score,
// following the table below (shown before playing). Rewards are demo balance with no real value.
export const AIM_DURATION_MS = 30_000;
/** Rounds per day that pay a reward; after that you can keep playing for the best score. */
export const AIM_REWARDED_RUNS = 3;
/** Points: a normal target is 1, a small gold target is 3. */
export const AIM_POINTS = { normal: 1, gold: 3 } as const;
/** Highest score accepted (well above what is humanly possible in 30 s). */
export const aimScoreCap = 300;

export const aimTiers = [
  { min: 60, reward: 800 },
  { min: 45, reward: 500 },
  { min: 30, reward: 250 },
  { min: 15, reward: 100 }
] as const;

export const aimReward = (score: number) => aimTiers.find((t) => score >= t.min)?.reward ?? 0;
