"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, Cloud, Download, KeyRound, LogOut, Mail, MonitorSmartphone, ShieldCheck, Trash2, Trophy, UserPlus } from "lucide-react";
import { SyncLabel, useAccount } from "@/components/account";
import { useDemo } from "@/components/demo-store";
import { formatMoney } from "@/lib/economy";
import { db } from "@/lib/supabase";
import { useT } from "@/components/i18n";

type Mode = "signin" | "signup" | "forgot";

const benefits = [
  { icon: Cloud, title: "Cloud save", text: "Your demo balance, collection and progress are saved to your account." },
  { icon: MonitorSmartphone, title: "Any device", text: "Sign in on your phone or another computer and carry on where you left off." },
  { icon: Trophy, title: "Real player ranking", text: "Appear in the ranking of registered players, next to the labelled bots." },
  { icon: ShieldCheck, title: "Free and private", text: "No payments ever. Your email is only used to sign in and recover your account." }
];

function Notice({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  return <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${tone === "error" ? "border-red-400/30 bg-red-500/10 text-red-200" : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"}`}>{children}</p>;
}

function Field({ id, label, ...props }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-bold uppercase tracking-[.1em] text-white/50">{label}</label>
      <input id={id} className="field w-full" {...props} />
    </div>
  );
}

function AuthForms() {
  const tx = useT();
  const { signIn, signUp, recover } = useAccount();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null); setDone(null);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Try again in a moment."); } finally { setBusy(false); }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "signin") return run(() => signIn(email, password));
    if (mode === "forgot") return run(async () => { await recover(email); setDone(tx("If an account exists for {0}, we have sent it a link to choose a new password.", [email])); });
    if (password.length < 8) { setError("The password is too weak: use at least 8 characters."); return; }
    if (!accept) { setError("Accept the terms and the privacy policy to create an account."); return; }
    return run(async () => {
      const r = await signUp(email, password, name.trim().slice(0, 24) || email.split("@")[0].slice(0, 24));
      if (r === "confirm") setDone(tx("Almost done: we have sent an email to {0}. Open its link to activate your account, then sign in.", [email]));
    });
  };

  const tabs: [Mode, string][] = [["signin", "Sign in"], ["signup", "Create account"]];
  return (
    <div className="rounded-2xl border border-white/10 bg-[#171923] p-5 md:p-7">
      {mode !== "forgot" ? (
        <div className="mb-5 grid grid-cols-2 rounded-lg bg-black/30 p-1" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setError(null); setDone(null); }} className={`rounded-md py-2 text-sm font-bold transition ${mode === id ? "bg-[#ffa31a] text-[#1a1206]" : "text-white/55 hover:text-white"}`}>{tx(label)}</button>
          ))}
        </div>
      ) : (
        <div className="mb-5">
          <h2 className="display text-2xl font-black">{tx("Reset your password")}</h2>
          <p className="text-sm text-white/50">{tx("We will email you a link to choose a new one.")}</p>
        </div>
      )}
      <form className="space-y-4" onSubmit={submit} noValidate>
        {mode === "signup" && <Field id="acc-name" label={tx("Player name")} value={name} maxLength={24} autoComplete="nickname" placeholder={tx("Shown in the ranking")} onChange={(e) => setName(e.target.value)} />}
        <Field id="acc-email" label={tx("Email")} type="email" required value={email} autoComplete="email" inputMode="email" placeholder="tu@correo.com" onChange={(e) => setEmail(e.target.value)} />
        {mode !== "forgot" && (
          <Field id="acc-password" label={tx("Password")} type="password" required minLength={8} value={password} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? tx("At least 8 characters") : ""} onChange={(e) => setPassword(e.target.value)} />
        )}
        {mode === "signup" && (
          <label className="flex items-start gap-2 text-sm text-white/60">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-1 accent-[#ffa31a]" />
            <span>{tx("I accept the ")}<Link href="/terms" className="text-[#ffa31a] hover:underline">{tx("terms of use")}</Link>{tx(" and the ")}<Link href="/privacy" className="text-[#ffa31a] hover:underline">{tx("privacy policy")}</Link>.</span>
          </label>
        )}
        {error && <Notice tone="error">{tx(error)}</Notice>}
        {done && <Notice tone="ok">{done}</Notice>}
        <button type="submit" disabled={busy || !email} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#ffa31a] py-3 font-black text-[#1a1206] transition hover:bg-[#ffb84d] disabled:opacity-50">
          {mode === "signup" ? <UserPlus size={17} /> : mode === "forgot" ? <Mail size={17} /> : <KeyRound size={17} />}
          {busy ? tx("One moment…") : tx(mode === "signup" ? "Create free account" : mode === "forgot" ? "Send reset link" : "Sign in")}
        </button>
        <div className="flex justify-between text-sm">
          {mode === "signin" && <button type="button" onClick={() => { setMode("forgot"); setError(null); }} className="text-white/50 hover:text-white">{tx("Forgot your password?")}</button>}
          {mode === "forgot" && <button type="button" onClick={() => { setMode("signin"); setDone(null); setError(null); }} className="text-white/50 hover:text-white">{tx("← Back to sign in")}</button>}
        </div>
      </form>
    </div>
  );
}

function NewPassword() {
  const tx = useT();
  const { updatePassword } = useAccount();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4 rounded-2xl border border-[#ffa31a]/30 bg-[#171923] p-5 md:p-7" onSubmit={async (e) => {
      e.preventDefault();
      if (password.length < 8) { setError("The password is too weak: use at least 8 characters."); return; }
      setBusy(true); setError(null);
      try { await updatePassword(password); } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Try again in a moment."); } finally { setBusy(false); }
    }}>
      <h2 className="display text-2xl font-black">{tx("Choose a new password")}</h2>
      <Field id="acc-new-password" label={tx("New password")} type="password" minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <Notice tone="error">{tx(error)}</Notice>}
      <button disabled={busy} className="w-full rounded-lg bg-[#ffa31a] py-3 font-black text-[#1a1206] disabled:opacity-50">{busy ? tx("One moment…") : tx("Save new password")}</button>
    </form>
  );
}

function AccountPanel() {
  const tx = useT();
  const { user, sync, signOut, deleteAccount, updatePassword, session } = useAccount();
  const [admin, setAdmin] = useState(false);
  useEffect(() => { let live = true; session().then((s) => (s ? db.isAdmin(s) : false)).then((ok) => { if (live) setAdmin(ok); }).catch(() => {}); return () => { live = false; }; }, [session]);
  const { state, level, value } = useDemo();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pw, setPw] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ account: { email: user.email, createdAt: user.createdAt }, profile: state }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "skinova-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const act = async (fn: () => Promise<void>, ok?: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); if (ok) setMsg({ tone: "ok", text: ok }); } catch (e) { setMsg({ tone: "error", text: e instanceof Error ? e.message : "Something went wrong. Try again in a moment." }); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-[#171923] p-5 md:p-7">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#ffa31a] text-2xl font-black uppercase text-[#1a1206]">{(state.name || user.email).charAt(0)}</div>
          <div className="min-w-0 flex-1">
            <div className="display flex items-center gap-2 text-2xl font-black">{state.name}<BadgeCheck size={18} className="text-[#ffa31a]" aria-label={tx("Registered player")} /></div>
            <div className="truncate text-sm text-white/50">{user.email}</div>
            <SyncLabel status={sync} />
          </div>
          {admin && <Link href="/admin" className="flex items-center gap-1.5 rounded-lg border border-[#ffa31a]/40 px-4 py-2 text-sm font-bold text-[#ffa31a] hover:bg-[#ffa31a]/10"><ShieldCheck size={15} />{tx("Admin panel")}</Link>}
          <Link href="/profile" className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold hover:border-white/25">{tx("View profile")}</Link>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[[tx("Level"), level.level], [tx("Demo balance"), formatMoney(state.coins)], [tx("Collection"), formatMoney(value)], [tx("Member since"), user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"]].map(([k, v]) => (
            <div key={String(k)} className="rounded-xl bg-black/25 px-3 py-2.5"><dt className="text-[11px] font-bold uppercase tracking-wider text-white/40">{k}</dt><dd className="text-lg font-black tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#171923] p-5 md:p-7">
        <h2 className="display mb-4 text-xl font-black">{tx("Account settings")}</h2>
        {msg && <div className="mb-4"><Notice tone={msg.tone}>{tx(msg.text)}</Notice></div>}
        <div className="divide-y divide-white/[.06]">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><div className="font-bold">{tx("Password")}</div><div className="text-sm text-white/50">{tx("Change the password you sign in with.")}</div></div>
            {pw === null ? (
              <button type="button" onClick={() => setPw("")} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold hover:border-white/25">{tx("Change")}</button>
            ) : (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (pw.length < 8) { setMsg({ tone: "error", text: "The password is too weak: use at least 8 characters." }); return; } void act(async () => { await updatePassword(pw); setPw(null); }, "Password updated."); }}>
                <label htmlFor="acc-change-pw" className="sr-only">{tx("New password")}</label>
                <input id="acc-change-pw" type="password" autoComplete="new-password" className="field" placeholder={tx("At least 8 characters")} value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
                <button disabled={busy} className="rounded-lg bg-[#ffa31a] px-4 text-sm font-bold text-[#1a1206] disabled:opacity-50">{tx("Save")}</button>
              </form>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><div className="font-bold">{tx("Your data")}</div><div className="text-sm text-white/50">{tx("Download everything SKINOVA keeps about your account (JSON).")}</div></div>
            <button type="button" onClick={exportData} className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm font-bold hover:border-white/25"><Download size={15} />{tx("Download")}</button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><div className="font-bold">{tx("Sign out")}</div><div className="text-sm text-white/50">{tx("Your progress stays in your account. This browser goes back to its guest profile.")}</div></div>
            <button type="button" onClick={() => void signOut()} className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm font-bold hover:border-white/25"><LogOut size={15} />{tx("Sign out")}</button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><div className="font-bold text-red-300">{tx("Delete account")}</div><div className="text-sm text-white/50">{tx("Deletes your login, cloud save and ranking entry for good. This cannot be undone.")}</div></div>
            {confirmDelete ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold">{tx("Cancel")}</button>
                <button type="button" disabled={busy} onClick={() => void act(deleteAccount)} className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Trash2 size={15} />{tx("Yes, delete it")}</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="flex items-center gap-2 rounded-lg border border-red-400/30 px-4 py-2 text-sm font-bold text-red-300 hover:bg-red-500/10"><Trash2 size={15} />{tx("Delete")}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  const tx = useT();
  const { enabled, ready, user, recovery } = useAccount();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#ffa31a]">{tx("SKINOVA account")}</p>
        <h1 className="display text-4xl font-black md:text-5xl">{user ? tx("Your account") : tx("Save your progress")}</h1>
        <p className="mt-1 max-w-2xl text-white/55">{tx("Accounts are free and optional. Without one, your demo profile stays in this browser.")}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          {!enabled ? (
            <div className="rounded-2xl border border-white/10 bg-[#171923] p-6">
              <h2 className="display text-2xl font-black">{tx("Accounts are coming soon")}</h2>
              <p className="mt-2 text-white/55">{tx("Email sign-up is being switched on. Meanwhile you can play as a guest: everything is saved in this browser and will move to your account when you create it.")}</p>
              <Link href="/" className="mt-4 inline-block rounded-lg bg-[#ffa31a] px-5 py-2.5 font-black text-[#1a1206]">{tx("Keep playing")}</Link>
            </div>
          ) : !ready ? (
            <div className="h-72 animate-pulse rounded-2xl bg-white/[.04]" />
          ) : recovery ? <NewPassword /> : user ? <AccountPanel /> : <AuthForms />}
        </div>
        <aside className="space-y-3">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3 rounded-xl border border-white/[.07] bg-white/[.02] p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#ffa31a]/[.12] text-[#ffa31a]"><Icon size={19} /></span>
              <div><div className="font-bold">{tx(title)}</div><p className="text-sm text-white/50">{tx(text)}</p></div>
            </div>
          ))}
          <p className="px-1 text-xs text-white/40">{tx("Your guest progress moves to a new account the first time you sign in. Signing in to an account that already has a save loads that save instead.")}</p>
        </aside>
      </div>
    </div>
  );
}
