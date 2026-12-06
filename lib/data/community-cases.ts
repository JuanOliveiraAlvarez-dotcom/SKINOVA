import type { SkinTone } from "@/types/catalog";

/**
 * Community cases: few items with fixed, round odds (75/25, 50/50, 1 %…). Unlike the standard cases,
 * their odds are not rebalanced: the price is derived from the odds instead (see catalog.ts), so each
 * one returns COMMUNITY_RETURN of its price on average — below 100 %, like every other case.
 * Names and themes are original to SKINOVA.
 */
export const COMMUNITY_RETURN = 0.95;

export type CommunitySpec = {
  id: string;
  name: string;
  tag: string;
  tone: SkinTone;
  icon: string;
  description: string;
  /** Item whose render is used as the case art. Defaults to the most valuable item. */
  cover?: string;
  /** Item odds in %, must add up to 100. */
  odds: [skinId: string, chance: number][];
};

export const communitySpecs: CommunitySpec[] = [
  {
    id: "budget-flip", name: "BUDGET FLIP", tag: "50 / 50", tone: "lime", icon: "◐",
    description: "Two AWP and Galil finishes, one coin flip.",
    odds: [["galil-ar-vandal", 50], ["awp-black-nile", 50]]
  },
  {
    id: "safe-play", name: "SAFE PLAY", tag: "LOW RISK", tone: "blue", icon: "◇",
    description: "Three rifles close to the price: win a little or lose a little.",
    odds: [["ak-47-legion-of-anubis", 60], ["awp-printstream", 30], ["ak-47-nightwish", 10]]
  },
  {
    id: "coin-flip-ak", name: "COIN FLIP AK", tag: "50 / 50", tone: "orange", icon: "◑",
    description: "Half the time a cheap AK, half the time a Vulcan.",
    odds: [["ak-47-the-outsiders", 50], ["ak-vulcan", 50]]
  },
  {
    id: "glove-shot", name: "GLOVE SHOT", tag: "75 / 25", tone: "violet", icon: "✧",
    description: "One in four hits Sport Gloves.",
    odds: [["glock-18-moonrise", 75], ["sport-gloves-amphibious", 25]]
  },
  {
    id: "knife-or-bust", name: "KNIFE OR BUST", tag: "90 / 10", tone: "red", icon: "★",
    description: "A 10 % shot at a Butterfly Knife. Otherwise, a budget MP9.",
    odds: [["mp9-black-sand", 90], ["butterfly-knife-lore", 10]]
  },
  {
    id: "one-percent-dragon", name: "1% DRAGON", tag: "1 / 99", tone: "gold", icon: "♛",
    description: "A single percent for the most famous AWP in the catalogue.",
    odds: [["dual-berettas-hideout", 99], ["awp-dragon-lore", 1]]
  },
  {
    id: "glove-box", name: "GLOVE BOX", tag: "GLOVES", tone: "violet", icon: "✋",
    description: "Five pairs of gloves from $29 to $2.6k, plus two Classified fillers.",
    cover: "sport-gloves-vice",
    odds: [["glock-18-vogue", 40], ["p250-epicenter", 36.3], ["hydra-gloves-emerald", 12], ["moto-gloves-polygon", 6], ["driver-gloves-king-snake", 4], ["sport-gloves-vice", 1.5], ["sport-gloves-pandora", 0.2]]
  },
  {
    id: "knife-box", name: "KNIFE BOX", tag: "KNIVES", tone: "red", icon: "⚔",
    description: "Five knives from Shadow Daggers to a Karambit Fade, plus two fillers.",
    cover: "talon-knife-tiger-tooth",
    odds: [["awp-duality", 40], ["ak-47-phantom-disruptor", 38.75], ["shadow-daggers-black-laminate", 10], ["huntsman-knife-bright-water", 7], ["flip-knife-lore", 3], ["talon-knife-tiger-tooth", 1], ["karambit-fade", 0.25]]
  },
  {
    id: "red-zone", name: "RED ZONE", tag: "80 / 20", tone: "red", icon: "◆",
    description: "Covert only: a Printstream, or one in five a Gold Arabesque.",
    odds: [["usp-s-printstream", 80], ["ak-47-gold-arabesque", 20]]
  },
  {
    id: "all-gold", name: "ALL GOLD", tag: "100% ★", tone: "gold", icon: "✪",
    description: "Every drop is a knife. Up to a Karambit Ruby.",
    cover: "karambit-ruby",
    odds: [["kukri-knife-scorched", 40], ["paracord-knife-damascus-steel", 30], ["bowie-knife-lore", 20], ["stiletto-knife-fade", 8], ["karambit-ruby", 2]]
  }
];
