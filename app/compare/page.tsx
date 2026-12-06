"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, Scale, Star, X } from "lucide-react";
import { useDemo } from "@/components/demo-store";
import { PriceNote } from "@/components/price";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { cases } from "@/lib/data/catalog";
import { caseReturnPercent, caseTopItems, caseValueRange, formatMoney } from "@/lib/economy";
import { caseOdds, formatChance, profitChance, tiers } from "@/lib/odds";
import type { CaseItem } from "@/types/catalog";
import { useT } from "@/components/i18n";

const MAX = 3;
const byId = new Map(cases.map((c) => [c.id, c]));
const sorted = [...cases].sort((a, b) => a.name.localeCompare(b.name));

/** One column of facts per case; the best value in each row is highlighted. */
function facts(c: CaseItem) {
  const odds = caseOdds(c);
  const range = caseValueRange(c);
  const items = new Set(odds.pools.flatMap((p) => p.items.map((s) => s.id))).size;
  return {
    price: c.coinCost,
    ret: caseReturnPercent(c),
    profit: profitChance(c),
    gold: odds.pools.find((p) => p.tier === "Gold")?.chance ?? 0,
    tier: (t: string) => odds.pools.find((p) => p.tier === t)?.chance ?? 0,
    cash: odds.cash,
    min: range.min,
    max: range.max,
    items,
    top: caseTopItems(c, 3)
  };
}

export default function ComparePage() {
  const tx = useT();
  const { state, hydrated } = useDemo();
  const [ids, setIds] = useState<string[]>([]);
  // ?c=id,id,id preselects cases (the "Compare" button on a case page links here).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("c")?.split(",").filter((id) => byId.has(id)) ?? [];
    setIds(q.length ? q.slice(0, MAX) : [...cases].sort((a, b) => a.coinCost - b.coinCost).slice(0, 2).map((c) => c.id));
  }, []);
  useEffect(() => { if (ids.length) window.history.replaceState(null, "", `/compare?c=${ids.join(",")}`); }, [ids]);

  const picked = ids.map((id) => byId.get(id)!).filter(Boolean);
  const data = useMemo(() => picked.map(facts), [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const best = (vals: number[], high = true) => (vals.length > 1 ? vals.indexOf(high ? Math.max(...vals) : Math.min(...vals)) : -1);
  const setAt = (i: number, id: string) => setIds((cur) => { const n = [...cur]; n[i] = id; return n.filter((x, k) => n.indexOf(x) === k); });

  const rows: { label: string; hint?: string; vals: number[]; fmt: (v: number) => string; high?: boolean; color?: string; plain?: boolean }[] = picked.length ? [
    { label: "Price", vals: data.map((d) => d.price), fmt: formatMoney, high: false },
    { label: "Average return", hint: "Expected value ÷ price, over many openings", vals: data.map((d) => d.ret), fmt: (v) => `${v.toFixed(1)}%` },
    { label: "Chance to get ≥ price", vals: data.map((d) => d.profit), fmt: (v) => `${v.toFixed(1)}%` },
    ...tiers.map((t) => ({ label: t.label, vals: data.map((d) => d.tier(t.tier)), fmt: (v: number) => (v > 0 ? formatChance(v) : "—"), color: t.tier === "Gold" ? "#ffd23f" : t.color, plain: t.tier !== "Gold" })),
    { label: "Cheapest item", vals: data.map((d) => d.min), fmt: formatMoney },
    { label: "Best item", vals: data.map((d) => d.max), fmt: formatMoney },
    { label: "Different items", vals: data.map((d) => d.items), fmt: (v) => String(v), plain: true }
  ] : [];

  return (
    <div className="space-y-5">
      <div>
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-white/50 hover:text-white"><ArrowLeft size={15} />{tx(" All cases")}</Link>
        <h1 className="display mt-1 flex items-center gap-2 text-4xl font-black"><Scale className="text-[#ffa31a]" />{tx(" Compare cases")}</h1>
        <p className="text-sm text-white/55">{tx("Up to ")}{MAX}{tx(" cases side by side: price, average return, the odds of every rarity and the best items. The best value in each row is highlighted. Odds are the ones each case really uses; a probability is not a guarantee.")}</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#171923]">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <caption className="sr-only">{tx("Case comparison")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40 p-3 text-left text-xs font-bold uppercase tracking-wider text-white/40">{tx("Case")}</th>
              {picked.map((c, i) => (
                <th key={c.id} scope="col" className="p-3 align-top">
                  <div className="flex items-start gap-1">
                    <select aria-label={tx("Case {0}", [i + 1])} value={c.id} onChange={(e) => setAt(i, e.target.value)} className="field w-full py-1 text-xs">
                      {sorted.map((o) => <option key={o.id} value={o.id}>{o.name} · {formatMoney(o.coinCost)}</option>)}
                    </select>
                    {picked.length > 1 && <button type="button" onClick={() => setIds((cur) => cur.filter((x) => x !== c.id))} aria-label={tx("Remove {0}", [c.name])} className="rounded p-1 text-white/40 hover:text-white"><X size={14} /></button>}
                  </div>
                  <Link href={`/case/${c.id}`} className="group mt-2 block">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                    <img src={c.image} alt="" className={`mx-auto h-24 ${c.imageFit === "contain" ? "w-auto object-contain" : "w-24 rounded-xl object-cover"} transition group-hover:scale-105`} />
                    <div className="mt-1 truncate text-center text-xs font-black uppercase tracking-wide group-hover:text-[#ffa31a]">{c.name}</div>
                  </Link>
                </th>
              ))}
              {picked.length < MAX && (
                <th scope="col" className="p-3 align-middle">
                  <button type="button" onClick={() => { const next = sorted.find((o) => !ids.includes(o.id)); if (next) setIds([...ids, next.id]); }} className="mx-auto flex h-24 w-full max-w-[160px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/15 text-xs font-bold uppercase text-white/45 hover:border-white/35 hover:text-white"><Plus size={18} />{tx(" Add a case")}</button>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const b = r.plain ? -1 : best(r.vals, r.high ?? true);
              return (
                <tr key={r.label} className="border-t border-white/[.05]">
                  <th scope="row" className="p-3 text-left text-xs font-semibold text-white/60" title={tx(r.hint)}>
                    <span className="inline-flex items-center gap-1.5">{r.color && <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />}{r.label === "★ Knife / Gloves" ? <><Star size={11} className="fill-[#ffd23f] text-[#ffd23f]" />{tx(" Knife / gloves")}</> : tx(r.label)}</span>
                  </th>
                  {r.vals.map((v, i) => <td key={i} className={`p-3 text-center font-bold tabular-nums ${i === b && v > 0 ? "text-[#3fd18c]" : "text-white/85"}`}>{r.fmt(v)}</td>)}
                  {picked.length < MAX && <td />}
                </tr>
              );
            })}
            {picked.length > 0 && (
              <tr className="border-t border-white/[.05]">
                <th scope="row" className="p-3 text-left text-xs font-semibold text-white/60">{tx("Demo balance results")}</th>
                {data.map((d, i) => <td key={i} className="p-3 text-center text-xs text-white/60">{d.cash.length ? d.cash.map((c) => <div key={c.kind} className="tabular-nums">{tx(c.label)} · {formatChance(c.chance)}</div>) : "—"}</td>)}
                {picked.length < MAX && <td />}
              </tr>
            )}
            {picked.length > 0 && (
              <tr className="border-t border-white/[.05]">
                <th scope="row" className="p-3 text-left text-xs font-semibold text-white/60">{tx("Top items")}</th>
                {data.map((d, i) => (
                  <td key={i} className="p-3">
                    <div className="flex justify-center gap-1">{d.top.map((s) => <div key={s.id} title={`${s.weapon} | ${s.name}`} className="rounded-md" style={{ boxShadow: `inset 0 -2px 0 ${s.goldTier ? "#ffd23f" : rarityHex(s.rarity)}` }}><ItemThumb skin={s} className="h-10 w-12" /></div>)}</div>
                  </td>
                ))}
                {picked.length < MAX && <td />}
              </tr>
            )}
            {picked.length > 0 && (
              <tr className="border-t border-white/[.05]">
                <th scope="row" className="p-3" />
                {picked.map((c) => (
                  <td key={c.id} className="p-3 text-center">
                    <Link href={`/case/${c.id}`} className={`inline-block rounded-lg px-4 py-2 text-xs font-black uppercase tracking-wide ${!hydrated || state.coins >= c.coinCost ? "bg-[#ffa31a] text-[#1a1206]" : "bg-white/[.06] text-white/50"}`}>{tx("Open · ")}{formatMoney(c.coinCost)}</Link>
                  </td>
                ))}
                {picked.length < MAX && <td />}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-white/40">{tx("All values are fictional demo dollars based on a market reference snapshot. Nothing here can be bought, withdrawn or transferred.")}</p>
      <PriceNote />
    </div>
  );
}
