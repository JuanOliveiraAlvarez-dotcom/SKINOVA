// Minimal Supabase client (Auth + REST over fetch, no extra dependency).
// Accounts are optional: guests keep playing with a local profile.
// Only the public "anon" key is used here; row-level security in supabase/schema.sql keeps each save private.

// SKINOVA project (EU). The anon key is public by design: it ships in the page and only allows what the
// row-level security rules in supabase/schema.sql permit. Environment variables override both (e.g. for tests).
const PROJECT_URL = "https://cuawgcewnaivabtziabx.supabase.co";
const PROJECT_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN1YXdnY2V3bmFpdmFidHppYWJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MzU0MjQsImV4cCI6MjExMjMxMTQyNH0.KMaZ45OHqFWLAyNfXuxf0hjncYTJgefDsFRy0RA9ahg";

export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || PROJECT_URL).replace(/\/+$/, "");
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || PROJECT_ANON_KEY;

export const accountsEnabled = !!(SUPABASE_URL && ANON_KEY);

export type AuthUser = { id: string; email: string; name?: string; createdAt?: string };
type RawUser = { id: string; email?: string; created_at?: string; user_metadata?: { display_name?: string } };
const toUser = (u: RawUser): AuthUser => ({ id: u.id, email: u.email ?? "", name: u.user_metadata?.display_name, createdAt: u.created_at });
export type Session = { accessToken: string; refreshToken: string; expiresAt: number; user: AuthUser };

export class AuthError extends Error {}

type RawSession = { access_token: string; refresh_token: string; expires_in?: number; expires_at?: number; user: RawUser };

const toSession = (r: RawSession): Session => ({
  accessToken: r.access_token,
  refreshToken: r.refresh_token,
  expiresAt: r.expires_at ? r.expires_at * 1000 : Date.now() + (r.expires_in ?? 3600) * 1000,
  user: toUser(r.user)
});

/** Supabase's English error texts → short keys the interface translates. */
function friendly(status: number, body: { error_code?: string; code?: string; msg?: string; message?: string; error_description?: string }): string {
  const code = body.error_code ?? body.code ?? "";
  const text = body.msg ?? body.message ?? body.error_description ?? "";
  if (code === "invalid_credentials" || /invalid login credentials/i.test(text)) return "Wrong email or password.";
  if (code === "email_not_confirmed" || /not confirmed/i.test(text)) return "Confirm your email first: open the link we sent you.";
  if (code === "user_already_exists" || /already registered/i.test(text)) return "There is already an account with that email. Sign in instead.";
  if (code === "weak_password" || /password should be/i.test(text)) return "The password is too weak: use at least 8 characters.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || status === 429) return "Too many attempts. Wait a minute and try again.";
  if (code === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(text)) return "That email address is not valid.";
  if (code === "same_password") return "The new password must be different from the old one.";
  if (status === 401 || status === 403) return "Your session has expired. Sign in again.";
  return "Something went wrong. Try again in a moment.";
}

async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  if (!accountsEnabled) throw new AuthError("Accounts are not available yet.");
  const { token, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, {
      ...rest,
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${token ?? ANON_KEY}`, "Content-Type": "application/json", ...headers }
    });
  } catch {
    throw new AuthError("No connection. Check your internet and try again.");
  }
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw new AuthError(friendly(res.status, body ?? {}));
  return body as T;
}

const back = (page: string) => (typeof window === "undefined" ? "" : `?redirect_to=${encodeURIComponent(`${window.location.origin}${page}`)}`);

export const auth = {
  /** Creates the account. Returns a session at once if the project does not require email confirmation. */
  async signUp(email: string, password: string, displayName: string): Promise<Session | null> {
    const r = await call<RawSession | { id: string; access_token?: undefined }>(`/auth/v1/signup${back("/account")}`, {
      method: "POST",
      body: JSON.stringify({ email, password, data: { display_name: displayName } })
    });
    return r && "access_token" in r && r.access_token ? toSession(r as RawSession) : null;
  },
  async signIn(email: string, password: string) {
    return toSession(await call<RawSession>("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }));
  },
  async refresh(refreshToken: string) {
    return toSession(await call<RawSession>("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: refreshToken }) }));
  },
  async user(token: string) {
    return toUser(await call<RawUser>("/auth/v1/user", { token }));
  },
  /** Sends the password-reset email (its link comes back to /account). */
  async recover(email: string) {
    await call(`/auth/v1/recover${back("/account")}`, { method: "POST", body: JSON.stringify({ email }) });
  },
  async updatePassword(token: string, password: string) {
    await call("/auth/v1/user", { method: "PUT", token, body: JSON.stringify({ password }) });
  },
  async signOut(token: string) {
    try { await call("/auth/v1/logout", { method: "POST", token }); } catch { /* the local session is cleared anyway */ }
  }
};

// ---------- data (tables in supabase/schema.sql) ----------
export type CloudProfile = { display_name: string; save: unknown; updated_at: string };
export type AdminRow = LeaderRow & { updated_at: string; hidden: boolean };
export type LeaderRow = { user_id: string; display_name: string; level: number; collection_value: number; cases_opened: number; aim_best: number };

export const db = {
  async loadProfile(s: Session): Promise<CloudProfile | null> {
    const rows = await call<CloudProfile[]>(`/rest/v1/profiles?id=eq.${s.user.id}&select=display_name,save,updated_at`, { token: s.accessToken });
    return rows[0] ?? null;
  },
  async saveProfile(s: Session, displayName: string, save: unknown, updatedAt: string) {
    await call("/rest/v1/profiles?on_conflict=id", {
      method: "POST", token: s.accessToken,
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: s.user.id, display_name: displayName, save, updated_at: updatedAt })
    });
  },
  async saveLeaderboard(s: Session, row: Omit<LeaderRow, "user_id">) {
    await call("/rest/v1/leaderboard?on_conflict=user_id", {
      method: "POST", token: s.accessToken,
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: s.user.id, ...row, updated_at: new Date().toISOString() })
    });
  },
  /** Public ranking of real accounts (display names only, never emails). */
  async leaderboard(order: "collection_value" | "level" | "cases_opened" | "aim_best", limit = 50) {
    return call<LeaderRow[]>(`/rest/v1/leaderboard?select=user_id,display_name,level,collection_value,cases_opened,aim_best&order=${order}.desc&limit=${limit}`);
  },
  /** True only for accounts listed in public.admins with a confirmed email (checked by the database). */
  async isAdmin(s: Session) {
    return (await call<boolean>("/rest/v1/rpc/is_admin", { method: "POST", token: s.accessToken, body: "{}" })) === true;
  },
  async adminPlayers(s: Session) {
    return call<AdminRow[]>("/rest/v1/rpc/admin_players", { method: "POST", token: s.accessToken, body: "{}" });
  },
  async adminSetHidden(s: Session, target: string, hide: boolean) {
    await call("/rest/v1/rpc/admin_set_hidden", { method: "POST", token: s.accessToken, body: JSON.stringify({ target, hide }) });
  },
  /** Deletes the account and all its data (the SQL function only ever deletes the caller). */
  async deleteAccount(s: Session) {
    await call("/rest/v1/rpc/delete_my_account", { method: "POST", token: s.accessToken, body: "{}" });
  }
};

// ---------- online battles (functions in supabase/battles.sql) ----------
/** Database error texts (raised by the battle functions) → short keys the interface translates. */
const rpcErrors: [RegExp, string][] = [
  [/sign in first/, "Sign in to play online battles."],
  [/battle not found/, "That battle does not exist."],
  [/invite link needed/, "This battle is private: you need its invite link."],
  [/battle full/, "This battle is already full."],
  [/already started/, "This battle has already started."],
  [/battle cancelled/, "This battle was cancelled."],
  [/too many open battles/, "You already have 3 open battles. Finish or leave one first."],
  [/too many battles/, "Too many battles created in a short time. Wait a bit."],
  [/unknown case/, "One of these cases is not available online yet."],
  [/only the host/, "Only the host can do that."],
  [/pick 1 to 10/, "Pick 1 to 10 cases."]
];

export class RpcError extends Error {
  constructor(message: string, readonly missing = false) { super(message); }
}

/** Calls a database function. Errors come back as translatable texts; `missing` means the SQL is not installed yet. */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}, token?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${token ?? ANON_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(args)
    });
  } catch {
    throw new RpcError("No connection. Check your internet and try again.");
  }
  const text = await res.text();
  let body: { message?: string; code?: string } | null = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    const msg = body?.message ?? "";
    if (body?.code === "PGRST202" || res.status === 404) throw new RpcError("Online battles are not switched on yet.", true);
    if (res.status === 401 || /JWT/i.test(msg)) throw new RpcError("Your session has expired. Sign in again.");
    const hit = rpcErrors.find(([re]) => re.test(msg));
    throw new RpcError(hit ? hit[1] : "Something went wrong. Try again in a moment.");
  }
  return body as T;
}
