import type { CaseItem, Skin } from "@/types/catalog";

export const skins: Skin[] = [
  { id: "awp-dragon-lore", name: "Dragon Lore", weapon: "AWP", rarity: "Covert", tone: "gold", code: "AWP" },
  { id: "karambit-ruby", name: "Ruby", weapon: "Karambit", rarity: "Extraordinary", tone: "red", code: "★" },
  { id: "m9-gamma-doppler", name: "Gamma Doppler", weapon: "M9 Bayonet", rarity: "Covert", tone: "lime", code: "M9" },
  { id: "sport-gloves-pandora", name: "Pandora's Box", weapon: "Sport Gloves", rarity: "Extraordinary", tone: "violet", code: "G" },
  { id: "ak-vulcan", name: "Vulcan", weapon: "AK-47", rarity: "Covert", tone: "blue", code: "AK" },
  { id: "awp-asiimov", name: "Asiimov", weapon: "AWP", rarity: "Covert", tone: "orange", code: "AWP" }
];

export const cases: CaseItem[] = [
  { id: "neon-strike", name: "NEON STRIKE", tag: "POPULAR", credits: 250, tone: "lime", icon: "✦", description: "Bright finishes. Bold energy.", featuredSkinIds: ["m9-gamma-doppler", "ak-vulcan"] },
  { id: "redline", name: "REDLINE", tag: "COMMUNITY PICK", credits: 500, tone: "red", icon: "◈", description: "A collection with an edge.", featuredSkinIds: ["karambit-ruby", "awp-asiimov"] },
  { id: "gold-rush", name: "GOLD RUSH", tag: "PREMIUM LOOK", credits: 900, tone: "gold", icon: "✧", description: "Iconic gold-inspired finishes.", featuredSkinIds: ["awp-dragon-lore"] },
  { id: "phantom", name: "PHANTOM", tag: "RARE FINDS", credits: 1200, tone: "violet", icon: "⬡", description: "Dark tones. Legendary style.", featuredSkinIds: ["sport-gloves-pandora"] }
];

export const demoDrops = [
  { user: "pixelghost", item: "AK-47 | Vulcan", tone: "blue", time: "just now" },
  { user: "n0va.exe", item: "AWP | Asiimov", tone: "orange", time: "12 sec ago" },
  { user: "clutchking", item: "Karambit | Ruby", tone: "red", time: "28 sec ago" },
  { user: "lunar", item: "M9 Bayonet | Gamma Doppler", tone: "lime", time: "41 sec ago" }
];
