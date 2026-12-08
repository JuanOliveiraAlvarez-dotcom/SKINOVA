// Target rush: a free shooting-range minigame. No entry cost and no random prize: the reward depends only on the
// score, following the table below (shown before playing). Rewards are demo balance with no real value.
export const AIM_DURATION_MS = 30_000;
/** Rounds per day that pay a reward; after that you can keep playing for the best score. */
export const AIM_REWARDED_RUNS = 3;
/** Points per training bot: body or head, and the rarer gold bots. */
export const AIM_POINTS = { body: 1, head: 2, gold: 3, goldHead: 5 } as const;
/** Range pistol: rounds per magazine and reload time. */
export const AIM_MAG = 12;
export const AIM_RELOAD_MS = 1100;
/** Highest score accepted (well above what is humanly possible in 30 s). */
export const aimScoreCap = 300;

export const aimTiers = [
  { min: 70, reward: 800 },
  { min: 50, reward: 500 },
  { min: 35, reward: 250 },
  { min: 20, reward: 100 }
] as const;

export const aimReward = (score: number) => aimTiers.find((t) => score >= t.min)?.reward ?? 0;
