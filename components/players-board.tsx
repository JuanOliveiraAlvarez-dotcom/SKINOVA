"use client";

// Ranking of real, registered players (from the leaderboard table). No bots here, and never emails.
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { accountsEnabled, db, type LeaderRow } from "@/lib/supabase";
import { useAccount } from "@/components/account";
import { coinsToUsd, formatMoney, formatUsd } from "@/lib/economy";
import { useT } from "@/components/i18n";

type Order = "collection_value" | "level" | "aim_best";
const orders: [Order, string][] = [["collection_value", "Collection value"], ["level", "Level"], ["aim_best", "Target rush"]];

export function PlayersBoard() {
  const tx = useT();
  const { user } = useAccount();
  const [order, setOrder] = useState<Order>("collection_value");
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!accountsEnabled) return;
    let live = true;
    setRows(null); setFailed(false);
    db.leaderboard(order).then((r) => { if (live) setRows(r); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [order]);

  if (!accountsEnabled) return <p className="py-8 text-center text-sm text-white/50">{tx("The ranking of real players opens together with accounts. Coming soon.")}</p>;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-white/50">{tx("Registered players only — no bots. Values are demo values.")}</p>
        <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 p-1" role="tablist" aria-label={tx("Sort by")}>
          {orders.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={order === id} onClick={() => setOrder(id)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${order === id ? "bg-white/[.08]" : "text-white/55 hover:text-white"}`}>{tx(label)}</button>)}
        </div>
      </div>
      {failed ? <p className="py-8 text-center text-sm text-red-300">{tx("Could not load the ranking. Try again later.")}</p>
        : rows === null ? <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-white/[.04]" />)}</div>
        : rows.length === 0 ? <p className="py-8 text-center text-sm text-white/50">{tx("No registered players yet. ")}<Link href="/account" className="text-[#ffa31a] hover:underline">{tx("Be the first")}</Link></p>
        : (
          <ol className="divide-y divide-white/[.06]">
            {rows.map((r, i) => {
              const me = r.user_id === user?.id;
              return (
                <li key={r.user_id} className={`flex items-center gap-3 px-1 py-2.5 ${me ? "rounded-lg bg-[#ffa31a]/[.07]" : ""}`}>
                  <span className={`w-7 text-right font-black tabular-nums ${i < 3 ? "text-[#ffa31a]" : "text-white/45"}`}>{i + 1}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/[.06] font-black uppercase">{r.display_name.charAt(0)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-semibold">{r.display_name}<BadgeCheck size={14} className="shrink-0 text-[#ffa31a]" aria-label={tx("Registered player")} />{me && <span className="rounded bg-[#ffa31a]/10 px-1 text-[10px] font-bold uppercase text-[#ffc670]">{tx("you")}</span>}</div>
                    <div className="text-xs text-white/45">{tx("Level {0} · {1} cases opened", [r.level, r.cases_opened.toLocaleString("en-US")])}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    {order === "aim_best" ? <div className="font-bold tabular-nums">{tx("{0} pts", [r.aim_best])}</div>
                      : order === "level" ? <div className="font-bold tabular-nums">{tx("Level {0}", [r.level])}</div>
                      : <><div className="font-bold tabular-nums">{formatUsd(coinsToUsd(r.collection_value))}</div><div className="text-xs tabular-nums text-white/40">{formatMoney(r.collection_value)}</div></>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      {!user && rows !== null && <p className="mt-3 text-sm text-white/50"><Link href="/account" className="font-semibold text-[#ffa31a] hover:underline">{tx("Create a free account")}</Link>{tx(" to appear in this ranking.")}</p>}
    </div>
  );
}
