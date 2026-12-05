import type { CaseEvent, CaseItem } from "@/types/catalog";
import { extraPools } from "@/lib/data/event-items";

// Limited-time event themes. To add a new event:
// 1. add a CaseEvent below,
// 2. add one or more cases with `eventId` set to it (art goes in /public/cases/<case-id>.webp),
// 3. list the case's item ids (new items go in event-items.ts with a render in /public/items).
export const events: CaseEvent[] = [
  { id: "austin-major-2025", name: "Austin Major 2025", kind: "major", tagline: "Souvenir-style drops from the Major map pool.", period: "Major season", accent: "#4f8cff" },
  { id: "map-rotation", name: "Map Rotation: Mirage & Anubis", kind: "map", tagline: "Finishes from two Active Duty map collections.", period: "Rotation 1", accent: "#e0a458" },
  { id: "operation-riptide", name: "Operation Riptide", kind: "operation", tagline: "Operation finishes with Gamma Doppler-era knives.", period: "Operation archive", accent: "#2dd4bf" },
  { id: "operation-broken-fang", name: "Operation Broken Fang", kind: "operation", tagline: "Operation finishes with a glove-only gold pool.", period: "Operation archive", accent: "#ef4444" },
  { id: "kilowatt-season", name: "Kilowatt Season", kind: "season", tagline: "High-voltage finishes and the Kukri Knife.", period: "Season drop", accent: "#facc15" },
  { id: "fever-season", name: "Fever Season", kind: "season", tagline: "Bold colours with Survival, Skeleton and Paracord knives.", period: "Season drop", accent: "#f472b6" }
];

export const eventKindLabel: Record<CaseEvent["kind"], string> = {
  major: "Major",
  map: "Map",
  operation: "Operation",
  season: "Season"
};

const pool = (id: string) => extraPools[id] ?? [];

export const eventCases: CaseItem[] = [
  { id: "mirage-market", eventId: "map-rotation", image: "/cases/mirage-market.webp", imageFit: "contain", name: "MIRAGE MARKET", tag: "MAP EVENT", coinCost: 300, tone: "orange", icon: "", description: "Finishes from the 2021 Mirage Collection.", featuredSkinIds: pool("mirage-market") },
  { id: "anubis-tomb", eventId: "map-rotation", image: "/cases/anubis-tomb.webp", imageFit: "contain", name: "ANUBIS TOMB", tag: "MAP EVENT", coinCost: 450, tone: "blue", icon: "", description: "Finishes from the Anubis Collection.", featuredSkinIds: pool("anubis-tomb") },
  { id: "riptide-raid", eventId: "operation-riptide", image: "/cases/riptide-raid.webp", imageFit: "contain", name: "RIPTIDE RAID", tag: "OPERATION", coinCost: 1500, tone: "blue", icon: "", description: "Operation Riptide finishes and four rare knives.", featuredSkinIds: pool("riptide-raid") },
  { id: "major-dust2", eventId: "austin-major-2025", image: "/cases/major-dust2.webp", imageFit: "contain", name: "MAJOR · DUST II", tag: "MAJOR EVENT", coinCost: 2000, tone: "gold", icon: "", description: "Dust II souvenir finishes with Major gold drops.", featuredSkinIds: pool("major-dust2") },
  { id: "kilowatt-surge", eventId: "kilowatt-season", image: "/cases/kilowatt-surge.webp", imageFit: "contain", name: "KILOWATT SURGE", tag: "SEASON", coinCost: 3500, tone: "lime", icon: "", description: "Kilowatt finishes and Kukri Knife gold drops.", featuredSkinIds: pool("kilowatt-surge") },
  { id: "fever-dream", eventId: "fever-season", image: "/cases/fever-dream.webp", imageFit: "contain", name: "FEVER DREAM", tag: "SEASON", coinCost: 6000, tone: "violet", icon: "", description: "Fever finishes with three rare knife types.", featuredSkinIds: pool("fever-dream") },
  { id: "fang-protocol", eventId: "operation-broken-fang", image: "/cases/fang-protocol.webp", imageFit: "contain", name: "FANG PROTOCOL", tag: "OPERATION", coinCost: 12000, tone: "red", icon: "", description: "Broken Fang finishes with a gloves-only gold pool.", featuredSkinIds: pool("fang-protocol") }
];
