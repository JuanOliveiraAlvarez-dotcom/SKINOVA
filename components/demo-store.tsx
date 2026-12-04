"use client";

// Local demo profile. Everything lives in this browser's localStorage: no account, no server, no real value.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cases, skins } from "@/lib/data/catalog";
import { cachedPools, rollDrop, tierOf, tierRank, type Tier } from "@/lib/odds";
import {
  EVENT_XP_MULTIPLIER, REFILL_AMOUNT, REFILL_THRESHOLD, STARTING_COINS, checkInReward, collectionSets, dayKey, eventRotation,
  isYesterday, levelCoinReward, levelFromXp, levelItemRewards, missions, recycleCredit, xpForDrop, type MissionId
} from "@/lib/progression";
import type { CaseItem, Skin } from "@/types/catalog";

const STORAGE_KEY = "skinova-demo-profile-v1";

export type InventoryItem = { uid: string; skinId: string; caseId: string | null; source: "case" | "level"; at: number };
export type CoinEntry = { at: number; amount: number; reason: string; balance: number };
export type DropRecord = { uid: string; skinId: string; caseId: string; at: number; outcome: "kept" | "recycled" };
type Pending = { uid: string; skinId: string; caseId: string; at: number };
type Daily = { day: string; progress: Partial<Record<MissionId, number>>; claimed: MissionId[]; checkedIn: boolean; refillUsed: boolean };

export type DemoState = {
  version: 1;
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
  stats: { opened: number; spent: number; recycled: number; earned: number };
};

export type Toast = { id: number; text: string; tone: "info" | "gold" | "reward" };

const freshDaily = (): Daily => ({ day: dayKey(), progress: {}, claimed: [], checkedIn: false, refillUsed: false });

const initialState = (): DemoState => ({
  version: 1,
  name: "Demo player",
  coins: STARTING_COINS,
  xp: 0,
  inventory: [],
  history: [{ at: Date.now(), amount: STARTING_COINS, reason: "Starting demo balance", balance: STARTING_COINS }],
  drops: [],
  pending: null,
  daily: freshDaily(),
  streak: { last: null, count: 0 },
  claimedSets: [],
  stats: { opened: 0, spent: 0, recycled: 0, earned: 0 }
});

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const skinById = new Map(skins.map((s) => [s.id, s]));
export const caseById = new Map(cases.map((c) => [c.id, c]));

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

function addXp(s: DemoState, amount: number, notes: string[]): DemoState {
  const before = levelFromXp(s.xp).level;
  let next: DemoState = { ...s, xp: s.xp + amount };
  const after = levelFromXp(next.xp).level;
  for (let lvl = before + 1; lvl <= after; lvl++) {
    next = addCoins(next, levelCoinReward(lvl), `Level ${lvl} reward`);
    notes.push(`Level ${lvl}! +${levelCoinReward(lvl)} demo Nova Coins`);
    const itemId = levelItemRewards[lvl];
    if (itemId && skinById.has(itemId)) {
      next = { ...next, inventory: [{ uid: uid(), skinId: itemId, caseId: null, source: "level", at: Date.now() }, ...next.inventory] };
      const skin = skinById.get(itemId)!;
      notes.push(`Level ${lvl} item: ${skin.weapon} | ${skin.name} added to your collection`);
    }
  }
  return next;
}

function finalize(s: DemoState, outcome: "kept" | "recycled", notes: string[]): DemoState {
  if (!s.pending) return s;
  const p = s.pending;
  const skin = skinById.get(p.skinId)!;
  const tier = tierOf(skin) ?? "Mil-Spec";
  const caseItem = caseById.get(p.caseId);
  let next: DemoState = { ...rollDay(s), pending: null, drops: [{ ...p, outcome }, ...s.drops].slice(0, 500) };
  if (tierRank[tier] >= tierRank.Restricted) next = bump(next, "restricted-plus");
  const live = caseItem?.eventId && eventRotation().live.includes(caseItem.eventId);
  next = addXp(next, xpForDrop[tier] * (live ? EVENT_XP_MULTIPLIER : 1), notes);
  if (outcome === "kept") {
    next = bump({ ...next, inventory: [{ uid: p.uid, skinId: p.skinId, caseId: p.caseId, source: "case", at: p.at }, ...next.inventory] }, "keep-5");
  } else {
    next = addCoins(bump(next, "recycle-1"), recycleCredit[tier], `Recycled ${skin.weapon} | ${skin.name}`);
    next = { ...next, stats: { ...next.stats, recycled: next.stats.recycled + 1 } };
  }
  return next;
}

function load(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as DemoState;
    if (parsed.version !== 1) return initialState();
    // Items that no longer exist in the catalogue are dropped.
    parsed.inventory = parsed.inventory.filter((i) => skinById.has(i.skinId));
    // A drop left unresolved (tab closed mid-spin) is kept, so nothing is lost.
    return rollDay(parsed.pending ? finalize(parsed, "kept", []) : parsed);
  } catch {
    return initialState();
  }
}

// ---------- context ----------
type OpenResult = { skin: Skin; uid: string } | { error: string };

type DemoApi = {
  state: DemoState;
  hydrated: boolean;
  level: ReturnType<typeof levelFromXp>;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  openCase: (item: CaseItem) => OpenResult;
  resolveDrop: (outcome: "kept" | "recycled") => void;
  recycleOwned: (itemUid: string) => void;
  claimMission: (id: MissionId) => void;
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

  const commit = useCallback((fn: (s: DemoState, notes: string[]) => DemoState) => {
    const notes: string[] = [];
    const next = fn(rollDay(ref.current), notes);
    ref.current = next;
    setState(next);
    notes.forEach((n) => toast(n, "reward"));
  }, [toast]);

  const openCase = useCallback((item: CaseItem): OpenResult => {
    const s = rollDay(ref.current);
    if (s.pending) return { error: "Resolve your current drop first." };
    if (s.coins < item.coinCost) return { error: "Not enough demo Nova Coins." };
    const skin = rollDrop(cachedPools(item));
    const id = uid();
    commit((cur) => {
      let next = addCoins(cur, -item.coinCost, `Opened ${item.name}`, false);
      next = bump(next, "open-3");
      if (item.eventId) next = bump(next, "open-event");
      return { ...next, pending: { uid: id, skinId: skin.id, caseId: item.id, at: Date.now() }, stats: { ...next.stats, opened: next.stats.opened + 1, spent: next.stats.spent + item.coinCost } };
    });
    return { skin, uid: id };
  }, [commit]);

  const api = useMemo<DemoApi>(() => ({
    state,
    hydrated,
    level: levelFromXp(state.xp),
    toasts,
    dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    openCase,
    resolveDrop: (outcome) => commit((s, notes) => finalize(s, outcome, notes)),
    recycleOwned: (itemUid) => commit((s) => {
      const item = s.inventory.find((i) => i.uid === itemUid);
      if (!item) return s;
      const skin = skinById.get(item.skinId)!;
      const tier: Tier = tierOf(skin) ?? "Mil-Spec";
      const next = addCoins({ ...s, inventory: s.inventory.filter((i) => i.uid !== itemUid) }, recycleCredit[tier], `Recycled ${skin.weapon} | ${skin.name}`);
      return bump({ ...next, stats: { ...next.stats, recycled: next.stats.recycled + 1 } }, "recycle-1");
    }),
    claimMission: (id) => commit((s) => {
      const m = missions.find((x) => x.id === id)!;
      if (s.daily.claimed.includes(id) || (s.daily.progress[id] ?? 0) < m.goal) return s;
      return { ...addCoins(s, m.reward, `Daily mission: ${m.title}`), daily: { ...s.daily, claimed: [...s.daily.claimed, id] } };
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
    rename: (name) => commit((s) => ({ ...s, name: name.trim().slice(0, 24) || "Demo player" })),
    reset: () => commit(() => initialState())
  }), [state, hydrated, toasts, openCase, commit]);

  return <DemoContext.Provider value={api}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}
