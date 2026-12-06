// One-time achievements. Rewards are demo balance only.
export type AchievementProgress = {
  opened: number;
  sold: number;
  upgradesWon: number;
  contracts: number;
  battlesWon: number;
  level: number;
  peakValue: number; // highest collection value reached, in cents
  bestRank: number; // best tier ever obtained: 0 Mil-Spec … 3 Covert, 4 Gold
};

export type Achievement = { id: string; title: string; description: string; goal: number; reward: number; metric: (p: AchievementProgress) => number };

export const achievements: Achievement[] = [
  { id: "first-case", title: "First unboxing", description: "Open your first case", goal: 1, reward: 200, metric: (p) => p.opened },
  { id: "open-25", title: "Case regular", description: "Open 25 cases", goal: 25, reward: 1000, metric: (p) => p.opened },
  { id: "open-100", title: "Collector", description: "Open 100 cases", goal: 100, reward: 4000, metric: (p) => p.opened },
  { id: "covert", title: "Covert operative", description: "Get a Covert item", goal: 1, reward: 1500, metric: (p) => (p.bestRank >= 3 ? 1 : 0) },
  { id: "gold", title: "Golden moment", description: "Get a knife or gloves", goal: 1, reward: 5000, metric: (p) => (p.bestRank >= 4 ? 1 : 0) },
  { id: "sell-10", title: "Market regular", description: "Sell 10 items", goal: 10, reward: 500, metric: (p) => p.sold },
  { id: "upgrade-win", title: "Level up the loot", description: "Win an upgrade", goal: 1, reward: 800, metric: (p) => p.upgradesWon },
  { id: "contract-1", title: "Trade-up", description: "Complete a trade-up contract", goal: 1, reward: 800, metric: (p) => p.contracts },
  { id: "battle-win", title: "Battle winner", description: "Win a case battle", goal: 1, reward: 1000, metric: (p) => p.battlesWon },
  { id: "battle-5", title: "Arena champion", description: "Win 5 case battles", goal: 5, reward: 3000, metric: (p) => p.battlesWon },
  { id: "value-50k", title: "Growing collection", description: "Reach a collection value of $500", goal: 50_000, reward: 2000, metric: (p) => p.peakValue },
  { id: "value-500k", title: "Showcase", description: "Reach a collection value of $5,000", goal: 500_000, reward: 10_000, metric: (p) => p.peakValue },
  { id: "level-10", title: "Veteran", description: "Reach level 10", goal: 10, reward: 2500, metric: (p) => p.level },
  { id: "open-500", title: "Case legend", description: "Open 500 cases", goal: 500, reward: 15_000, metric: (p) => p.opened },
  { id: "sell-100", title: "Market maker", description: "Sell 100 items", goal: 100, reward: 3000, metric: (p) => p.sold },
  { id: "upgrade-10", title: "Upgrade master", description: "Win 10 upgrades", goal: 10, reward: 4000, metric: (p) => p.upgradesWon },
  { id: "contract-10", title: "Contract specialist", description: "Complete 10 trade-up contracts", goal: 10, reward: 4000, metric: (p) => p.contracts },
  { id: "battle-20", title: "Battle legend", description: "Win 20 case battles", goal: 20, reward: 10_000, metric: (p) => p.battlesWon },
  { id: "value-2.5m", title: "Vault keeper", description: "Reach a collection value of $25,000", goal: 2_500_000, reward: 25_000, metric: (p) => p.peakValue },
  { id: "level-25", title: "Elite", description: "Reach level 25", goal: 25, reward: 8000, metric: (p) => p.level }
];
