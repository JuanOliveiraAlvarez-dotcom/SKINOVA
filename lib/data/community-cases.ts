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
  /** Home-page shelf: community (default), knife, glove or premium collection. */
  group?: "community" | "knife" | "glove" | "premium";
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
  },
  {
    id: "penny-pistols", name: "PENNY PISTOLS", tag: "STARTER", tone: "lime", icon: "•",
    description: "Pistols for pocket change, with a 5 % shot at a Glock Bullet Queen.",
    odds: [["usp-s-pc-grn", 45], ["glock-18-umbral-rabbit", 30], ["desert-eagle-trigger-discipline", 20], ["glock-18-bullet-queen", 5]]
  },
  {
    id: "awp-only", name: "AWP ONLY", tag: "SNIPERS", tone: "orange", icon: "⌖",
    description: "Six AWPs from Capillary to Desert Hydra.",
    cover: "awp-desert-hydra",
    odds: [["awp-capillary", 40], ["awp-atheris", 30], ["awp-chromatic-aberration", 18], ["awp-printstream", 8], ["awp-asiimov", 3.5], ["awp-desert-hydra", 0.5]]
  },
  {
    id: "deagle-duel", name: "DEAGLE DUEL", tag: "50 / 50", tone: "red", icon: "◒",
    description: "Code Red or Ocean Drive: a fair coin between two Deagles.",
    odds: [["desert-eagle-code-red", 50], ["desert-eagle-ocean-drive", 50]]
  },
  {
    id: "m4-master", name: "M4 MASTER", tag: "RIFLES", tone: "blue", icon: "≡",
    description: "M4A4 and M4A1-S finishes up to a Printstream.",
    odds: [["m4a4-turbine", 40], ["m4a4-spider-lily", 30], ["m4a4-temukau", 17], ["m4a1-s-player-two", 10], ["m4a1s-printstream", 3]]
  },
  {
    id: "ak-ladder", name: "AK LADDER", tag: "CLIMB", tone: "gold", icon: "⇡",
    description: "Every step is an AK-47 — the top rung is Gold Arabesque.",
    odds: [["ak-47-steel-delta", 45], ["ak-47-slate", 30], ["ak-47-head-shot", 15], ["ak-47-nightwish", 8], ["ak-vulcan", 1.8], ["ak-47-gold-arabesque", 0.2]]
  },
  {
    id: "pink-paradise", name: "PINK PARADISE", tag: "70 / 30", tone: "violet", icon: "❀",
    description: "Classified only: a Fairy Tale, or a Death Strike three times in ten.",
    odds: [["five-seven-fairy-tale", 70], ["ssg-08-death-strike", 30]]
  },
  {
    id: "butterfly-five", name: "BUTTERFLY 5%", tag: "95 / 5", tone: "red", icon: "✦",
    description: "Five percent for a Butterfly Knife Gamma Doppler.",
    odds: [["mac-10-saib-oni", 95], ["butterfly-knife-gamma-doppler", 5]]
  },
  {
    id: "hands-up", name: "HANDS UP", tag: "GLOVES 50%", tone: "violet", icon: "✋",
    description: "Half the openings are gloves, from Hydra to Crimson Kimono.",
    cover: "gloves-crimson-kimono",
    odds: [["usp-s-black-lotus", 50], ["hydra-gloves-case-hardened", 30], ["specialist-gloves-field-agent", 14], ["driver-gloves-snow-leopard", 5.5], ["gloves-crimson-kimono", 0.5]]
  },
  {
    id: "smg-spray", name: "SMG SPRAY", tag: "SMG", tone: "lime", icon: "≫",
    description: "MAC-10s and MP9s, up to a Neon Rider.",
    odds: [["mac-10-allure", 45], ["mp9-music-box", 30], ["mac-10-toybox", 17], ["mp9-starlight", 6], ["mac10-neon", 2]]
  },
  {
    id: "triple-threat", name: "TRIPLE THREAT", tag: "33 / 33 / 33", tone: "blue", icon: "⁂",
    description: "Three Coverts, equal odds: Printstream, Asiimov or Leet Museo.",
    odds: [["desert-eagle-printstream", 33.4], ["awp-asiimov", 33.3], ["ak-47-leet-museo", 33.3]]
  },
  {
    id: "dragon-ten", name: "DRAGON 10%", tag: "90 / 10", tone: "gold", icon: "♛",
    description: "Ten percent for the Dragon Lore. Expensive, and honest about it.",
    odds: [["awp-printstream", 90], ["awp-dragon-lore", 10]]
  },
  {
    id: "ruby-rush", name: "RUBY RUSH", tag: "KNIVES 30%", tone: "red", icon: "◆",
    description: "Three knives in ten openings, up to a Karambit Ruby.",
    cover: "karambit-ruby",
    odds: [["ak-47-inheritance", 70], ["navaja-knife-damascus-steel", 18], ["flip-knife-lore", 9], ["karambit-fade", 2.5], ["karambit-ruby", 0.5]]
  }
];
