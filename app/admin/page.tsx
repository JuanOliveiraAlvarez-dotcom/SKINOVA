"use client";

// Admin panel: ranking moderation. Access is decided by the database (public.is_admin), not by this page.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { useAccount } from "@/components/account";
import { db, type AdminRow } from "@/lib/supabase";
import { coinsToUsd, formatUsd } from "@/lib/economy";
import { useT } from "@/components/i18n";

export default function AdminPage() {
  const tx = useT();
  const { enabled, ready, user, session } = useAccount();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const s = await session();
    if (!s) { setAdmin(false); return; }
    try {
      const ok = await db.isAdmin(s);
      setAdmin(ok);
      if (ok) setRows(await db.adminPlayers(s));
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Try again in a moment."); }
  }, [session]);

  useEffect(() => { if (ready && user) void load(); }, [ready, user, load]);

  const toggle = async (r: AdminRow) => {
    const s = await session();
    if (!s) return;
    try {
      await db.adminSetHidden(s, r.user_id, !r.hidden);
      setRows((list) => list?.map((x) => (x.user_id === r.user_id ? { ...x, hidden: !r.hidden } : x)) ?? null);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Try again in a moment."); }
  };

  if (!enabled || !ready) return <p className="text-white/50">{enabled ? tx("Loading…") : tx("Accounts are not available yet.")}</p>;
  if (!user || admin === false) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#14201a] p-6 text-center">
        <ShieldAlert size={36} className="mx-auto text-white/40" />
        <h1 className="display mt-2 text-3xl font-black">{tx("No access")}</h1>
        <p className="mt-1 text-white/55">{tx("This page is only for SKINOVA administrators.")}</p>
        {!user && <Link href="/account" className="mt-4 inline-block rounded-lg bg-[#e8ad3e] px-5 py-2.5 font-black text-[#1a1306]">{tx("Sign in")}</Link>}
      </div>
    );
  }

  const shown = (rows ?? []).filter((r) => r.display_name.toLowerCase().includes(query.trim().toLowerCase()));
  const hidden = (rows ?? []).filter((r) => r.hidden).length;
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-[.2em] text-[#e8ad3e]"><ShieldCheck size={14} />{tx("Administration")}</p>
          <h1 className="display text-4xl font-black">{tx("Ranking moderation")}</h1>
          <p className="text-sm text-white/55">{tx("Hide players with offensive names or impossible scores. Hidden players still see their own entry.")}</p>
        </div>
        <button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm font-bold hover:border-white/25"><RefreshCw size={15} />{tx("Refresh")}</button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{tx(error)}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#14201a] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Players in ranking")}</div><div className="text-2xl font-black tabular-nums">{rows?.length ?? "—"}</div></div>
        <div className="rounded-xl border border-white/10 bg-[#14201a] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Hidden")}</div><div className="text-2xl font-black tabular-nums">{rows ? hidden : "—"}</div></div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#14201a] p-4">
        <label htmlFor="admin-search" className="sr-only">{tx("Search by name")}</label>
        <input id="admin-search" className="field mb-3 w-full sm:w-72" placeholder={tx("Search by name")} value={query} onChange={(e) => setQuery(e.target.value)} />
        {rows === null ? <div className="h-40 animate-pulse rounded-lg bg-white/[.04]" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wider text-white/40">
                <tr><th className="py-2">{tx("Player")}</th><th>{tx("Level")}</th><th>{tx("Collection")}</th><th>{tx("Cases opened")}</th><th>{tx("Target rush")}</th><th>{tx("Last save")}</th><th /></tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.user_id} className={`border-t border-white/[.06] ${r.hidden ? "opacity-50" : ""}`}>
                    <td className="py-2.5 font-semibold">{r.display_name}{r.user_id === user.id && <span className="ml-1.5 rounded bg-[#e8ad3e]/10 px-1 text-[10px] font-bold uppercase text-[#f5cf80]">{tx("you")}</span>}</td>
                    <td className="tabular-nums">{r.level}</td>
                    <td className="tabular-nums">{formatUsd(coinsToUsd(r.collection_value))}</td>
                    <td className="tabular-nums">{r.cases_opened.toLocaleString("en-US")}</td>
                    <td className="tabular-nums">{r.aim_best}</td>
                    <td className="text-white/50">{r.updated_at && !Number.isNaN(Date.parse(r.updated_at)) ? new Date(r.updated_at).toLocaleString() : "—"}</td>
                    <td className="text-right">
                      <button type="button" onClick={() => void toggle(r)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${r.hidden ? "border-emerald-400/30 text-emerald-300" : "border-red-400/30 text-red-300"}`}>
                        {r.hidden ? <><Eye size={13} />{tx("Show")}</> : <><EyeOff size={13} />{tx("Hide")}</>}
                      </button>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-white/45">{tx("No players found.")}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
