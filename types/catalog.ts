export type SkinTone = "gold" | "red" | "lime" | "violet" | "blue" | "orange";

export type Skin = {
  id: string;
  name: string;
  weapon: string;
  rarity: string;
  tone: SkinTone;
  code: string;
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
  description: string;
  featuredSkinIds: string[];
};
