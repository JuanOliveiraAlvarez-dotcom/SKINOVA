export type SkinTone = "gold" | "red" | "lime" | "violet" | "blue" | "orange";

export type SkinCategory = "Rifles" | "Pistols" | "SMGs" | "Shotguns" | "Machine guns" | "Knives" | "Gloves" | "Zeus x27";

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

export type EventKind = "major" | "map" | "operation" | "season";

/** A limited-time theme. Add an entry here and point cases at it with `eventId`. */
export type CaseEvent = {
  id: string;
  name: string;
  kind: EventKind;
  tagline: string;
  /** Display-only window, e.g. "Season 3 · Dec 2026". */
  period: string;
  /** Accent colour used for the event banner, badges and case backgrounds. */
  accent: string;
};

export type CaseItem = {
  id: string;
  name: string;
  tag: string;
  coinCost: number;
  tone: SkinTone;
  icon: string;
  /** Local path of the case artwork. */
  image: string;
  /** "contain" for transparent CS2 case/collection renders, "cover" for full-bleed illustrations. */
  imageFit?: "cover" | "contain";
  description: string;
  featuredSkinIds: string[];
  eventId?: string;
  /** Community case: fixed odds per item in % (they add up to 100). The price is derived from them. */
  community?: { skinId: string; chance: number }[];
  /** Shelf of a fixed-odds case: community, knife, glove or premium. */
  group?: "community" | "knife" | "glove" | "premium";
};
