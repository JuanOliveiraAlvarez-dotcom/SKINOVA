"use client";

// Email accounts (Supabase). Optional: guests keep playing with the profile saved in this browser.
// Signed in, the demo profile is saved to the account so it follows the player to any device.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { accountsEnabled, auth, AuthError, db, type AuthUser, type Session } from "@/lib/supabase";
import { inventoryValue, useDemo } from "@/components/demo-store";
import { levelFromXp } from "@/lib/progression";
import { Cloud, CloudOff } from "lucide-react";
import { useT } from "@/components/i18n";

const SESSION_KEY = "skinova-auth-v1";
/** Whose profile the local save currently is (a user id), absent for a guest. */
const OWNER_KEY = "skinova-profile-owner";
/** The guest profile, put aside while an account is signed in and restored on sign-out. */
const GUEST_KEY = "skinova-guest-backup";
/** When this browser last saved the account's profile to the cloud (ISO time). */
const SYNCED_KEY = "skinova-profile-synced-at";
const PROFILE_KEY = "skinova-demo-profile-v1";

export type SyncStatus = "off" | "loading" | "saving" | "saved" | "error";

type AccountApi = {
  enabled: boolean;
  ready: boolean;
  user: AuthUser | null;
  /** True after opening a password-reset link: the account page asks for a new password. */
  recovery: boolean;
  sync: SyncStatus;
  signIn: (email: string, password: string) => Promise<void>;
  /** Returns "signed-in", or "confirm" when the project sends a confirmation email first. */
  signUp: (email: string, password: string, name: string) => Promise<"signed-in" | "confirm">;
  signOut: () => Promise<void>;
  recover: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  /** A valid session (refreshed if needed), or null. */
  session: () => Promise<Session | null>;
};

const AccountContext = createContext<AccountApi | null>(null);

const readSession = (): Session | null => {
  try { const raw = window.localStorage.getItem(SESSION_KEY); return raw ? (JSON.parse(raw) as Session) : null; } catch { return null; }
};
const writeSession = (s: Session | null) => {
  try { if (s) window.localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else window.localStorage.removeItem(SESSION_KEY); } catch { /* private mode */ }
};

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<Session | null>(null);
  const [ready, setReady] = useState(!accountsEnabled);
  const [recovery, setRecovery] = useState(false);
  const [sync, setSync] = useState<SyncStatus>("off");
  const ref = useRef<Session | null>(null);

  const use = useCallback((s: Session | null) => { ref.current = s; writeSession(s); setCurrent(s); }, []);

  const session = useCallback(async () => {
    const s = ref.current;
    if (!s) return null;
    if (s.expiresAt - Date.now() > 60_000) return s;
    try { const fresh = await auth.refresh(s.refreshToken); use(fresh); return fresh; } catch (e) {
      if (e instanceof AuthError && /expired|Sign in/.test(e.message)) use(null);
      return null;
    }
  }, [use]);

  useEffect(() => {
    if (!accountsEnabled) return;
    (async () => {
      // Coming back from an email link (account confirmation or password reset): the tokens are in the URL hash.
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const token = hash.get("access_token");
      if (token) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        try {
          const user = await auth.user(token);
          use({ accessToken: token, refreshToken: hash.get("refresh_token") ?? "", expiresAt: Date.now() + Number(hash.get("expires_in") ?? 3600) * 1000, user });
          if (hash.get("type") === "recovery") setRecovery(true);
        } catch { /* expired link: the page offers to sign in */ }
      } else {
        ref.current = readSession();
        if (ref.current) setCurrent(ref.current);
        await session();
      }
      setReady(true);
    })();
  }, [use, session]);

  // Keep the session fresh while the tab is open.
  useEffect(() => {
    if (!current) return;
    const t = window.setTimeout(() => { void session(); }, Math.max(5_000, current.expiresAt - Date.now() - 60_000));
    return () => window.clearTimeout(t);
  }, [current, session]);

  const api: AccountApi = {
    enabled: accountsEnabled,
    ready,
    user: current?.user ?? null,
    recovery,
    sync,
    session,
    signIn: async (email, password) => { use(await auth.signIn(email.trim(), password)); },
    signUp: async (email, password, name) => {
      const s = await auth.signUp(email.trim(), password, name);
      if (!s) return "confirm";
      use(s);
      return "signed-in";
    },
    signOut: async () => {
      const s = ref.current;
      use(null);
      setRecovery(false);
      if (s) await auth.signOut(s.accessToken);
    },
    recover: (email) => auth.recover(email.trim()),
    updatePassword: async (password) => {
      const s = await session();
      if (!s) throw new AuthError("Your session has expired. Sign in again.");
      await auth.updatePassword(s.accessToken, password);
      setRecovery(false);
    },
    deleteAccount: async () => {
      const s = await session();
      if (!s) throw new AuthError("Your session has expired. Sign in again.");
      // Signed out first, so no pending cloud save can run while (or after) the account is deleted.
      use(null);
      try { await db.deleteAccount(s); } catch (e) { use(s); throw e; }
    }
  };

  return (
    <AccountContext.Provider value={api}>
      <SyncContext.Provider value={setSync}>{children}</SyncContext.Provider>
    </AccountContext.Provider>
  );
}

const SyncContext = createContext<(s: SyncStatus) => void>(() => {});

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside AccountProvider");
  return ctx;
}

/**
 * Keeps the demo profile and the signed-in account in step:
 * - first sign-in on a new account: the guest progress becomes the account's;
 * - an account with a cloud save: that save is loaded (the guest profile is put aside and comes back on sign-out);
 * - while playing: changes are saved to the cloud a few seconds after they happen.
 */
export function AccountSync() {
  const { user, ready, session } = useAccount();
  const setSync = useContext(SyncContext);
  const { state, hydrated, replaceSave, snapshot, rename } = useDemo();
  const [linked, setLinked] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  // Sign-in / sign-out: swap profiles.
  useEffect(() => {
    if (!ready || !hydrated) return;
    const owner = window.localStorage.getItem(OWNER_KEY);
    if (!user) {
      setLinked(null);
      setSync("off");
      if (owner) {
        // Signed out: the guest profile comes back (or a fresh one).
        const guest = window.localStorage.getItem(GUEST_KEY);
        let parsed: unknown = null;
        try { parsed = guest ? JSON.parse(guest) : null; } catch { /* broken backup: fresh profile */ }
        replaceSave(parsed);
        window.localStorage.removeItem(GUEST_KEY);
        window.localStorage.removeItem(OWNER_KEY);
        window.localStorage.removeItem(SYNCED_KEY);
      }
      return;
    }
    if (linked === user.id) return;
    let cancelled = false;
    (async () => {
      setSync("loading");
      const s = await session();
      if (!s || cancelled) { setSync("error"); return; }
      try {
        const cloud = await db.loadProfile(s);
        if (cancelled) return;
        const hasCloud = !!cloud && typeof cloud.save === "object" && cloud.save !== null && "version" in (cloud.save as object);
        if (owner !== user.id) {
          if (!owner) window.localStorage.setItem(GUEST_KEY, window.localStorage.getItem(PROFILE_KEY) ?? JSON.stringify(snapshot()));
          if (hasCloud) replaceSave(cloud!.save);
          else if (owner) replaceSave(null); // another account was here before: start this one fresh
          window.localStorage.setItem(OWNER_KEY, user.id);
          window.localStorage.removeItem(SYNCED_KEY);
          if (!hasCloud) {
            // New account: the name chosen at sign-up becomes the player name.
            const name = s.user.name?.trim();
            if (name) rename(name);
          }
        } else if (hasCloud) {
          // Same account: take the cloud save if another device saved it after this one.
          const syncedAt = window.localStorage.getItem(SYNCED_KEY);
          if (!syncedAt || cloud!.updated_at > syncedAt) replaceSave(cloud!.save);
        }
        setLinked(user.id);
        setSync("saved");
      } catch {
        if (!cancelled) setSync("error");
      }
    })();
    return () => { cancelled = true; };
  }, [user, ready, hydrated, linked, session, replaceSave, snapshot, rename, setSync]);

  // Save changes to the cloud (debounced).
  useEffect(() => {
    if (!user || linked !== user.id) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const s = await session();
      if (!s) { setSync("error"); return; }
      const save = snapshot();
      const at = new Date().toISOString();
      setSync("saving");
      try {
        await db.saveProfile(s, save.name, save, at);
        window.localStorage.setItem(SYNCED_KEY, at);
        await db.saveLeaderboard(s, {
          display_name: save.name,
          level: levelFromXp(save.xp).level,
          collection_value: inventoryValue(save.inventory),
          cases_opened: save.stats.opened,
          aim_best: save.aim?.best ?? 0
        });
        setSync("saved");
      } catch {
        setSync("error");
      }
    }, 2500);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [state, user, linked, session, snapshot, setSync]);

  return null;
}

export function SyncLabel({ status }: { status: SyncStatus }) {
  const tx = useT();
  const map: Record<SyncStatus, [string, string]> = {
    off: ["Not synced", "text-white/40"],
    loading: ["Loading your save…", "text-white/60"],
    saving: ["Saving…", "text-white/60"],
    saved: ["Saved to your account", "text-emerald-300"],
    error: ["Could not sync — retrying on the next change", "text-red-300"]
  };
  const [label, cls] = map[status];
  return <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cls}`}>{status === "error" ? <CloudOff size={13} /> : <Cloud size={13} />}{tx(label)}</span>;
}
