export type SkinTone = "gold" | "red" | "lime" | "violet" | "blue" | "orange";

export type Skin = {
  id: string;
  name: string;
  weapon: string;
  rarity: string;
  tone: SkinTone;
  code: string;
  /** Local path of the item render (from the CSGO-API community catalogue). */
  image: string;
  goldTier?: boolean;
  caseEligible?: boolean;
};

export type CaseItem = {
  id: string;
  name: string;
  tag: string;
  coinCost: number;
  tone: SkinTone;
  icon: string;
  /** Local path of the original SKINOVA case illustration. */
  image: string;
  description: string;
  featuredSkinIds: string[];
};
