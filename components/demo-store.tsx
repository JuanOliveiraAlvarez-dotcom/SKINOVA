"use client";

// Local demo profile. Everything lives in this browser's localStorage: no account, no server, no real value.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { achievements, type AchievementProgress } from "@/lib/achievements";
import { cases, skins } from "@/lib/data/catalog";
import { bonusCaseJackpotChance, bonusCaseSkin, bonusCases } from "@/lib/data/bonus-cases";
import { formatMoney, itemValue } from "@/lib/economy";
import { rollCase, tierOf, tierRank, type CaseRoll, type Tier } from "@/lib/odds";
import {
  EVENT_XP_MULTIPLIER, REFILL_AMOUNT, REFILL_THRESHOLD, STARTING_COINS, OLD_STARTING_COINS, checkInReward, collectionSets, dayKey, eventRotation,
  isYesterday, levelCoinReward, levelFromXp, levelItemRewards, missions, xpForDrop, type MissionId
} from "@/lib/progression";
import {
  BATTLE_MAX_ROUNDS, CONTRACT_SIZE, MAX_UPGRADE_INPUTS, contractTier, rollContract, simulateBattle, upgradeChance, type BattleMode, type BattleResult, BATTLE_BORROW_STEPS, battleStake, UPGRADE_DEFUSE_BACK, UPGRADE_SPIN_MS, boostedChance, upgradeOutcome, type UpgradeOutcome } from "@/lib/trade";
import type { CaseItem, Skin } from "@/types/catalog";

const STORAGE_KEY = "skinova-demo-profile-v1";

export type ItemSource = "case" | "level" | "upgrade" | "contract" | "battle";
export type InventoryItem = { uid: string; skinId: string; caseId: string | null; source: ItemSource; at: number };
export type CoinEntry = { at: number; amount: number; reason: string; balance: number };
export type DropRecord = { uid: string; skinId: string; caseId: string; at: number; outcome: "kept" | "sold" };
/** An opening waiting for its roulette to stop: an item to keep or sell, or a demo-balance outcome to credit. */
type Pending = { uid: string; skinId: string; caseId: string; at: number; cash?: { amount: number; label: string } };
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
  /** Set once the profile has the $2,500 starting balance (or got the top-up). */
  start2500?: boolean;
};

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

export function inventoryValue(inventory: { skinId: string }[]) {
  return inventory.reduce((sum, i) => sum + itemValue(i.skinId), 0);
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

function bump(s: DemoState, id: MissionId, by = 1): DemoState {
  return { ...s, daily: { ...s.daily, progress: { ...s.daily.progress, [id]: (s.daily.progress[id] ?? 0) + by } } };
}

function stat(s: DemoState, patch: Partial<Stats>): DemoState {
  return { ...s, stats: { ...s.stats, ...patch } };
}

/** Records the best tier ever obtained (for achievements). */
function obtained(s: DemoState, skin: Skin): DemoState {
  const rank = tierRank[tierOf(skin) ?? "Mil-Spec"];
  return rank > s.stats.bestRank ? stat(s, { bestRank: rank }) : s;
}

function addItems(s: DemoState, items: { skinId: string; caseId: string | null; source: ItemSource }[]): DemoState {
  const now = Date.now();
  let next: DemoState = { ...s, inventory: [...items.map((i) => ({ ...i, uid: uid(), at: now })), ...s.inventory] };
  for (const i of items) next = obtained(next, skinById.get(i.skinId)!);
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
  const live = caseItem?.eventId && eventRotation().live.includes(caseItem.eventId);
  next = addXp(next, xpForDrop[tier] * (live ? EVENT_XP_MULTIPLIER : 1), notes);
  if (outcome === "kept") {
    next = bump({ ...next, inventory: [{ uid: p.uid, skinId: p.skinId, caseId: p.caseId, source: "case", at: p.at }, ...next.inventory] }, "keep-5");
  } else {
    next = addCoins(bump(next, "sell-1"), itemValue(skin.id), `Sold ${label(skin)}`);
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
    if (!raw) return initialState();
    const parsed = JSON.parse(raw);
    if (parsed.version !== 1 && parsed.version !== 2) return initialState();
    let state = migrate(parsed);
    // The starting balance went from $100 to $2,500: older profiles get the difference once.
    if (!parsed.start2500) state = { ...addCoins(state, STARTING_COINS - OLD_STARTING_COINS, "Starting balance raised to $2,500", false), start2500: true };
    // Items that no longer exist in the catalogue are dropped.
    state.inventory = state.inventory.filter((i) => skinById.has(i.skinId));
    // A drop left unresolved (tab closed mid-spin) is kept, so nothing is lost.
    return rollDay(state.pending ? finalize(state, "kept", []) : state);
  } catch {
    return initialState();
  }
}

// ---------- context ----------
type OpenResult = { roll: CaseRoll; uid: string } | { error: string };
export type BonusCaseResult = { kind: "profit"; profit: number } | { kind: "skin" | "jackpot"; skin: Skin } | { kind: "miss" } | { error: string };
export type UpgradeResult = { won: boolean; chance: number; roll: number; target: Skin; outcome: UpgradeOutcome; boosted: boolean; defuseAmount: number } | { error: string };
export type ContractResult = { skin: Skin } | { error: string };
export type BattleOutcome = BattleResult | { error: string };

type DemoApi = {
  state: DemoState;
  hydrated: boolean;
  level: ReturnType<typeof levelFromXp>;
  value: number;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  openCase: (item: CaseItem) => OpenResult;
  openBonusCase: (caseId: string) => BonusCaseResult;
  resolveDrop: (outcome: "kept" | "sold") => void;
  sellOwned: (itemUids: string[]) => void;
  upgrade: (itemUids: string[], targetId: string) => UpgradeResult;
  contract: (itemUids: string[]) => ContractResult;
  battle: (caseIds: string[], bots: number, mode?: BattleMode, revealDelayMs?: number, borrow?: number) => BattleOutcome;
  claimMission: (id: MissionId) => void;
  claimAchievement: (id: string) => void;
  checkIn: () => void;
  claimRefill: () => void;
  claimSet: (id: string) => void;
  rename: (name: string) => void;
  reset: () => void;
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
    const result: BonusCaseResult = roll < 0.68
      ? { kind: "profit", profit: spec.profit }
      : roll < 0.72
        ? { kind: "skin", skin: betterSkin }
        : roll < 0.72 + jackpotChance
          ? { kind: "jackpot", skin: jackpotSkin }
          : { kind: "miss" };

    commit((cur) => {
      let next = addCoins(cur, -spec.cost, `Opened ${spec.name}`, false);
      next = bump(stat(next, { opened: next.stats.opened + 1, spent: next.stats.spent + spec.cost }), "open-3");
      if (result.kind === "profit") {
        next = addCoins(next, spec.cost + result.profit, `Demo case payout (+${formatMoney(result.profit)})`);
      } else if (result.kind === "skin" || result.kind === "jackpot") {
        next = addItems(next, [{ skinId: result.skin.id, caseId: null, source: "case" }]);
      }
      return next;
    });
    return result;
  }, [commit]);

  const openCase = useCallback((item: CaseItem): OpenResult => {
    const s = rollDay(ref.current);
    if (s.pending) return { error: "Resolve your current drop first." };
    if (s.coins < item.coinCost) return { error: "Not enough demo balance." };
    const roll = rollCase(item);
    const id = uid();
    const at = Date.now();
    const pending: Pending = roll.kind === "item"
      ? { uid: id, skinId: roll.skin.id, caseId: item.id, at }
      : { uid: id, skinId: "", caseId: item.id, at, cash: { amount: roll.cash.amount, label: roll.cash.label } };
    commit((cur) => {
      let next = addCoins(cur, -item.coinCost, `Opened ${item.name}`, false);
      next = bump(next, "open-3");
      if (item.eventId) next = bump(next, "open-event");
      return { ...stat(next, { opened: next.stats.opened + 1, spent: next.stats.spent + item.coinCost }), pending };
    });
    return { roll, uid: id };
  }, [commit]);

  const upgrade = useCallback((itemUids: string[], targetId: string): UpgradeResult => {
    const s = ref.current;
    const inputs = s.inventory.filter((i) => itemUids.includes(i.uid));
    const target = skinById.get(targetId);
    if (!target || inputs.length === 0 || inputs.length !== itemUids.length) return { error: "Choose items from your collection and a target." };
    if (inputs.length > MAX_UPGRADE_INPUTS) return { error: `Use at most ${MAX_UPGRADE_INPUTS} items.` };
    const inputValue = inventoryValue(inputs);
    const base = upgradeChance(inputValue, itemValue(targetId));
    if (base <= 0) return { error: "The target must be worth more than your items." };
    const boosted = !!s.upgradeBoost;
    const chance = boosted ? boostedChance(base) : base;
    const roll = Math.random() * 100;
    const outcome = upgradeOutcome(roll, chance);
    const won = outcome === "win";
    const defuseAmount = outcome === "defuse" ? Math.max(1, Math.round(inputValue * UPGRADE_DEFUSE_BACK)) : 0;
    // The items go now; the prize lands when the wheel stops, so the balance and collection never spoil the spin.
    commit((cur) => ({ ...cur, inventory: cur.inventory.filter((i) => !itemUids.includes(i.uid)), upgradeBoost: false }));
    window.setTimeout(() => commit((cur, notes) => {
      let next: DemoState = { ...cur, upgradeBoost: outcome === "boost" };
      next = bump(stat(next, { upgrades: next.stats.upgrades + 1, upgradesWon: next.stats.upgradesWon + (won ? 1 : 0) }), "trade-1");
      if (won) next = addItems(next, [{ skinId: targetId, caseId: null, source: "upgrade" }]);
      if (defuseAmount) next = addCoins(next, defuseAmount, "Defuse kit bonus (upgrader)");
      return addXp(next, 15, notes);
    }), UPGRADE_SPIN_MS);
    return { won, chance, roll, target, outcome, boosted, defuseAmount };
  }, [commit]);

  const contract = useCallback((itemUids: string[]): ContractResult => {
    const s = ref.current;
    const inputs = s.inventory.filter((i) => itemUids.includes(i.uid));
    const tier = contractTier(inputs);
    if (!tier || inputs.length !== itemUids.length || inputs.length !== CONTRACT_SIZE[tier]) return { error: "A contract needs the right number of items, all of the same rarity." };
    const out = rollContract(inputs);
    commit((cur, notes) => {
      let next: DemoState = { ...cur, inventory: cur.inventory.filter((i) => !itemUids.includes(i.uid)) };
      next = addItems(bump(stat(next, { contracts: next.stats.contracts + 1 }), "trade-1"), [{ skinId: out.skin.id, caseId: out.caseId, source: "contract" }]);
      return addXp(next, xpForDrop[tierOf(out.skin) ?? "Mil-Spec"], notes);
    });
    return { skin: out.skin };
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
    commit((cur, notes) => {
      let next = addCoins(cur, -cost, `Case battle (${list.length} case${list.length > 1 ? "s" : ""} vs ${bots} bot${bots > 1 ? "s" : ""}${borrow ? `, ${Math.round(borrow * 100)}% borrowed` : ""})`, false);
      next = bump(stat(next, { battles: next.stats.battles + 1, battlesWon: next.stats.battlesWon + (won ? 1 : 0), spent: next.stats.spent + cost, opened: next.stats.opened + list.length }), "battle-1");
      next = bump(next, "open-3", list.length);
      if (list.some((c) => c.eventId)) next = bump(next, "open-event");
      for (const round of result.drops) next = obtained(next, skinById.get(round[0])!);
      if (won && borrow === 0) next = addItems(next, result.drops.flatMap((round, r) => round.map((skinId) => ({ skinId, caseId: caseIds[r], source: "battle" as const }))));
      if (won && borrow > 0) next = addCoins(next, battleStake(result.totals.reduce((a, t) => a + t, 0), borrow), `Battle win (${Math.round((1 - borrow) * 100)}% of the pot)`);
      return addXp(next, result.drops.reduce((a, round) => a + xpForDrop[tierOf(skinById.get(round[0])!) ?? "Mil-Spec"], 0), notes);
    }, revealDelayMs > 0 ? revealDelayMs + result.drops.filter((round) => round.some((id) => skinById.get(id)?.goldTier)).length * 10800 : 0);
    return result;
  }, [commit]);

  const api = useMemo<DemoApi>(() => ({
    state,
    hydrated,
    level: levelFromXp(state.xp),
    value: inventoryValue(state.inventory),
    toasts,
    dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    openCase,
    openBonusCase,
    upgrade,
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
    claimMission: (id) => commit((s) => {
      const m = missions.find((x) => x.id === id)!;
      if (s.daily.claimed.includes(id) || (s.daily.progress[id] ?? 0) < m.goal) return s;
      return { ...addCoins(s, m.reward, `Daily mission: ${m.title}`), daily: { ...s.daily, claimed: [...s.daily.claimed, id] } };
    }),
    claimAchievement: (id) => commit((s) => {
      const a = achievements.find((x) => x.id === id);
      if (!a || s.achievements.includes(id) || a.metric(achievementProgress(s)) < a.goal) return s;
      return { ...addCoins(s, a.reward, `Achievement: ${a.title}`), achievements: [...s.achievements, id] };
    }),
    checkIn: () => commit((s) => {
      if (s.daily.checkedIn) return s;
      const count = s.streak.last && isYesterday(s.streak.last) ? s.streak.count + 1 : 1;
      const reward = checkInReward(count);
      return { ...addCoins(s, reward, `Daily check-in (day ${count})`), daily: { ...s.daily, checkedIn: true }, streak: { last: dayKey(), count } };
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
    reset: () => commit(() => initialState())
  }), [state, hydrated, toasts, openCase, upgrade, contract, battle, commit]);

  return <DemoContext.Provider value={api}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}

export type { Tier };
