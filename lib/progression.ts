// Free demo progression: levels, daily missions, check-in, sets and limited bonuses.
// Every reward is demo balance or a fictional collection item. Nothing can be bought or withdrawn.
import { cases, skins } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import { events } from "@/lib/data/events";
import type { Tier } from "@/lib/odds";

export const STARTING_COINS = 250000;
/** Starting balance before it was raised to $2,500; older profiles get the difference once. */
export const OLD_STARTING_COINS = 10000;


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
  5: "mp5-phosphor",
  10: "famas-afterimage",
  15: "awp-asiimov",
  20: "kukri-knife-case-hardened"
};

// ---------- Daily (renew at local midnight) ----------
export const CHECK_IN_BASE = 300;
export const checkInReward = (streak: number) => CHECK_IN_BASE + 100 * Math.min(streak, 7);

export type MissionId = "open-3" | "open-event" | "restricted-plus" | "keep-5" | "sell-1" | "trade-1" | "battle-1" | "multi-open" | "bonus-1" | "spend-20" | "aim-1";
export const missions: { id: MissionId; title: string; goal: number; reward: number }[] = [
  { id: "open-3", title: "Open 3 cases", goal: 3, reward: 300 },
  { id: "open-event", title: "Open 1 event case", goal: 1, reward: 400 },
  { id: "restricted-plus", title: "Get a Restricted drop or better", goal: 1, reward: 500 },
  { id: "keep-5", title: "Add 5 items to your collection", goal: 5, reward: 250 },
  { id: "sell-1", title: "Sell 1 item", goal: 1, reward: 150 },
  { id: "trade-1", title: "Try an upgrade or a trade-up contract", goal: 1, reward: 400 },
  { id: "battle-1", title: "Play 1 case battle", goal: 1, reward: 400 },
  { id: "multi-open", title: "Open several cases at once (×2 or more)", goal: 1, reward: 300 },
  { id: "bonus-1", title: "Open 1 bonus case", goal: 1, reward: 250 },
  { id: "spend-20", title: "Open cases worth $20 in total", goal: 2000, reward: 600 },
  { id: "aim-1", title: "Play a round of Target rush", goal: 1, reward: 200 }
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

// ---------- Weekly challenges (reset with the event rotation, Monday 00:00 local) ----------
export type WeeklyId = "event-open" | "classified-plus" | "battle-win" | "upgrade-win";
export const weeklyChallenges: { id: WeeklyId; title: string; note: string; goal: number; reward: number }[] = [
  { id: "event-open", title: "Open 10 cases from this week's live events", note: "Only the 2 live event themes count", goal: 10, reward: 1500 },
  { id: "classified-plus", title: "Get 3 Classified drops or better", note: "Cases, multi-opens and battles count", goal: 3, reward: 1000 },
  { id: "battle-win", title: "Win 2 case battles", note: "Against simulated bots", goal: 2, reward: 1200 },
  { id: "upgrade-win", title: "Win 3 upgrades", note: "A Defuse climb that ends with an item counts", goal: 3, reward: 1000 }
];
/** Key of the current challenge week (its Monday). */
export function weekKey(now = new Date()) {
  const d = startOfWeek(now);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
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
