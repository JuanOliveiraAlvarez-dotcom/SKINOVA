// Simulated "demo bot" openings used to fill the activity feed and the drop ranking.
// They are generated deterministically from the clock with a seeded RNG and are ALWAYS labelled as demo bots
// in the UI — they are not real users and not real results.
import { cases } from "@/lib/data/catalog";
import { itemValue } from "@/lib/economy";
import { cachedPools, rollDrop, tierOf, tierRank, type Tier } from "@/lib/odds";
import { simulateBattle, type BattleMode, type BattleResult } from "@/lib/trade";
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

export type BotInventory = { player: string; value: number; items: number; best: Skin };

let inventoryCache: { day: number; list: BotInventory[] } | null = null;

/**
 * Simulated collections for the demo inventory-value ranking. Each demo bot's collection is rebuilt from a
 * seed that changes once a day, so the board moves a little every day. Not real players, not real items.
 */
export function botInventories(now: number): BotInventory[] {
  const day = Math.floor(now / 86400000);
  if (inventoryCache?.day === day) return inventoryCache.list;
  const list = botNames.map((player, b) => {
    const rng = mulberry32(Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(day, 0xc2b2ae35));
    const count = 15 + Math.floor(rng() * 60);
    const drops = Array.from({ length: count }, () => rollDrop(cachedPools(pickCase(rng)), rng));
    const value = drops.reduce((sum, s) => sum + itemValue(s.id), 0);
    const best = drops.reduce((a, s) => (itemValue(s.id) > itemValue(a.id) ? s : a));
    return { player, value, items: count, best };
  });
  inventoryCache = { day, list };
  return list;
}

// ---------- Simulated bot battles (spectator lobby) ----------
export const BOT_BATTLE_SLOT_MS = 45_000;
export const BOT_BATTLE_ROUND_MS = 4_500;
export type BotBattle = { id: string; startsAt: number; endsAt: number; result: BattleResult; cost: number };

function botBattle(slot: number): BotBattle {
  const rng = mulberry32(Math.imul(slot, 0x85ebca6b) ^ 0x27d4eb2f);
  const rounds = 2 + Math.floor(rng() * 5);
  const bots = 1 + Math.floor(rng() * 3);
  const mode: BattleMode = rng() < 0.25 ? "crazy" : "classic";
  const caseIds = Array.from({ length: rounds }, () => pickCase(rng).id);
  const start = Math.floor(rng() * botNames.length);
  const names = Array.from({ length: bots + 1 }, (_, i) => botNames[(start + i * 5) % botNames.length]);
  const result = simulateBattle(caseIds, bots, "", rng, mode, names);
  const cost = caseIds.reduce((a, id) => a + (cases.find((c) => c.id === id)?.coinCost ?? 0), 0);
  const startsAt = slot * BOT_BATTLE_SLOT_MS;
  return { id: `sim-${slot}`, startsAt, endsAt: startsAt + rounds * BOT_BATTLE_ROUND_MS, result, cost };
}

/** Recent and running simulated battles between bots, newest first. Always shown as simulated. */
export function botBattles(now: number, count = 6): BotBattle[] {
  const slot = Math.floor(now / BOT_BATTLE_SLOT_MS);
  return Array.from({ length: count }, (_, i) => botBattle(slot - i));
}
