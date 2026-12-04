// Free demo progression: levels, daily missions, check-in, sets and limited bonuses.
// Every reward is fictional Nova Coins or a fictional collection item. Nothing can be bought or withdrawn.
import { cases, skins } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import { events } from "@/lib/data/events";
import type { Tier } from "@/lib/odds";

export const STARTING_COINS = 10000;

/**
 * Fixed demo recycle credit per rarity tier. It is NOT an item valuation and does not depend on the case:
 * it is deliberately low so recycling never makes a case "pay for itself".
 */
export const recycleCredit: Record<Tier, number> = { "Mil-Spec": 1, Restricted: 3, Classified: 10, Covert: 40, Gold: 250 };

// ---------- Levels ----------
export const xpForDrop: Record<Tier, number> = { "Mil-Spec": 10, Restricted: 15, Classified: 25, Covert: 50, Gold: 160 };

/** XP needed to go from `level` to `level + 1`. */
export const xpToNext = (level: number) => 100 + 50 * (level - 1);

export function levelFromXp(xp: number) {
  let level = 1;
  let rest = xp;
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level += 1;
  }
  return { level, into: rest, needed: xpToNext(level) };
}

export const levelCoinReward = (level: number) => 150 + 100 * level;

/** Fictional collection items granted at milestone levels. */
export const levelItemRewards: Record<number, string> = {
  3: "zeus-olympus",
  5: "glock-fade",
  10: "awp-asiimov",
  15: "m4a1s-printstream",
  20: "gold-karambit-tiger-tooth"
};

// ---------- Daily (renew at local midnight) ----------
export const CHECK_IN_BASE = 300;
export const checkInReward = (streak: number) => CHECK_IN_BASE + 100 * Math.min(streak, 7);

export type MissionId = "open-3" | "open-event" | "restricted-plus" | "recycle-1" | "keep-5";
export const missions: { id: MissionId; title: string; goal: number; reward: number }[] = [
  { id: "open-3", title: "Open 3 cases", goal: 3, reward: 300 },
  { id: "open-event", title: "Open 1 event case", goal: 1, reward: 400 },
  { id: "restricted-plus", title: "Get a Restricted drop or better", goal: 1, reward: 500 },
  { id: "keep-5", title: "Add 5 items to your collection", goal: 5, reward: 250 },
  { id: "recycle-1", title: "Recycle 1 item", goal: 1, reward: 150 }
];

/** Limited bonus: one free refill per day, only when the balance cannot open the cheapest case. */
export const REFILL_AMOUNT = 2000;
export const REFILL_THRESHOLD = Math.min(...cases.map((c) => c.coinCost));

// ---------- Event rotation (weekly, Monday 00:00 local) ----------
export const EVENT_XP_MULTIPLIER = 2;

function startOfWeek(now: Date) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d;
}

export function eventRotation(now = new Date()) {
  const week = Math.floor((startOfWeek(now).getTime() - new Date(2026, 0, 5).getTime()) / (7 * 86400000));
  const n = events.length;
  const i = ((week * 2) % n + n) % n;
  const live = [events[i].id, events[(i + 1) % n].id];
  const next = startOfWeek(now);
  next.setDate(next.getDate() + 7);
  return { live, endsAt: next };
}

// ---------- Collection sets ----------
export type CollectionSet = { id: string; name: string; itemIds: string[]; reward: number; accent: string };

export const collectionSets: CollectionSet[] = [
  ...cases
    .filter((c) => c.eventId)
    .map((c) => ({
      id: `set-${c.id}`,
      name: `${c.name} set`,
      itemIds: skins.filter((s) => c.featuredSkinIds.includes(s.id) && !s.goldTier).map((s) => s.id),
      reward: 1500,
      accent: events.find((e) => e.id === c.eventId)?.accent ?? "#a3f65c"
    })),
  { id: "set-zeus", name: "Zeus x27 set", itemIds: skins.filter((s) => weaponCategory(s.weapon) === "Zeus x27").map((s) => s.id), reward: 800, accent: "#facc15" },
  { id: "set-machine-guns", name: "Machine gun set", itemIds: skins.filter((s) => weaponCategory(s.weapon) === "Machine guns" && s.caseEligible !== false).map((s) => s.id), reward: 600, accent: "#ef4444" }
];

// ---------- Dates ----------
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function nextMidnight(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

export function isYesterday(key: string, now = new Date()) {
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return key === dayKey(y);
}
