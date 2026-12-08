"use client";

// Demo profile. It lives in this browser's localStorage; with an account it is also saved to the cloud
// (see components/account.tsx). Either way it is demo balance only, with no real value.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { achievements, type AchievementProgress } from "@/lib/achievements";
import { cases, skins } from "@/lib/data/catalog";
import { AIM_REWARDED_RUNS, aimReward, aimScoreCap } from "@/lib/aim";
import { spin as spinPrize, type WheelKind, type WheelWin } from "@/lib/wheel";
import { PASS_TIERS, PASS_XP_PER_TIER, passTier, passTitles, passXp, seasonKey, seasonNumber, seasonRewards } from "@/lib/battle-pass";
import { bonusCaseJackpotChance, bonusCaseSkin, bonusCases } from "@/lib/data/bonus-cases";
import { formatMoney, itemValue } from "@/lib/economy";
import { rollCase, tierOf, tierRank, type CaseRoll, type Tier } from "@/lib/odds";
import { floatFor, isWear, rollWear, wearFromName, type Wear } from "@/lib/wear";
import { referencePrices } from "@/lib/data/prices";
import {
  EVENT_XP_MULTIPLIER, REFILL_AMOUNT, REFILL_THRESHOLD, STARTING_COINS, OLD_STARTING_COINS, checkInReward, collectionSets, dayKey, eventRotation,
  isYesterday, levelCoinReward, levelFromXp, levelItemRewards, missions, xpForDrop, xpToNext, type MissionId, weeklyChallenges, weekKey, type WeeklyId } from "@/lib/progression";
import {
  BATTLE_MAX_ROUNDS, CONTRACT_SIZE, MAX_UPGRADE_INPUTS, contractTier, rollContract, simulateBattle, upgradeChance, type BattleMode, type BattleResult, BATTLE_BORROW_STEPS, battleStake, UPGRADE_SPIN_MS, UPGRADE_MAX_KITS, pickKit, boostedChance, upgradeOutcome, type UpgradeOutcome } from "@/lib/trade";
import type { CaseItem, Skin } from "@/types/catalog";
import { currentQuests, DAILY_ACCEPT_LIMIT, questStep, questText, type PlayMode, type QuestEvent, type QuestLog } from "@/lib/quests";
import { prizeItems, roundWinners, type BattleView } from "@/lib/online-battles";

const STORAGE_KEY = "skinova-demo-profile-v1";

export type ItemSource = "case" | "level" | "upgrade" | "contract" | "battle" | "admin" | "wheel" | "mission";
/** An online battle paid from this profile: settled once (prize or refund) when it ends or is cancelled. */
export type OnlineRecord = { cost: number; key?: string; user?: string; at: number; status: "paid" | "done" | "refunded" };
export type InventoryItem = { uid: string; skinId: string; caseId: string | null; source: ItemSource; at: number; wear?: Wear; float?: number };
export type CoinEntry = { at: number; amount: number; reason: string; balance: number };
export type DropRecord = { uid: string; skinId: string; caseId: string; at: number; outcome: "kept" | "sold"; wear?: Wear; float?: number };
/** An opening waiting for its roulette to stop: an item to keep or sell, or a demo-balance outcome to credit. */
type Pending = { uid: string; skinId: string; caseId: string; at: number; wear?: Wear; float?: number; cash?: { amount: number; label: string } };
type Daily = { day: string; progress: Partial<Record<MissionId, number>>; claimed: MissionId[]; checkedIn: boolean; refillUsed: boolean };
type Stats = {
  opened: number; spent: number; sold: number; earned: number; upgrades: number; upgradesWon: number;
  contracts: number; battles: number; battlesWon: number; bestRank: number; peakValue: number;
};

export type DemoState = {
  version: 2;
  name: string;
  coins: number;
  xp: number;
  inventory: InventoryItem[];
  history: CoinEntry[];
  drops: DropRecord[];
  pending: Pending | null;
  daily: Daily;
  streak: { last: string | null; count: number };
  claimedSets: string[];
  achievements: string[];
  stats: Stats;
  /** Won on the upgrader's Boost zone: the next upgrade gets ×1.2 chance. */
  upgradeBoost?: boolean;
  /** Defuse kits held (upgrader extra lives): each is the stake in cents it can save, up to UPGRADE_MAX_KITS. */
  defuseKits?: number[];
  /** Set once the profile has the $2,500 starting balance (or got the top-up). */
  start2500?: boolean;
  /** Prizes decided but not yet shown (upgrader / bonus case spins). Settled when the animation ends, or on load. */
  reveals?: PendingReveal[];
  /** Item uids marked as favourites: kept out of bulk selections and bulk sells. */
  favorites?: string[];
  /** Weekly challenge progress, reset each Monday with the event rotation. */
  weekly?: { week: string; progress: Partial<Record<WeeklyId, number>>; claimed: WeeklyId[] };
  /** Target rush minigame: best score ever and today's rewarded runs. */
  aim?: { best: number; day: string; rewarded: number; plays: number };
  /** Season battle pass: pass XP and claimed tiers of the current season. */
  pass?: { season: string; xp: number; claimed: number[] };
  /** Free case openings won on the battle pass, by case id. */
  freeCases?: Record<string, number>;
  /** Profile titles unlocked on the battle pass, and the one shown. */
  titles?: string[];
  title?: string | null;
  /** Prize-wheel spins earned (Target rush, battle pass). */
  spins?: { basic: number; gold: number };
  /** Accepted missions of the current day and week, by quest id (lib/quests.ts). */
  quests?: QuestLog;
  /** Online battles paid from this profile, by battle code. */
  online?: Record<string, OnlineRecord>;
};

/** A result that is already decided and paid for, waiting for its animation to reveal it. */
export type PendingReveal =
  | { id: string; kind: "upgrade"; outcome: UpgradeOutcome; targetId: string; targetWear?: Wear; defuseAmount: number; prize?: { skinId: string; wear: Wear | null } | null; refund?: InventoryItem[]; kitEarned?: number; saved?: boolean }
  | { id: string; kind: "battle"; won: boolean; seen: string[]; items: { skinId: string; caseId: string; wear?: Wear; float?: number }[]; coins: number; coinsLabel: string; xp: number; quest?: { online: boolean; format: "1v1" | "2v2" | "bots"; mode: BattleMode; roundsWon: number } }
  | { id: string; kind: "multi"; caseId: string; drops: { uid: string; skinId: string; wear?: Wear; float?: number }[]; cash: { amount: number; label: string }[] }
  | { id: string; kind: "bonus"; caseName: string; cost: number; profit: number; result: "profit" | "skin" | "jackpot" | "miss"; skinId?: string; wear?: Wear; float?: number };

export type Toast = { id: number; text: string; tone: "info" | "gold" | "reward" };

const freshDaily = (): Daily => ({ day: dayKey(), progress: {}, claimed: [], checkedIn: false, refillUsed: false });
const freshStats = (): Stats => ({ opened: 0, spent: 0, sold: 0, earned: 0, upgrades: 0, upgradesWon: 0, contracts: 0, battles: 0, battlesWon: 0, bestRank: -1, peakValue: 0 });

const initialState = (): DemoState => ({
  version: 2,
  name: "Player",
  coins: STARTING_COINS,
  start2500: true,
  xp: 0,
  inventory: [],
  history: [{ at: Date.now(), amount: STARTING_COINS, reason: "Starting demo balance", balance: STARTING_COINS }],
  drops: [],
  pending: null,
  daily: freshDaily(),
  streak: { last: null, count: 0 },
  claimedSets: [],
  achievements: [],
  stats: freshStats()
});

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const skinById = new Map(skins.map((s) => [s.id, s]));
export const caseById = new Map(cases.map((c) => [c.id, c]));

export function inventoryValue(inventory: { skinId: string; wear?: Wear }[]) {
  return inventory.reduce((sum, i) => sum + itemValue(i.skinId, i.wear), 0);
}

export function achievementProgress(s: DemoState): AchievementProgress {
  return {
    opened: s.stats.opened, sold: s.stats.sold, upgradesWon: s.stats.upgradesWon, contracts: s.stats.contracts, battlesWon: s.stats.battlesWon,
    level: levelFromXp(s.xp).level, peakValue: Math.max(s.stats.peakValue, inventoryValue(s.inventory)), bestRank: s.stats.bestRank
  };
}

// ---------- pure helpers ----------
function rollDay(s: DemoState): DemoState {
  return s.daily.day === dayKey() ? s : { ...s, daily: freshDaily() };
}

function addCoins(s: DemoState, amount: number, reason: string, earned = true): DemoState {
  const coins = s.coins + amount;
  return {
    ...s,
    coins,
    history: [{ at: Date.now(), amount, reason, balance: coins }, ...s.history].slice(0, 200),
    stats: earned && amount > 0 ? { ...s.stats, earned: s.stats.earned + amount } : s.stats
  };
}

/** Weekly challenge progress (a new week starts from zero). */
function weekBump(s: DemoState, id: WeeklyId, by = 1): DemoState {
  const week = weekKey();
  const w = s.weekly?.week === week ? s.weekly : { week, progress: {}, claimed: [] };
  return { ...s, weekly: { ...w, progress: { ...w.progress, [id]: (w.progress[id] ?? 0) + by } } };
}
/** Adds battle pass XP (a new season starts from zero) and announces new tiers. */
function passBump(s: DemoState, amount: number, notes?: string[]): DemoState {
  const season = seasonKey();
  const p = s.pass?.season === season ? s.pass : { season, xp: 0, claimed: [] };
  const before = passTier(p.xp);
  const xp = p.xp + amount;
  const after = passTier(xp);
  if (notes && after > before) notes.push(after >= PASS_TIERS ? "Battle pass complete! Claim your rewards" : `Battle pass tier ${after} reached — claim it on the pass`);
  return { ...s, pass: { ...p, xp } };
}

/** Adds (or removes) prize-wheel spins. */
function addSpins(s: DemoState, wheel: WheelKind, count: number): DemoState {
  const spins = { basic: 0, gold: 0, ...s.spins };
  spins[wheel] = Math.max(0, spins[wheel] + count);
  return { ...s, spins };
}

/** Pays one battle pass tier. */
function payTier(s: DemoState, tier: number): DemoState {
  const r = seasonRewards()[tier - 1];
  let next = s;
  if (r.kind === "coins") next = addCoins(next, r.amount, `Battle pass tier ${tier}`);
  if (r.kind === "case") next = { ...next, freeCases: { ...next.freeCases, [r.caseId]: (next.freeCases?.[r.caseId] ?? 0) + 1 } };
  if (r.kind === "item" && skinById.has(r.skinId)) next = addItems(next, [{ skinId: r.skinId, caseId: null, source: "level" }]);
  if (r.kind === "title") next = { ...next, titles: [...new Set([...(next.titles ?? []), r.title])] };
  if (r.kind === "spin") next = addSpins(next, r.wheel, r.count);
  // The last tier also unlocks the season legend title.
  if (tier === PASS_TIERS) next = { ...next, titles: [...new Set([...(next.titles ?? []), passTitles[PASS_TIERS].replace("{0}", String(seasonNumber()))])] };
  return { ...next, pass: { ...next.pass!, claimed: [...next.pass!.claimed, tier] } };
}

const isLiveEvent = (item?: CaseItem) => !!item?.eventId && eventRotation().live.includes(item.eventId);

function bump(s: DemoState, id: MissionId, by = 1): DemoState {
  return { ...s, daily: { ...s.daily, progress: { ...s.daily.progress, [id]: (s.daily.progress[id] ?? 0) + by } } };
}

/** Moves accepted missions of the current day and week forward. */
function quest(s: DemoState, ev: QuestEvent): DemoState {
  const log = s.quests;
  if (!log) return s;
  let changed = false;
  const next: QuestLog = {};
  for (const q of currentQuests()) {
    const e = log[q.id];
    if (!e) continue;
    const step = questStep(q, e, ev);
    if (step) changed = true;
    next[q.id] = step ?? e;
  }
  return changed ? { ...s, quests: next } : s;
}
const played = (s: DemoState, m: PlayMode) => quest(s, { t: "mode", mode: m });

/** Keeps the last 80 online battles (never one still waiting for its prize or refund). */
function pruneOnline(o: Record<string, OnlineRecord>) {
  const list = Object.entries(o).sort((a, b) => b[1].at - a[1].at);
  return Object.fromEntries(list.filter(([, r], i) => i < 80 || r.status === "paid"));
}

/** Settles an online battle once: refund if cancelled or the seat was lost before the start, items if the team won. */
function settleOnline(s: DemoState, v: BattleView, userId: string, notes: string[]): DemoState {
  const rec = s.online?.[v.code];
  if (!rec || rec.status !== "paid" || (rec.user && rec.user !== userId)) return s;
  if (v.status === "cancelled" || v.you === null) {
    notes.push(`Online battle ${v.code}: entry refunded`);
    const next = addCoins(s, rec.cost, `Online battle ${v.code} refunded`, false);
    return { ...stat(next, { spent: Math.max(0, next.stats.spent - rec.cost) }), online: { ...next.online, [v.code]: { ...rec, status: "refunded" } } };
  }
  if (v.status !== "finished") return s;
  const me = v.you;
  const seat = v.seats.find((x) => x.seat === me);
  const won = !!seat && v.winner_team === seat.team;
  const mine = v.rounds.map((r) => r[me][0]).filter((id) => skinById.has(id));
  // Online items carry the wear their reference price is for, so they are worth what the battle showed.
  const items = prizeItems(v, me).filter((i) => skinById.has(i.skinId)).map((i) => {
    const w = wearFromName(referencePrices[i.skinId]?.wear);
    return { skinId: i.skinId, caseId: i.caseId, ...(w ? { wear: w, float: floatFor(i.skinId, w) } : {}) };
  });
  const roundsWon = v.rounds.filter((r) => roundWinners(r, v.mode).includes(me)).length;
  const reveal: PendingReveal = {
    id: `online-${v.code}`, kind: "battle", won, seen: mine, items, coins: 0, coinsLabel: "",
    xp: mine.reduce((a, id) => a + xpForDrop[tierOf(skinById.get(id)!) ?? "Mil-Spec"], 0),
    quest: { online: true, format: v.format, mode: v.mode, roundsWon }
  };
  let next = stat(s, { battles: s.stats.battles + 1, opened: s.stats.opened + v.cases.length });
  next = bump(bump(bump(next, "battle-1"), "open-3", v.cases.length), "spend-20", rec.cost);
  for (const c of v.cases) next = quest(next, { t: "open", caseId: c, count: 1 });
  next = played(next, "online");
  next = passBump(next, passXp.caseOpened * v.cases.length, notes);
  next = applyReveal({ ...next, reveals: [...(next.reveals ?? []), reveal] }, reveal.id, notes);
  notes.push(won ? `Online battle won: +${formatMoney(seat?.prize ?? 0)} in items` : `Online battle ${v.code} finished`);
  return { ...next, online: { ...next.online, [v.code]: { ...rec, status: "done" } } };
}

function stat(s: DemoState, patch: Partial<Stats>): DemoState {
  return { ...s, stats: { ...s.stats, ...patch } };
}

/** Records the best tier ever obtained (for achievements). */
function obtained(s: DemoState, skin: Skin): DemoState {
  const rank = tierRank[tierOf(skin) ?? "Mil-Spec"];
  return rank > s.stats.bestRank ? stat(s, { bestRank: rank }) : s;
}

/** Adds items; any item without a wear gets one rolled with the real wear odds. */
function addItems(s: DemoState, items: { skinId: string; caseId: string | null; source: ItemSource; wear?: Wear; float?: number }[]): DemoState {
  const now = Date.now();
  const withWear = items.map((i) => (i.wear ? i : { ...i, ...(rollWear(i.skinId) ?? {}) }));
  let next: DemoState = { ...s, inventory: [...withWear.map((i) => ({ ...i, uid: uid(), at: now })), ...s.inventory] };
  for (const i of items) next = obtained(next, skinById.get(i.skinId)!);
  return next;
}

/** Pays out one pending reveal and removes it. An unknown id is a no-op, so settling twice is safe. */
function applyReveal(s: DemoState, id: string, notes: string[]): DemoState {
  const r = (s.reveals ?? []).find((x) => x.id === id);
  if (!r) return s;
  let next: DemoState = { ...s, reveals: (s.reveals ?? []).filter((x) => x.id !== id) };
  if (r.kind === "upgrade") {
    const won = r.outcome === "win";
    if (r.outcome === "boost") next = { ...next, upgradeBoost: true };
    next = bump(stat(next, { upgrades: next.stats.upgrades + 1, upgradesWon: next.stats.upgradesWon + (won ? 1 : 0) }), "trade-1");
    if (won && skinById.has(r.targetId)) next = addItems(next, [{ skinId: r.targetId, caseId: null, source: "upgrade", ...(r.targetWear ? { wear: r.targetWear, float: floatFor(r.targetId, r.targetWear) } : {}) }]);
    if (r.defuseAmount > 0) next = addCoins(next, r.defuseAmount, "Defuse kit (upgrader)");
    // Defuse zone, or a miss saved by a kit: the staked items come back as they were.
    const back = (r.refund ?? []).filter((i) => skinById.has(i.skinId) && !next.inventory.some((x) => x.uid === i.uid));
    if (back.length) next = { ...next, inventory: [...back, ...next.inventory] };
    if (r.kitEarned) { next = { ...next, defuseKits: [...(next.defuseKits ?? []), r.kitEarned].slice(-UPGRADE_MAX_KITS) }; notes.push("Defuse kit earned: extra life"); }
    if (r.saved) notes.push("Defuse kit used: items kept");
    if (won) next = weekBump(next, "upgrade-win");
    next = played(passBump(next, passXp.upgrade, notes), "upgrade");
    return addXp(next, 15, notes);
  }
  if (r.kind === "multi") {
    // Several cases opened at once: every item is kept (it can be sold from the result screen), cash is credited.
    const caseItem = caseById.get(r.caseId);
    const live = caseItem?.eventId && eventRotation().live.includes(caseItem.eventId);
    const at = Date.now();
    let xp = 0;
    for (const d of r.drops) {
      const skin = skinById.get(d.skinId);
      if (!skin) continue;
      const tier = tierOf(skin) ?? "Mil-Spec";
      next = obtained(next, skin);
      if (tierRank[tier] >= tierRank.Restricted) next = bump(next, "restricted-plus");
      if (tierRank[tier] >= tierRank.Classified) next = weekBump(next, "classified-plus");
      xp += xpForDrop[tier] * (live ? EVENT_XP_MULTIPLIER : 1);
      next = {
        ...next,
        inventory: [{ uid: d.uid, skinId: d.skinId, caseId: r.caseId, source: "case" as const, at, wear: d.wear, float: d.float }, ...next.inventory],
        drops: [{ uid: d.uid, skinId: d.skinId, caseId: r.caseId, at, outcome: "kept" as const, wear: d.wear, float: d.float }, ...next.drops].slice(0, 500)
      };
    }
    if (r.drops.length) next = bump(next, "keep-5", r.drops.length);
    for (const c of r.cash) { next = addCoins(next, c.amount, `${c.label} from ${caseItem?.name ?? "case"}`); xp += xpForDrop["Mil-Spec"]; }
    return addXp(next, xp, notes);
  }
  if (r.kind === "battle") {
    next = stat(next, { battlesWon: next.stats.battlesWon + (r.won ? 1 : 0) });
    if (r.won) next = weekBump(next, "battle-win");
    for (const id of r.seen) { const sk = skinById.get(id); if (sk) next = obtained(next, sk); }
    const items = r.items.filter((i) => skinById.has(i.skinId)).map((i) => ({ ...i, source: "battle" as const }));
    if (items.length) next = addItems(next, items);
    const bigDrops = items.filter((i) => tierRank[tierOf(skinById.get(i.skinId)!) ?? "Mil-Spec"] >= tierRank.Classified).length;
    if (bigDrops) next = weekBump(next, "classified-plus", bigDrops);
    if (r.coins > 0) next = addCoins(next, r.coins, r.coinsLabel);
    next = passBump(next, passXp.battle, notes);
    if (r.quest) next = quest(next, { t: "battle", ...r.quest, won: r.won });
    return addXp(next, r.xp, notes);
  }
  if (r.result === "profit") return addCoins(next, r.cost + r.profit, `${r.caseName} payout (+${formatMoney(r.profit)})`);
  if ((r.result === "skin" || r.result === "jackpot") && r.skinId && skinById.has(r.skinId)) return addItems(next, [{ skinId: r.skinId, caseId: null, source: "case", wear: r.wear, float: r.float }]);
  return next;
}

function addXp(s: DemoState, amount: number, notes: string[]): DemoState {
  const before = levelFromXp(s.xp).level;
  let next: DemoState = { ...s, xp: s.xp + amount };
  const after = levelFromXp(next.xp).level;
  for (let lvl = before + 1; lvl <= after; lvl++) {
    next = addCoins(next, levelCoinReward(lvl), `Level ${lvl} reward`);
    notes.push(`Level ${lvl}! +${formatMoney(levelCoinReward(lvl))} demo balance`);
    const itemId = levelItemRewards[lvl];
    if (itemId && skinById.has(itemId)) {
      next = addItems(next, [{ skinId: itemId, caseId: null, source: "level" }]);
      const skin = skinById.get(itemId)!;
      notes.push(`Level ${lvl} item: ${skin.weapon} | ${skin.name} added to your collection`);
    }
  }
  return next;
}

const label = (skin: Skin) => `${skin.weapon} | ${skin.name}`;

function finalize(s: DemoState, outcome: "kept" | "sold", notes: string[]): DemoState {
  if (!s.pending) return s;
  const p = s.pending;
  if (p.cash) {
    const caseName = caseById.get(p.caseId)?.name ?? "case";
    const next = addCoins({ ...rollDay(s), pending: null }, p.cash.amount, `${p.cash.label} from ${caseName}`);
    return addXp(next, xpForDrop["Mil-Spec"], notes);
  }
  const skin = skinById.get(p.skinId)!;
  const tier = tierOf(skin) ?? "Mil-Spec";
  const caseItem = caseById.get(p.caseId);
  let next: DemoState = obtained({ ...rollDay(s), pending: null, drops: [{ ...p, outcome }, ...s.drops].slice(0, 500) }, skin);
  if (tierRank[tier] >= tierRank.Restricted) next = bump(next, "restricted-plus");
  if (tierRank[tier] >= tierRank.Classified) next = weekBump(next, "classified-plus");
  const live = caseItem?.eventId && eventRotation().live.includes(caseItem.eventId);
  next = addXp(next, xpForDrop[tier] * (live ? EVENT_XP_MULTIPLIER : 1), notes);
  if (outcome === "kept") {
    next = bump({ ...next, inventory: [{ uid: p.uid, skinId: p.skinId, caseId: p.caseId, source: "case", at: p.at, wear: p.wear, float: p.float }, ...next.inventory] }, "keep-5");
  } else {
    next = addCoins(bump(next, "sell-1"), itemValue(skin.id, p.wear), `Sold ${label(skin)}${p.wear ? ` (${p.wear})` : ""}`);
    next = stat(next, { sold: next.stats.sold + 1 });
  }
  return next;
}

/** Older saved profiles (version 1, recycle instead of sell) are upgraded in place. */
function migrate(raw: Record<string, unknown>): DemoState {
  const base = initialState();
  const old = raw as Partial<DemoState> & { stats?: Partial<Stats> & { recycled?: number }; drops?: { outcome: string }[] };
  return {
    ...base,
    ...old,
    version: 2,
    drops: (old.drops ?? []).map((d) => ({ ...(d as DropRecord), outcome: d.outcome === "kept" ? "kept" : "sold" })),
    achievements: old.achievements ?? [],
    stats: { ...freshStats(), ...old.stats, sold: old.stats?.sold ?? old.stats?.recycled ?? 0 },
    daily: { ...freshDaily(), ...old.daily }
  };
}

function load(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseSave(JSON.parse(raw)) : initialState();
  } catch {
    return initialState();
  }
}

/** A saved profile (from this browser or from the account's cloud save) → a valid current state. */
export function parseSave(parsed: unknown): DemoState {
  try {
    if (!parsed || typeof parsed !== "object") return initialState();
    const p = parsed as Record<string, unknown> & { version?: number; start2500?: boolean };
    if (p.version !== 1 && p.version !== 2) return initialState();
    let state = migrate(p);
    // The Streak upgrader was removed: an unfinished run gives its item back.
    const run = (p as { streakRun?: { item?: { skinId?: string; wear?: Wear | null } } | null }).streakRun;
    if (run?.item?.skinId && skinById.has(run.item.skinId)) { const it = run.item as { skinId: string; wear?: Wear | null }; state = addItems(state, [{ skinId: it.skinId, caseId: null, source: "upgrade", ...(it.wear ? { wear: it.wear, float: floatFor(it.skinId, it.wear) } : {}) }]); }
    delete (state as { streakRun?: unknown }).streakRun;
    if (!Array.isArray(state.defuseKits)) state.defuseKits = [];
    state.defuseKits = state.defuseKits.filter((k) => typeof k === "number" && k > 0).slice(-UPGRADE_MAX_KITS);
    // The starting balance went from $100 to $2,500: older profiles get the difference once.
    if (!p.start2500) state = { ...addCoins(state, STARTING_COINS - OLD_STARTING_COINS, "Starting balance raised to $2,500", false), start2500: true };
    // Items that no longer exist in the catalogue are dropped.
    state.inventory = state.inventory.filter((i) => skinById.has(i.skinId));
    // Items saved before wears existed keep the wear their old price referred to.
    state.inventory = state.inventory.map((i) => {
      if (isWear(i.wear)) return i;
      const w = wearFromName(referencePrices[i.skinId]?.wear);
      return w ? { ...i, wear: w, float: floatFor(i.skinId, w) } : i;
    });
    // A drop left unresolved (tab closed mid-spin) is kept, so nothing is lost.
    // Reveals interrupted by a reload are paid out now: the items or balance used are never lost.
    for (const r of state.reveals ?? []) state = applyReveal(state, r.id, []);
    return rollDay(state.pending ? finalize(state, "kept", []) : state);
  } catch {
    return initialState();
  }
}

// ---------- context ----------
type OpenResult = { roll: CaseRoll; uid: string } | { error: string };
export type MultiOpenResult = { rolls: CaseRoll[]; uids: string[]; revealId: string } | { error: string };
export const MAX_MULTI_OPEN = 5;
export type BonusOutcome = { kind: "profit"; profit: number } | { kind: "skin" | "jackpot"; skin: Skin; wear?: Wear; float?: number } | { kind: "miss" };
export type BonusCaseResult = (BonusOutcome & { revealId: string }) | { error: string };
export type UpgradeResult = { won: boolean; chance: number; roll: number; target: Skin; outcome: UpgradeOutcome; boosted: boolean; defuseAmount: number; revealId: string; inputValue: number; saved: boolean; kitEarned: boolean; kitsLeft: number; targetWear: Wear | null; targetValue: number } | { error: string };
export type ContractResult = { skin: Skin; wear?: Wear; float?: number } | { error: string };
export type BattleOutcome = BattleResult | { error: string };
export type AimResult = { reward: { basic: number; gold: number; coins: number }; rewarded: boolean; best: boolean; runsLeft: number };
export type WheelResult = { index: number; win: WheelWin } | { error: string };
/** Changes an administrator can make to their own demo profile from the command console. */
export type AdminOp =
  | { kind: "coins"; amount: number }
  | { kind: "setCoins"; amount: number }
  | { kind: "xp"; amount: number }
  | { kind: "level"; level: number }
  | { kind: "items"; skinIds: string[] }
  | { kind: "freeCase"; caseId: string; count: number }
  | { kind: "pass"; tier: number }
  | { kind: "resetDaily" }
  | { kind: "title"; title: string }
  | { kind: "spins"; wheel: WheelKind; count: number };

type DemoApi = {
  state: DemoState;
  hydrated: boolean;
  level: ReturnType<typeof levelFromXp>;
  value: number;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  /** Opens one case; with free = true it uses a battle pass free opening instead of balance. */
  openCase: (item: CaseItem, free?: boolean) => OpenResult;
  openBonusCase: (caseId: string) => BonusCaseResult;
  resolveDrop: (outcome: "kept" | "sold") => void;
  sellOwned: (itemUids: string[]) => void;
  upgrade: (itemUids: string[], targetId: string, targetWear?: Wear | null) => UpgradeResult;
  /** Opens `count` copies of a case at once; results wait in a reveal until the reels stop (settleReveal). */
  openMany: (item: CaseItem, count: number) => MultiOpenResult;
  /** Pays out a pending reveal (call when its animation ends). Safe to call more than once. */
  settleReveal: (id: string) => void;
  contract: (itemUids: string[]) => ContractResult;
  battle: (caseIds: string[], bots: number, mode?: BattleMode, revealDelayMs?: number, borrow?: number) => BattleOutcome;
  claimMission: (id: MissionId) => void;
  claimWeekly: (id: WeeklyId) => void;
  /** Accepts a mission offer (lib/quests.ts); only progress after accepting counts. */
  acceptQuest: (id: string) => void;
  claimQuest: (id: string) => void;
  /** Counts a share (invite, spectator link or result) for the missions. */
  trackShare: () => void;
  /** Pays the entry of an online battle once. Returns an error text, or null. */
  onlinePay: (code: string, cost: number, key: string | undefined, userId: string) => string | null;
  /** Settles a paid online battle when it is finished or cancelled (safe to call repeatedly). */
  onlineSettle: (view: BattleView, userId: string) => void;
  toggleFavorite: (uid: string) => void;
  claimAchievement: (id: string) => void;
  checkIn: () => void;
  claimRefill: () => void;
  claimSet: (id: string) => void;
  rename: (name: string) => void;
  reset: () => void;
  /** Ends a Target rush round: pays the score reward (first runs of the day) and records the best score. */
  finishAim: (score: number) => AimResult;
  /** Replaces the whole profile (account sign-in / sign-out). null starts a fresh one. */
  replaceSave: (save: unknown | null) => void;
  /** Claims one reached battle pass tier (or every reached tier with "all"). */
  claimPass: (tier: number | "all") => void;
  /** Shows a battle pass title on the profile (null hides it). */
  setTitle: (title: string | null) => void;
  /** Admin console: applies a change to this profile (the console is only shown to administrators). */
  adminRun: (op: AdminOp) => void;
  /** Spends one earned spin of a prize wheel; the prize is decided and paid now, the toast waits for the animation. */
  spinWheel: (kind: WheelKind) => WheelResult;
  /** The current profile, as saved. */
  snapshot: () => DemoState;
};

const DemoContext = createContext<DemoApi | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    setState(load());
    setHydrated(true);
    const timer = window.setInterval(() => setState((s) => rollDay(s)), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const toast = useCallback((text: string, tone: Toast["tone"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  const commit = useCallback((fn: (s: DemoState, notes: string[]) => DemoState, toastDelayMs = 0) => {
    const notes: string[] = [];
    let next = fn(rollDay(ref.current), notes);
    const value = inventoryValue(next.inventory);
    if (value > next.stats.peakValue) next = stat(next, { peakValue: value });
    const before = achievementProgress(ref.current);
    const after = achievementProgress(next);
    for (const a of achievements) {
      if (!next.achievements.includes(a.id) && a.metric(before) < a.goal && a.metric(after) >= a.goal) notes.push(`Achievement unlocked: ${a.title} — claim it in Rewards`);
    }
    ref.current = next;
    setState(next);
    // Battles delay their notes until the animation has revealed the result.
    if (toastDelayMs > 0) window.setTimeout(() => notes.forEach((n) => toast(n, "reward")), toastDelayMs);
    else notes.forEach((n) => toast(n, "reward"));
  }, [toast]);

  const openBonusCase = useCallback((caseId: string): BonusCaseResult => {
    const spec = bonusCases.find((item) => item.id === caseId);
    if (!spec) return { error: "That demo case is unavailable." };
    const current = rollDay(ref.current);
    if (current.pending) return { error: "Resolve your current drop first." };
    if (current.coins < spec.cost) return { error: "Not enough demo balance." };

    const betterSkin = bonusCaseSkin(spec.betterSkinId);
    const jackpotSkin = bonusCaseSkin(spec.jackpotSkinId);
    if (!betterSkin || !jackpotSkin) return { error: "The case contents are unavailable." };
    const jackpotChance = bonusCaseJackpotChance(spec);
    const roll = Math.random();
    const outcome: BonusOutcome = roll < 0.68
      ? { kind: "profit", profit: spec.profit }
      : roll < 0.72
        ? { kind: "skin", skin: betterSkin, ...(rollWear(betterSkin.id) ?? {}) }
        : roll < 0.72 + jackpotChance
          ? { kind: "jackpot", skin: jackpotSkin, ...(rollWear(jackpotSkin.id) ?? {}) }
          : { kind: "miss" };
    const revealId = uid();
    // The entry is paid now; the payout waits in `reveals` until the reel stops (settleReveal), so nothing spoils it.
    const reveal: PendingReveal = { id: revealId, kind: "bonus", caseName: spec.name, cost: spec.cost, profit: spec.profit, result: outcome.kind, skinId: "skin" in outcome ? outcome.skin.id : undefined, wear: "skin" in outcome ? outcome.wear : undefined, float: "skin" in outcome ? outcome.float : undefined };
    commit((cur) => {
      let next = addCoins(cur, -spec.cost, `Opened ${spec.name}`, false);
      next = bump(bump(stat(next, { opened: next.stats.opened + 1, spent: next.stats.spent + spec.cost }), "open-3"), "bonus-1");
      next = played(quest(next, { t: "open", caseId: spec.id, count: 1 }), "bonus");
      next = passBump(next, passXp.caseOpened);
      return { ...next, reveals: [...(next.reveals ?? []), reveal] };
    });
    // Safety net: a reveal that never finishes (tab hidden, page left) still settles.
    window.setTimeout(() => commit((cur, notes) => applyReveal(cur, revealId, notes)), 15_000);
    return { ...outcome, revealId };
  }, [commit]);

  const openMany = useCallback((item: CaseItem, count: number): MultiOpenResult => {
    const s = rollDay(ref.current);
    if (!Number.isInteger(count) || count < 2 || count > MAX_MULTI_OPEN) return { error: `Open 2–${MAX_MULTI_OPEN} cases at once.` };
    if (s.pending) return { error: "Resolve your current drop first." };
    const cost = item.coinCost * count;
    if (s.coins < cost) return { error: "Not enough demo balance." };
    const rolls = Array.from({ length: count }, () => rollCase(item));
    const uids = rolls.map(() => uid());
    const revealId = uid();
    const reveal: PendingReveal = {
      id: revealId, kind: "multi", caseId: item.id,
      drops: rolls.flatMap((r, i) => (r.kind === "item" ? [{ uid: uids[i], skinId: r.skin.id, wear: r.wear, float: r.float }] : [])),
      cash: rolls.flatMap((r) => (r.kind === "cash" ? [{ amount: r.cash.amount, label: r.cash.label }] : []))
    };
    commit((cur) => {
      let next = addCoins(cur, -cost, `Opened ${count}× ${item.name}`, false);
      next = bump(bump(bump(next, "open-3", count), "multi-open"), "spend-20", cost);
      if (item.eventId) next = bump(next, "open-event", count);
      if (isLiveEvent(item)) next = weekBump(next, "event-open", count);
      next = stat(next, { opened: next.stats.opened + count, spent: next.stats.spent + cost });
      next = played(quest(next, { t: "open", caseId: item.id, count }), "multi");
      next = passBump(next, passXp.caseOpened * count);
      return { ...next, reveals: [...(next.reveals ?? []), reveal] };
    });
    // Safety net: the reels normally settle it when they stop.
    window.setTimeout(() => commit((cur, notes) => applyReveal(cur, revealId, notes)), 20_000);
    return { rolls, uids, revealId };
  }, [commit]);

  const openCase = useCallback((item: CaseItem, free = false): OpenResult => {
    const s = rollDay(ref.current);
    if (s.pending) return { error: "Resolve your current drop first." };
    if (free && !(s.freeCases?.[item.id] ?? 0)) return { error: "You have no free openings of this case." };
    if (!free && s.coins < item.coinCost) return { error: "Not enough demo balance." };
    const roll = rollCase(item);
    const id = uid();
    const at = Date.now();
    const pending: Pending = roll.kind === "item"
      ? { uid: id, skinId: roll.skin.id, caseId: item.id, at, wear: roll.wear, float: roll.float }
      : { uid: id, skinId: "", caseId: item.id, at, cash: { amount: roll.cash.amount, label: roll.cash.label } };
    commit((cur, notes) => {
      let next: DemoState;
      if (free) {
        const left = (cur.freeCases?.[item.id] ?? 1) - 1;
        const freeCases = { ...cur.freeCases };
        if (left > 0) freeCases[item.id] = left; else delete freeCases[item.id];
        next = bump({ ...cur, freeCases }, "open-3");
      } else {
        next = addCoins(cur, -item.coinCost, `Opened ${item.name}`, false);
        next = bump(bump(next, "open-3"), "spend-20", item.coinCost);
      }
      if (item.eventId) next = bump(next, "open-event");
      if (isLiveEvent(item)) next = weekBump(next, "event-open");
      next = played(quest(next, { t: "open", caseId: item.id, count: 1 }), "case");
      next = passBump(next, passXp.caseOpened, notes);
      return { ...stat(next, { opened: next.stats.opened + 1, spent: next.stats.spent + (free ? 0 : item.coinCost) }), pending };
    });
    return { roll, uid: id };
  }, [commit]);

  const upgrade = useCallback((itemUids: string[], targetId: string, targetWear: Wear | null = null): UpgradeResult => {
    const s = ref.current;
    const inputs = s.inventory.filter((i) => itemUids.includes(i.uid));
    const target = skinById.get(targetId);
    if (!target || inputs.length === 0 || inputs.length !== itemUids.length) return { error: "Choose items from your collection and a target." };
    if (inputs.length > MAX_UPGRADE_INPUTS) return { error: `Use at most ${MAX_UPGRADE_INPUTS} items.` };
    const inputValue = inventoryValue(inputs);
    const targetValue = itemValue(targetId, targetWear);
    const base = upgradeChance(inputValue, targetValue);
    if (base <= 0) return { error: "The target must be worth more than your items." };
    const boosted = !!s.upgradeBoost;
    const chance = boosted ? boostedChance(base) : base;
    const roll = Math.random() * 100;
    const outcome = upgradeOutcome(roll, chance);
    const won = outcome === "win";
    // A miss (or Boost) with a defuse kit that covers this stake: the kit is spent and the items come back.
    const kits = s.defuseKits ?? [];
    const kitIdx = outcome === "lose" || outcome === "boost" ? pickKit(kits, inputValue) : -1;
    const saved = kitIdx >= 0;
    // Landing on Defuse keeps the items and earns a kit that covers stakes up to this one.
    const kitEarned = outcome === "defuse";
    const kitsLeft = Math.min(UPGRADE_MAX_KITS, kits.length - (saved ? 1 : 0) + (kitEarned ? 1 : 0));
    const defuseAmount = 0;
    // The items go now and the prize waits in `reveals`: the wheel calls settleReveal when it stops, so the
    // balance and collection change at the exact moment the result is shown (or on reload, never lost).
    const revealId = uid();
    commit((cur) => ({
      ...cur,
      inventory: cur.inventory.filter((i) => !itemUids.includes(i.uid)),
      upgradeBoost: false,
      defuseKits: saved ? (cur.defuseKits ?? []).filter((_, i) => i !== kitIdx) : cur.defuseKits,
      reveals: [...(cur.reveals ?? []), { id: revealId, kind: "upgrade", outcome, targetId, targetWear: targetWear ?? undefined, defuseAmount, prize: null, ...(saved || kitEarned ? { refund: inputs } : {}), ...(kitEarned ? { kitEarned: inputValue } : {}), ...(saved ? { saved: true } : {}) }]
    }));
    window.setTimeout(() => commit((cur, notes) => applyReveal(cur, revealId, notes)), UPGRADE_SPIN_MS + 10_000);
    return { won, chance, roll, target, outcome, boosted, defuseAmount, revealId, inputValue, saved, kitEarned, kitsLeft, targetWear, targetValue };
  }, [commit]);

  const contract = useCallback((itemUids: string[]): ContractResult => {
    const s = ref.current;
    const inputs = s.inventory.filter((i) => itemUids.includes(i.uid));
    const tier = contractTier(inputs);
    if (!tier || inputs.length !== itemUids.length || inputs.length !== CONTRACT_SIZE[tier]) return { error: "A contract needs the right number of items, all of the same rarity." };
    const out = rollContract(inputs);
    const outWear = rollWear(out.skin.id);
    commit((cur, notes) => {
      let next: DemoState = { ...cur, inventory: cur.inventory.filter((i) => !itemUids.includes(i.uid)) };
      next = addItems(bump(stat(next, { contracts: next.stats.contracts + 1 }), "trade-1"), [{ skinId: out.skin.id, caseId: out.caseId, source: "contract", ...(outWear ?? {}) }]);
      next = played(next, "contract");
      next = passBump(next, passXp.contract, notes);
      return addXp(next, xpForDrop[tierOf(out.skin) ?? "Mil-Spec"], notes);
    });
    return { skin: out.skin, wear: outWear?.wear, float: outWear?.float };
  }, [commit]);

  const battle = useCallback((caseIds: string[], bots: number, mode: BattleMode = "classic", revealDelayMs = 0, borrow = 0): BattleOutcome => {
    const s = rollDay(ref.current);
    const list = caseIds.map((id) => caseById.get(id)).filter((c): c is CaseItem => !!c);
    if (list.length === 0 || list.length !== caseIds.length || list.length > BATTLE_MAX_ROUNDS) return { error: `Pick 1–${BATTLE_MAX_ROUNDS} cases.` };
    if (bots < 1 || bots > 3) return { error: "Choose 1–3 bot opponents." };
    if (!(BATTLE_BORROW_STEPS as readonly number[]).includes(borrow)) return { error: "Invalid borrow amount." };
    const cost = battleStake(list.reduce((a, c) => a + c.coinCost, 0), borrow);
    if (s.coins < cost) return { error: "Not enough demo balance." };
    if (s.pending) return { error: "Resolve your current drop first." };
    const result = { ...simulateBattle(caseIds, bots, s.name, Math.random, mode), borrow };
    const won = result.winner === 0;
    // Only the entry is paid now. Items, pot and XP wait in `reveals` until the arena shows the winner.
    const revealId = uid();
    const reveal: PendingReveal = {
      id: revealId, kind: "battle", won,
      seen: result.drops.map((round) => round[0]),
      items: won && borrow === 0 ? result.drops.flatMap((round, r) => round.map((skinId, p) => ({ skinId, caseId: caseIds[r], ...(result.wears?.[r][p] ?? {}) }))) : [],
      coins: won && borrow > 0 ? battleStake(result.totals.reduce((a, t) => a + t, 0), borrow) : 0,
      coinsLabel: `Battle win (${Math.round((1 - borrow) * 100)}% of the pot)`,
      xp: result.drops.reduce((a, round) => a + xpForDrop[tierOf(skinById.get(round[0])!) ?? "Mil-Spec"], 0),
      quest: { online: false, format: "bots", mode, roundsWon: result.drops.filter((round, r) => { const v = round.map((id, p) => itemValue(id, result.wears?.[r]?.[p]?.wear)); return v[0] === (mode === "crazy" ? Math.min(...v) : Math.max(...v)); }).length }
    };
    commit((cur) => {
      let next = addCoins(cur, -cost, `Case battle (${list.length} case${list.length > 1 ? "s" : ""} vs ${bots} bot${bots > 1 ? "s" : ""}${borrow ? `, ${Math.round(borrow * 100)}% borrowed` : ""})`, false);
      next = bump(stat(next, { battles: next.stats.battles + 1, spent: next.stats.spent + cost, opened: next.stats.opened + list.length }), "battle-1");
      next = bump(bump(next, "open-3", list.length), "spend-20", cost);
      if (list.some((c) => c.eventId)) next = bump(next, "open-event");
      next = passBump(next, passXp.caseOpened * list.length);
      for (const c of list) next = quest(next, { t: "open", caseId: c.id, count: 1 });
      next = played(next, "battle");
      return { ...next, reveals: [...(next.reveals ?? []), reveal] };
    });
    // Safety net: if the arena never reports the end (tab hidden, page left), the prize still lands.
    const goldRounds = result.drops.filter((round) => round.some((id) => skinById.get(id)?.goldTier)).length;
    window.setTimeout(() => commit((cur, notes) => applyReveal(cur, revealId, notes)), revealDelayMs + goldRounds * 7600 + 15_000);
    return { ...result, revealId };
  }, [commit]);

  const onlinePay = useCallback((code: string, cost: number, key: string | undefined, userId: string): string | null => {
    const s = rollDay(ref.current);
    // Already paid and not yet settled: nothing to pay. A refunded entry (left, then joined again) is paid again.
    if (s.online?.[code]?.status === "paid") return null;
    if (s.coins < cost) return "Not enough demo balance.";
    commit((cur) => {
      if (cur.online?.[code]?.status === "paid") return cur;
      const next = addCoins(cur, -cost, `Online battle ${code} (entry)`, false);
      return { ...stat(next, { spent: next.stats.spent + cost }), online: pruneOnline({ ...next.online, [code]: { cost, key, user: userId, at: Date.now(), status: "paid" } }) };
    });
    return null;
  }, [commit]);

  const finishAim = useCallback((score: number): AimResult => {
    const s = rollDay(ref.current);
    const clean = Math.max(0, Math.min(aimScoreCap, Math.floor(score)));
    const today = dayKey();
    const aim = s.aim?.day === today ? s.aim : { best: s.aim?.best ?? 0, day: today, rewarded: 0, plays: 0 };
    const rewarded = aim.rewarded < AIM_REWARDED_RUNS;
    const reward = rewarded ? aimReward(clean) : { basic: 0, gold: 0, coins: 0 };
    const best = clean > aim.best;
    commit((cur, notes) => {
      let next: DemoState = { ...cur, aim: { best: Math.max(aim.best, clean), day: today, rewarded: aim.rewarded + (rewarded ? 1 : 0), plays: aim.plays + 1 } };
      next = played(bump(next, "aim-1"), "aim");
      if (reward.coins) { next = addCoins(next, reward.coins, `Target rush: ${clean} points`); notes.push(`Target rush: +${formatMoney(reward.coins)} demo balance`); }
      if (reward.basic) next = addSpins(next, "basic", reward.basic);
      if (reward.gold) next = addSpins(next, "gold", reward.gold);
      next = passBump(next, passXp.aimRound, notes);
      return addXp(next, 10, notes);
    });
    return { reward, rewarded, best, runsLeft: Math.max(0, AIM_REWARDED_RUNS - aim.rewarded - (rewarded ? 1 : 0)) };
  }, [commit]);

  const replaceSave = useCallback((save: unknown | null) => {
    const next = save ? parseSave(save) : initialState();
    ref.current = next;
    setState(next);
  }, []);

  const api = useMemo<DemoApi>(() => ({
    state,
    hydrated,
    level: levelFromXp(state.xp),
    value: inventoryValue(state.inventory),
    toasts,
    dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    openCase,
    openBonusCase,
    openMany,
    upgrade,
    settleReveal: (id) => commit((s, notes) => applyReveal(s, id, notes)),
    contract,
    battle,
    resolveDrop: (outcome) => commit((s, notes) => finalize(s, outcome, notes)),
    sellOwned: (itemUids) => commit((s) => {
      const sold = s.inventory.filter((i) => itemUids.includes(i.uid));
      if (!sold.length) return s;
      const total = inventoryValue(sold);
      const reason = sold.length === 1 ? `Sold ${label(skinById.get(sold[0].skinId)!)}` : `Sold ${sold.length} items`;
      const next = addCoins({ ...s, inventory: s.inventory.filter((i) => !itemUids.includes(i.uid)) }, total, reason);
      return bump(stat(next, { sold: next.stats.sold + sold.length }), "sell-1", sold.length);
    }),
    claimMission: (id) => commit((s, notes) => {
      const m = missions.find((x) => x.id === id)!;
      if (s.daily.claimed.includes(id) || (s.daily.progress[id] ?? 0) < m.goal) return s;
      return passBump({ ...addCoins(s, m.reward, `Daily mission: ${m.title}`), daily: { ...s.daily, claimed: [...s.daily.claimed, id] } }, passXp.mission, notes);
    }),
    claimWeekly: (id) => commit((s, notes) => {
      const c = weeklyChallenges.find((x) => x.id === id);
      const w = s.weekly;
      if (!c || !w || w.week !== weekKey() || w.claimed.includes(id) || (w.progress[id] ?? 0) < c.goal) return s;
      return passBump({ ...addCoins(s, c.reward, `Weekly challenge: ${c.title}`), weekly: { ...w, claimed: [...w.claimed, id] } }, passXp.weekly, notes);
    }),
    acceptQuest: (id) => commit((s) => {
      const list = currentQuests();
      const q = list.find((x) => x.id === id);
      if (!q || s.quests?.[id]) return s;
      const log: QuestLog = Object.fromEntries(Object.entries(s.quests ?? {}).filter(([k]) => list.some((x) => x.id === k)));
      if (q.scope === "daily" && list.filter((x) => x.scope === "daily" && log[x.id]).length >= DAILY_ACCEPT_LIMIT) return s;
      return { ...s, quests: { ...log, [id]: { progress: 0 } } };
    }),
    claimQuest: (id) => commit((s, notes) => {
      const q = currentQuests().find((x) => x.id === id);
      const e = s.quests?.[id];
      if (!q || !e || e.claimed || e.progress < q.goal) return s;
      let next: DemoState = { ...s, quests: { ...s.quests, [id]: { ...e, claimed: true } } };
      if (q.reward.skinId && skinById.has(q.reward.skinId)) {
        const sk = skinById.get(q.reward.skinId)!;
        const w = wearFromName(referencePrices[sk.id]?.wear);
        next = addItems(next, [{ skinId: sk.id, caseId: null, source: "mission", ...(w ? { wear: w, float: floatFor(sk.id, w) } : {}) }]);
        notes.push(`Mission reward: ${sk.weapon} | ${sk.name} added to your collection`);
      } else next = addCoins(next, q.reward.coins ?? 0, `Mission: ${questText(q)}`);
      return passBump(next, q.scope === "daily" ? passXp.mission : passXp.weekly, notes);
    }),
    trackShare: () => commit((s) => quest(s, { t: "share" })),
    onlinePay,
    onlineSettle: (view, userId) => commit((s, notes) => settleOnline(s, view, userId, notes)),
    toggleFavorite: (itemUid) => commit((s) => {
      const fav = s.favorites ?? [];
      return { ...s, favorites: fav.includes(itemUid) ? fav.filter((x) => x !== itemUid) : [...fav, itemUid] };
    }),
    claimAchievement: (id) => commit((s) => {
      const a = achievements.find((x) => x.id === id);
      if (!a || s.achievements.includes(id) || a.metric(achievementProgress(s)) < a.goal) return s;
      return { ...addCoins(s, a.reward, `Achievement: ${a.title}`), achievements: [...s.achievements, id] };
    }),
    checkIn: () => commit((s, notes) => {
      if (s.daily.checkedIn) return s;
      const count = s.streak.last && isYesterday(s.streak.last) ? s.streak.count + 1 : 1;
      const reward = checkInReward(count);
      return passBump({ ...addCoins(s, reward, `Daily check-in (day ${count})`), daily: { ...s.daily, checkedIn: true }, streak: { last: dayKey(), count } }, passXp.checkIn, notes);
    }),
    claimRefill: () => commit((s) => {
      if (s.daily.refillUsed || s.coins >= REFILL_THRESHOLD) return s;
      return { ...addCoins(s, REFILL_AMOUNT, "Daily free refill"), daily: { ...s.daily, refillUsed: true } };
    }),
    claimSet: (id) => commit((s) => {
      const set = collectionSets.find((x) => x.id === id);
      if (!set || s.claimedSets.includes(id)) return s;
      const owned = new Set(s.inventory.map((i) => i.skinId));
      if (!set.itemIds.every((itemId) => owned.has(itemId))) return s;
      return { ...addCoins(s, set.reward, `Collection complete: ${set.name}`), claimedSets: [...s.claimedSets, id] };
    }),
    rename: (name) => commit((s) => ({ ...s, name: name.trim().slice(0, 24) || "Player" })),
    reset: () => commit(() => initialState()),
    finishAim,
    replaceSave,
    claimPass: (tier) => commit((s) => {
      const season = seasonKey();
      if (s.pass?.season !== season) return s;
      const reached = passTier(s.pass.xp);
      const tiers = tier === "all" ? Array.from({ length: reached }, (_, i) => i + 1) : [tier];
      let next = s;
      for (const t of tiers) if (t >= 1 && t <= reached && !next.pass!.claimed.includes(t)) next = payTier(next, t);
      return next;
    }),
    setTitle: (title) => commit((s) => ({ ...s, title: title && (s.titles ?? []).includes(title) ? title : null })),
    spinWheel: (kind) => {
      if (!(ref.current.spins?.[kind] ?? 0)) return { error: "You have no spins for this wheel." };
      const r = spinPrize(kind);
      commit((cur, notes) => {
        let next = played(addSpins(cur, kind, -1), "wheel");
        const w = r.win;
        if (w.kind === "coins") { next = addCoins(next, w.amount, kind === "gold" ? "Gold wheel" : "Prize wheel"); notes.push(`Wheel: +${formatMoney(w.amount)} demo balance`); }
        if (w.kind === "item") { next = addItems(next, [{ skinId: w.skinId, caseId: null, source: "wheel" }]); const sk = skinById.get(w.skinId)!; notes.push(`Wheel: ${sk.weapon} | ${sk.name} added to your collection`); }
        if (w.kind === "case") { next = { ...next, freeCases: { ...next.freeCases, [w.caseId]: (next.freeCases?.[w.caseId] ?? 0) + 1 } }; notes.push(`Wheel: free opening of ${caseById.get(w.caseId)?.name ?? w.caseId}`); }
        if (w.kind === "spin") { next = addSpins(next, w.wheel, w.count); notes.push(w.wheel === "gold" ? "Wheel: +1 gold wheel spin" : `Wheel: +${w.count} prize wheel spins`); }
        return next;
      }, 5200);
      return r;
    },
    adminRun: (op) => commit((s, notes) => {
      switch (op.kind) {
        case "coins": return addCoins(s, op.amount, "Admin: demo balance", false);
        case "setCoins": return addCoins(s, op.amount - s.coins, "Admin: demo balance", false);
        case "xp": return addXp(s, op.amount, notes);
        case "level": {
          let xp = 0;
          for (let l = 1; l < op.level; l++) xp += xpToNext(l);
          return { ...s, xp };
        }
        case "items": return addItems(s, op.skinIds.filter((id) => skinById.has(id)).map((skinId) => ({ skinId, caseId: null, source: "admin" as const })));
        case "freeCase": {
          const freeCases = { ...s.freeCases, [op.caseId]: Math.max(0, (s.freeCases?.[op.caseId] ?? 0) + op.count) };
          if (!freeCases[op.caseId]) delete freeCases[op.caseId];
          return { ...s, freeCases };
        }
        case "pass": {
          const season = seasonKey();
          const p = s.pass?.season === season ? s.pass : { season, xp: 0, claimed: [] };
          return { ...s, pass: { ...p, xp: op.tier * PASS_XP_PER_TIER, claimed: p.claimed.filter((t) => t <= op.tier) } };
        }
        case "resetDaily": {
          const today = dayKey();
          return { ...s, daily: freshDaily(), aim: s.aim ? { ...s.aim, day: today, rewarded: 0 } : s.aim, // Today's check-in is undone, so checking in again keeps the streak.
            streak: s.streak.last === today ? { last: dayKey(new Date(Date.now() - 86_400_000)), count: Math.max(0, s.streak.count - 1) } : s.streak };
        }
        case "title": return { ...s, titles: [...new Set([...(s.titles ?? []), op.title])], title: op.title };
        case "spins": return addSpins(s, op.wheel, op.count);
      }
    }),
    snapshot: () => ref.current
  }), [state, hydrated, toasts, openCase, openMany, upgrade, contract, battle, commit, finishAim, replaceSave, onlinePay]);

  return <DemoContext.Provider value={api}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}

export type { Tier };
