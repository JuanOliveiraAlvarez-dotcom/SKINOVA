// Accept-to-start missions: a daily board and a weekly board, the same for every player on the same day.
// Each offer shows its exact reward (demo balance or a fictional collection item) before it is accepted,
// and only progress made after accepting counts. Nothing here can be bought or withdrawn.
import { cases, skins } from "@/lib/data/catalog";
import { itemValue } from "@/lib/economy";
import { tierOf } from "@/lib/odds";
import { dayKey, weekKey } from "@/lib/progression";

export type QuestKind = "online-play" | "online-win" | "battle-play" | "battle-win" | "rounds-win" | "open-case" | "open-any" | "play-2v2" | "play-crazy" | "modes" | "share";
export type QuestReward = { coins: number; skinId?: undefined } | { skinId: string; coins?: undefined };
export type Quest = {
  id: string; scope: "daily" | "weekly"; kind: QuestKind; goal: number; caseId?: string; reward: QuestReward;
  /** English text with {0} placeholders (translated by the interface) and its values. */
  title: string; args: (string | number)[]; note: string;
};
/** Ways of playing that count for the "try different modes" mission. */
export type PlayMode = "case" | "multi" | "bonus" | "upgrade" | "contract" | "battle" | "online" | "wheel" | "aim";
export type QuestEvent =
  | { t: "open"; caseId: string; count: number }
  | { t: "battle"; online: boolean; format: "1v1" | "2v2" | "bots"; mode: "classic" | "crazy"; won: boolean; roundsWon: number }
  | { t: "mode"; mode: PlayMode }
  | { t: "share" };
export type QuestEntry = { progress: number; modes?: PlayMode[]; claimed?: boolean };
export type QuestLog = Record<string, QuestEntry>;

/** Daily offers a player can accept at once (weekly ones have no limit). */
export const DAILY_ACCEPT_LIMIT = 3;

function rng(key: string) {
  let s = 2166136261;
  for (let i = 0; i < key.length; i++) s = Math.imul(s ^ key.charCodeAt(i), 16777619) >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];

type Template = Omit<Quest, "id" | "scope" | "reward" | "caseId"> & { coins: number; needsCase?: boolean };
const T = (kind: QuestKind, goal: number, coins: number, title: string, note: string, args: (string | number)[] = [goal]): Template => ({ kind, goal, coins, title, note, args });

const battleDaily = [
  T("online-play", 1, 800, "Play {0} online battle", "Public or private, 1v1 or 2v2"),
  T("battle-play", 2, 500, "Play {0} case battles", "Online or against labelled bots")
];
const challengeDaily = [
  T("rounds-win", 3, 700, "Win {0} battle rounds", "A round is yours with its best drop (lowest in Crazy)"),
  T("battle-win", 1, 1000, "Win {0} case battle", "Online or against labelled bots"),
  T("play-2v2", 1, 900, "Play {0} 2v2 online battle", "Team up: your team's total decides"),
  T("play-crazy", 1, 600, "Play {0} Crazy battle", "The lowest total wins")
];
const varietyDaily = [
  T("modes", 3, 600, "Try {0} different game modes", "Cases, multi-open, upgrader, contracts, battles, wheel, Target rush…"),
  T("share", 1, 300, "Share {0} battle", "Copy or share an invite, a spectator link or a result"),
  T("open-any", 5, 500, "Open {0} cases", "Any case; battles count too")
];
const weeklyPool = [
  T("online-play", 5, 4000, "Play {0} online battles", "Public or private, 1v1 or 2v2"),
  T("rounds-win", 15, 3500, "Win {0} battle rounds", "A round is yours with its best drop (lowest in Crazy)"),
  T("battle-win", 3, 3500, "Win {0} case battles", "Online or against labelled bots"),
  T("play-2v2", 3, 3000, "Play {0} 2v2 online battles", "Team up: your team's total decides"),
  T("online-win", 2, 4500, "Win {0} online battles", "Against real players or bots in an online room")
];

/** A fictional collection item worth about `cents` (never knives or gloves). */
function rewardItem(r: () => number, cents: number) {
  const fit = skins.filter((s) => !s.goldTier && s.caseEligible !== false && tierOf(s) && itemValue(s.id) >= cents * 0.8 && itemValue(s.id) <= cents * 1.6);
  return fit.length ? pick(r, fit).id : null;
}

const cheapCases = cases.filter((c) => c.coinCost <= 1500 && !c.community).sort((a, b) => a.id.localeCompare(b.id));

function build(scope: Quest["scope"], key: string, templates: Template[], itemAt: number, r: () => number): Quest[] {
  return templates.map((t, i) => {
    const id = `${scope === "daily" ? "d" : "w"}-${key}-${i}`;
    const item = i === itemAt ? rewardItem(r, Math.round(t.coins * 1.3)) : null;
    return { id, scope, kind: t.kind, goal: t.goal, title: t.title, args: t.args, note: t.note, caseId: undefined, reward: item ? { skinId: item } : { coins: t.coins } };
  });
}

/** Today's four offers: a battle one, a case-specific one, a challenge and a variety one. One of them pays an item. */
export function dailyQuests(now = new Date()): Quest[] {
  const key = dayKey(now);
  const r = rng(`daily-${key}`);
  const c = pick(r, cheapCases);
  const caseT: Template = { ...T("open-case", 2, 400, "Open {0}× {1}", "Opening it in a battle counts too", [2, c.name]), needsCase: true };
  const list = build("daily", key, [pick(r, battleDaily), caseT, pick(r, challengeDaily), pick(r, varietyDaily)], Math.floor(r() * 4), r);
  list[1].caseId = c.id;
  return list;
}

/** This week's three offers (renew Monday 00:00 local time). One of them pays an item. */
export function weeklyQuests(now = new Date()): Quest[] {
  const key = weekKey(now);
  const r = rng(`weekly-${key}`);
  const pool = [...weeklyPool];
  const chosen: Template[] = [];
  while (chosen.length < 3) chosen.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return build("weekly", key, chosen, Math.floor(r() * 3), r);
}

export function currentQuests(now = new Date()) {
  return [...dailyQuests(now), ...weeklyQuests(now)];
}

export function rewardValue(q: Quest) {
  return q.reward.skinId ? itemValue(q.reward.skinId) : q.reward.coins ?? 0;
}

/** New progress for one accepted quest after an event (null = the event does not count for it). */
export function questStep(q: Quest, e: QuestEntry, ev: QuestEvent): QuestEntry | null {
  if (e.claimed || e.progress >= q.goal) return null;
  const add = (n: number) => (n > 0 ? { ...e, progress: Math.min(q.goal, e.progress + n) } : null);
  switch (q.kind) {
    case "open-case": return ev.t === "open" && ev.caseId === q.caseId ? add(ev.count) : null;
    case "open-any": return ev.t === "open" ? add(ev.count) : null;
    case "online-play": return ev.t === "battle" && ev.online ? add(1) : null;
    case "online-win": return ev.t === "battle" && ev.online && ev.won ? add(1) : null;
    case "battle-play": return ev.t === "battle" ? add(1) : null;
    case "battle-win": return ev.t === "battle" && ev.won ? add(1) : null;
    case "rounds-win": return ev.t === "battle" ? add(ev.roundsWon) : null;
    case "play-2v2": return ev.t === "battle" && ev.format === "2v2" ? add(1) : null;
    case "play-crazy": return ev.t === "battle" && ev.mode === "crazy" ? add(1) : null;
    case "share": return ev.t === "share" ? add(1) : null;
    case "modes": {
      if (ev.t !== "mode" || e.modes?.includes(ev.mode)) return null;
      const modes = [...(e.modes ?? []), ev.mode];
      return { ...e, modes, progress: Math.min(q.goal, modes.length) };
    }
  }
}

/** The mission title in English with its values filled in (used in the balance history). */
export const questText = (q: Quest) => q.title.replace(/\{(\d)\}/g, (_, i) => String(q.args[Number(i)]));
