import { itemValue } from "@/lib/economy";
import { skins } from "@/lib/data/catalog";

export type BonusCase = {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  profit: number;
  betterSkinId: string;
  jackpotSkinId: string;
  accent: string;
  accentSoft: string;
  tier: string;
};

const byId = new Map(skins.map((skin) => [skin.id, skin]));

export const bonusCases: BonusCase[] = [
  {
    id: "clutch-bonus",
    name: "CLUTCH BONUS",
    subtitle: "One extra dollar. One round to close it out.",
    cost: 500,
    profit: 100,
    betterSkinId: "famas-afterimage",
    jackpotSkinId: "ak-vulcan",
    accent: "#56d5c7",
    accentSoft: "rgba(86,213,199,.16)",
    tier: "01 · ENTRY"
  },
  {
    id: "ace-bonus",
    name: "ACE BONUS",
    subtitle: "Three extra dollars. An ace changes everything.",
    cost: 1500,
    profit: 300,
    betterSkinId: "mp9-starlight",
    jackpotSkinId: "deagle-blaze",
    accent: "#a88aff",
    accentSoft: "rgba(168,138,255,.16)",
    tier: "02 · CLUTCH"
  },
  {
    id: "legend-bonus",
    name: "LEGEND BONUS",
    subtitle: "Ten extra dollars. The drop people remember.",
    cost: 5000,
    profit: 1000,
    betterSkinId: "ak-vulcan",
    jackpotSkinId: "gold-sport-gloves-hedge-maze",
    accent: "#f6d477",
    accentSoft: "rgba(246,212,119,.16)",
    tier: "03 · LEGEND"
  }
];

export function bonusCaseSkin(id: string) {
  return byId.get(id);
}

export function bonusCaseJackpotChance(item: BonusCase): number {
  const better = byId.get(item.betterSkinId);
  const jackpot = byId.get(item.jackpotSkinId);
  if (!better || !jackpot) return 0;
  const targetReturn = item.cost * 0.95;
  const regularPayout = 0.68 * (item.cost + item.profit);
  const betterItemPayout = 0.04 * itemValue(better.id);
  return Math.max(0, (targetReturn - regularPayout - betterItemPayout) / itemValue(jackpot.id));
}

export function bonusCaseMissChance(item: BonusCase): number {
  return Math.max(0, 1 - 0.68 - 0.04 - bonusCaseJackpotChance(item));
}
