// Online case battles between players. Every round is rolled by the database (supabase/battles.sql) when the
// battle fills up; the browser only shows it. Entry and prizes are fictional demo dollars kept in each player's profile.
import { rpc } from "@/lib/supabase";

export type BattleFormat = "1v1" | "2v2";
export type OnlineMode = "classic" | "crazy";
export type BattleStatus = "waiting" | "ready" | "live" | "finished" | "cancelled";
/** One drop: [skin id, value in cents]. */
export type Roll = [string, number];
export type Seat = {
  seat: number; team: number; name: string; bot: boolean; me: boolean; host: boolean; online: boolean;
  total: number | null; rounds_won: number | null; prize: number | null;
};
export type BattleView = {
  code: string; format: BattleFormat; mode: OnlineMode; visibility: "public" | "private";
  cases: string[]; cost: number; round_ms: number;
  created_at: string; starts_at: string | null; ended_at: string | null;
  status: BattleStatus; cancel_reason: string | null; server_now: string;
  you: number | null; is_host: boolean; keys: { join?: string; view?: string } | null;
  /** Rounds whose start time has passed, each with one drop per seat. */
  rounds: Roll[][];
  winner_team: number | null; pot: number | null; seats: Seat[];
};
export type LobbyBattle = {
  code: string; format: BattleFormat; mode: OnlineMode; cases: string[]; cost: number; status: BattleStatus;
  created_at: string; starts_at: string | null; ended_at: string | null; winner_team: number | null; pot: number | null; size: number;
  seats: { seat: number; team: number; name: string; bot: boolean; me: boolean | null }[];
};
export type HistoryBattle = {
  code: string; format: BattleFormat; mode: OnlineMode; visibility: "public" | "private"; cases: string[]; cost: number; status: BattleStatus;
  created_at: string; ended_at: string | null; cancel_reason: string | null; you: number; team: number;
  won: boolean | null; total: number | null; prize: number | null; rounds_won: number | null; pot: number | null; view_key: string;
  players: { name: string; bot: boolean; team: number }[];
};
export type BattleStats = { played: number; wins: number; rounds_won: number; net: number; week_played: number; week_wins: number; best_drop: number | null };
export type RankingRow = { name: string; me: boolean | null; played: number; wins: number; rounds_won: number; net: number };
export type Ranking = { week_start: string; week_end: string; rows: RankingRow[] };

export const BATTLE_MAX_ONLINE_ROUNDS = 10;
/** How long the reels spin inside each round (the rest of round_ms shows the drops). */
export const spinMs = (roundMs: number) => Math.min(4300, roundMs - 1600);
/** Open battles are cancelled by the server after this long without filling up. */
export const OPEN_BATTLE_TTL_MS = 15 * 60_000;

export const seatsOf = (f: BattleFormat) => (f === "2v2" ? 4 : 2);
export const teamOf = (f: BattleFormat, seat: number) => (f === "2v2" ? Math.floor(seat / 2) : seat);
/** The seat on the other team whose items a winning seat takes (1v1: the opponent; 2v2: the seat across). */
export const pairOf = (f: BattleFormat, seat: number) => (f === "2v2" ? (seat + 2) % 4 : 1 - seat);

/** Seats that win each round: best drop, or lowest in Crazy (ties all win). */
export function roundWinners(round: Roll[], mode: OnlineMode): number[] {
  const values = round.map((r) => r[1]);
  const best = mode === "crazy" ? Math.min(...values) : Math.max(...values);
  return values.flatMap((v, i) => (v === best ? [i] : []));
}

/** Items a seat takes home: if its team won, its own drops and the drops of the paired seat. */
export function prizeItems(v: BattleView, seat: number): { skinId: string; caseId: string; value: number }[] {
  if (v.status !== "finished" || v.winner_team === null || teamOf(v.format, seat) !== v.winner_team) return [];
  const pair = pairOf(v.format, seat);
  return v.rounds.flatMap((r, i) => [r[seat], r[pair]].map(([skinId, value]) => ({ skinId, caseId: v.cases[i], value })));
}

export function battleLink(origin: string, code: string, key?: string, kind: "join" | "view" = "view") {
  return `${origin}/b/${code}${key ? `?${kind === "join" ? "k" : "v"}=${key}` : ""}`;
}

export const onlineApi = {
  create: (token: string, format: BattleFormat, mode: OnlineMode, visibility: "public" | "private", caseIds: string[]) =>
    rpc<BattleView>("battle_create", { p_format: format, p_mode: mode, p_visibility: visibility, p_cases: caseIds }, token),
  join: (token: string, code: string, key?: string | null, team?: number | null) =>
    rpc<BattleView>("battle_join", { p_code: code, p_key: key ?? null, p_team: team ?? null }, token),
  leave: (token: string, code: string) => rpc<{ left: boolean }>("battle_leave", { p_code: code }, token),
  fillBots: (token: string, code: string) => rpc<BattleView>("battle_fill_bots", { p_code: code }, token),
  view: (code: string, key?: string | null, token?: string) => rpc<BattleView>("battle_view", { p_code: code, p_key: key ?? null }, token),
  lobby: (token?: string) => rpc<LobbyBattle[]>("battle_lobby", {}, token),
  history: (token: string) => rpc<HistoryBattle[]>("battle_history", { p_limit: 30 }, token),
  stats: (token: string) => rpc<BattleStats>("battle_stats", {}, token),
  ranking: (token?: string) => rpc<Ranking>("battle_ranking", {}, token)
};
