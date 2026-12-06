import type { Skin } from "@/types/catalog";

// Iconic high-end CS2 finishes (real items, CSGO-API catalogue data) that raise the upgrader ceiling.
// Their value per wear comes from lib/data/wear-prices.ts. Demo-only: nothing here can be bought or withdrawn.
export const highendItemEntries: Omit<Skin, "image">[] = [
  { id: "awp-medusa", name: "Medusa", weapon: "AWP", rarity: "Covert", tone: "red", code: "AWP" },
  { id: "awp-the-prince", name: "The Prince", weapon: "AWP", rarity: "Covert", tone: "red", code: "AWP" },
  { id: "ak-47-fire-serpent", name: "Fire Serpent", weapon: "AK-47", rarity: "Covert", tone: "red", code: "AK47" },
  { id: "ak-47-x-ray", name: "X-Ray", weapon: "AK-47", rarity: "Covert", tone: "red", code: "AK47" },
  { id: "gold-karambit-crimson-web", name: "Crimson Web", weapon: "Karambit", rarity: "Extraordinary", tone: "gold", code: "KARA", goldTier: true },
  { id: "gold-butterfly-knife-crimson-web", name: "Crimson Web", weapon: "Butterfly Knife", rarity: "Extraordinary", tone: "gold", code: "BUTT", goldTier: true }
];

export const highendCollections: Record<string, string> = {
  "awp-medusa": "The Gods and Monsters Collection",
  "awp-the-prince": "The Canals Collection",
  "ak-47-fire-serpent": "The Bravo Collection",
  "ak-47-x-ray": "The Havoc Collection"
};
