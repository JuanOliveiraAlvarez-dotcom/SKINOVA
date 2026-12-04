// Simulated "demo bot" openings used to fill the activity feed and the drop ranking.
// They are generated deterministically from the clock with a seeded RNG and are ALWAYS labelled as demo bots
// in the UI — they are not real users and not real results.
import { cases } from "@/lib/data/catalog";
import { cachedPools, rollDrop, tierOf, tierRank, type Tier } from "@/lib/odds";
import type { CaseItem, Skin } from "@/types/catalog";

export const BOT_SLOT_MS = 90_000; // one simulated opening every 90 seconds
const HISTORY_DAYS = 30;

const botNames = ["Bot Alpha", "Bot Bravo", "Bot Charlie", "Bot Delta", "Bot Echo", "Bot Foxtrot", "Bot Golf", "Bot Hotel", "Bot India", "Bot Juliet", "Bot Kilo", "Bot Lima"];

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type ActivityEntry = {
  key: string;
  player: string;
  bot: boolean;
  skin: Skin;
  tier: Tier;
  caseItem: CaseItem;
  at: number;
};

// Bots favour cheaper cases, like most players would.
const weights = cases.map((c) => 1 / Math.sqrt(c.coinCost));
const weightSum = weights.reduce((a, b) => a + b, 0);

function pickCase(rng: () => number) {
  let r = rng() * weightSum;
  for (let i = 0; i < cases.length; i++) {
    if (r < weights[i]) return cases[i];
    r -= weights[i];
  }
  return cases[cases.length - 1];
}

function botEntry(slot: number): ActivityEntry {
  const rng = mulberry32(Math.imul(slot, 0x9e3779b1) ^ 0x5bd1e995);
  const caseItem = pickCase(rng);
  const skin = rollDrop(cachedPools(caseItem), rng);
  return { key: `bot-${slot}`, player: botNames[Math.floor(rng() * botNames.length)], bot: true, skin, tier: tierOf(skin) ?? "Mil-Spec", caseItem, at: slot * BOT_SLOT_MS };
}

/** The most recent simulated openings, newest first. */
export function recentBotActivity(now: number, count: number) {
  const last = Math.floor(now / BOT_SLOT_MS);
  return Array.from({ length: count }, (_, i) => botEntry(last - i));
}

let historyCache: { slot: number; entries: ActivityEntry[] } | null = null;

/** Best simulated drops (Classified or better) over the last 30 days. */
export function botHighlights(now: number) {
  const last = Math.floor(now / BOT_SLOT_MS);
  if (historyCache && historyCache.slot === last) return historyCache.entries;
  const first = last - Math.floor((HISTORY_DAYS * 86400000) / BOT_SLOT_MS);
  const entries: ActivityEntry[] = [];
  for (let slot = first; slot <= last; slot++) {
    const entry = botEntry(slot);
    if (tierRank[entry.tier] >= tierRank.Classified) entries.push(entry);
  }
  historyCache = { slot: last, entries };
  return entries;
}
