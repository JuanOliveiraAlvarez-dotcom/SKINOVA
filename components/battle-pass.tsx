"use client";

// Season battle pass page. Free track only: every tier is earned by playing, nothing is bought.
import Link from "next/link";
import { Award, Check, Coins, Crown, Gift, Lock, Package, Sparkles, Star } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { ItemThumb, rarityHex } from "@/components/skin-art";
import { Usd } from "@/components/price";
import { useNow } from "@/components/use-now";
import { formatMoney } from "@/lib/economy";
import { formatCountdown } from "@/lib/progression";
import { PASS_TIERS, PASS_XP_PER_TIER, passTier, passTitles, passXp, seasonEnd, seasonKey, seasonNumber, seasonRewards, type PassReward } from "@/lib/battle-pass";
import { useLang, useT } from "@/components/i18n";

const earnRows: [string, number][] = [
  ["Open a case (each case in multi-opens and battles too)", passXp.caseOpened],
  ["Play a case battle", passXp.battle],
  ["Upgrade", passXp.upgrade],
  ["Trade-up contract", passXp.contract],
  ["Round of Target rush", passXp.aimRound],
  ["Daily check-in", passXp.checkIn],
  ["Claim a daily mission", passXp.mission],
  ["Claim a weekly challenge", passXp.weekly]
];

/** Small prize wheel icon (basic or gold). */
export function WheelIcon({ gold, size = 34 }: { gold?: boolean; size?: number }) {
  const cols = gold ? ["#f6d477", "#b8892a", "#e0a024", "#fff0b8"] : ["#ffa31a", "#3a4157", "#8847ff", "#4b5472"];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => {
        const a0 = (i * Math.PI) / 4, a1 = ((i + 1) * Math.PI) / 4;
        return <path key={i} d={`M20 20 L${20 + 17 * Math.sin(a0)} ${20 - 17 * Math.cos(a0)} A17 17 0 0 1 ${20 + 17 * Math.sin(a1)} ${20 - 17 * Math.cos(a1)} Z`} fill={cols[i % 4]} />;
      })}
      <circle cx="20" cy="20" r="17" fill="none" stroke={gold ? "#fff0b8" : "#ffd28a"} strokeWidth="2" />
      <circle cx="20" cy="20" r="4" fill="#12141c" stroke={gold ? "#f6d477" : "#ffa31a"} strokeWidth="2" />
      <path d="M20 0 L24 7 L16 7 Z" fill="#fff" />
    </svg>
  );
}

function RewardArt({ reward, season }: { reward: PassReward; season: number }) {
  const tx = useT();
  if (reward.kind === "spin") return <div className="flex flex-col items-center gap-1 text-center"><WheelIcon gold={reward.wheel === "gold"} /><span className="font-black">×{reward.count}</span><span className={`text-[10px] uppercase tracking-wider ${reward.wheel === "gold" ? "text-[#f6d477]" : "text-[#ffa31a]"}`}>{reward.wheel === "gold" ? tx("Gold wheel spin") : tx("Prize wheel spin")}</span></div>;
  if (reward.kind === "coins") return <div className="flex flex-col items-center gap-1"><Coins size={30} className="text-[#ffa31a]" /><span className="font-black tabular-nums">{formatMoney(reward.amount)}</span><span className="text-[10px] uppercase tracking-wider text-white/40">{tx("Demo balance")}</span></div>;
  if (reward.kind === "case") {
    const c = caseById.get(reward.caseId);
    return (
      <div className="flex flex-col items-center gap-1 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
        {c ? <img src={c.image} alt="" className="h-12 w-auto object-contain" /> : <Package size={30} />}
        <span className="line-clamp-1 text-xs font-bold">{c?.name ?? reward.caseId}</span>
        <span className="text-[10px] uppercase tracking-wider text-[#7ff0b8]">{tx("Free opening")}</span>
      </div>
    );
  }
  if (reward.kind === "item") {
    const s = skinById.get(reward.skinId);
    if (!s) return null;
    return (
      <div className="flex flex-col items-center gap-1 text-center">
        <ItemThumb skin={s} className="h-12 w-16" />
        <span className="line-clamp-1 text-xs font-bold">{s.weapon} | {s.name}</span>
        <span className="text-[10px] uppercase tracking-wider" style={{ color: s.goldTier ? "#f6d477" : rarityHex(s.rarity) }}>{s.goldTier ? tx("★ Gold") : s.rarity}</span>
      </div>
    );
  }
  return <div className="flex flex-col items-center gap-1 text-center"><Award size={30} className="text-[#c9a7ff]" /><span className="text-xs font-black">«{tx(reward.title, [season])}»</span><span className="text-[10px] uppercase tracking-wider text-white/40">{tx("Profile title")}</span></div>;
}

export function BattlePass() {
  const tx = useT();
  const { state, hydrated, claimPass, setTitle } = useDemo();
  const { lang } = useLang();
  const now = useNow(60_000);
  const season = seasonKey();
  const number = seasonNumber(season);
  const rewards = seasonRewards(season);
  const pass = hydrated && state.pass?.season === season ? state.pass : { season, xp: 0, claimed: [] as number[] };
  const reached = passTier(pass.xp);
  const done = reached >= PASS_TIERS;
  const into = done ? PASS_XP_PER_TIER : pass.xp % PASS_XP_PER_TIER;
  const claimable = Array.from({ length: reached }, (_, i) => i + 1).filter((t) => !pass.claimed.includes(t));
  const freeCases = Object.entries(hydrated ? state.freeCases ?? {} : {}).filter(([, n]) => n > 0);
  const titles = hydrated ? state.titles ?? [] : [];
  const month = new Date().toLocaleString(lang === "es" ? "es-ES" : "en-GB", { month: "long", year: "numeric" });
  const monthName = month.charAt(0).toUpperCase() + month.slice(1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="relative overflow-hidden rounded-2xl border border-[#c9a7ff]/25 bg-gradient-to-br from-[#2a1d48] via-[#171923] to-[#171923] p-5 md:p-7">
        <span className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#a670ff]/25 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-[.2em] text-[#c9a7ff]"><Crown size={14} />{tx("Battle pass · free for everyone")}</p>
            <h1 className="display text-5xl font-black md:text-6xl">{tx("Season {0}", [number])}</h1>
            <p className="text-white/60"><span>{monthName}</span> · {now ? tx("ends in {0}", [formatCountdown(seasonEnd() - now)]) : ""}</p>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase tracking-wider text-white/45">{tx("Tier")}</div>
            <div className="display text-6xl font-black tabular-nums text-[#c9a7ff]">{reached}<span className="text-2xl text-white/40">/{PASS_TIERS}</span></div>
          </div>
        </div>
        <div className="relative mt-5">
          <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{done ? tx("Pass complete!") : tx("Next tier: {0}", [reached + 1])}</span><span className="tabular-nums text-white/55">{done ? "" : `${into}/${PASS_XP_PER_TIER} ${tx("pass XP")}`}</span></div>
          <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#a670ff] to-[#ffa31a] transition-[width]" style={{ width: `${(into / PASS_XP_PER_TIER) * 100}%` }} /></div>
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={!claimable.length} onClick={() => claimPass("all")} className="flex items-center gap-2 rounded-xl bg-[#ffa31a] px-6 py-3 font-black text-[#1a1206] transition hover:bg-[#ffb84d] disabled:opacity-40"><Gift size={18} />{claimable.length ? tx("Claim {0} rewards", [claimable.length]) : tx("Nothing to claim yet")}</button>
          <p className="text-sm text-white/50">{tx("Rewards you don't claim are lost when the season ends.")}</p>
          <Link href="/wheel" className="ml-auto flex items-center gap-2 rounded-xl border border-[#f6d477]/40 bg-[#f6d477]/10 px-4 py-2.5 text-sm font-black text-[#f6d477] hover:bg-[#f6d477]/20"><WheelIcon gold size={22} />{tx("Spin the wheels ({0})", [hydrated ? (state.spins?.basic ?? 0) + (state.spins?.gold ?? 0) : 0])}</Link>
        </div>
      </section>

      {/* Track */}
      <section aria-label={tx("Reward track")}>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-6">
          {rewards.map((r, i) => {
            const tier = i + 1;
            const claimed = pass.claimed.includes(tier);
            const ready = tier <= reached && !claimed;
            const big = r.kind === "item" || (r.kind === "spin" && r.wheel === "gold") || tier % 10 === 0;
            return (
              <li key={tier} className={`relative flex flex-col rounded-xl border p-3 transition ${ready ? "border-[#ffa31a] bg-[#ffa31a]/[.08] shadow-[0_0_24px_-6px_rgba(255,163,26,.6)]" : claimed ? "border-emerald-400/25 bg-emerald-500/[.05]" : big ? "border-[#c9a7ff]/30 bg-[#1c1830]" : "border-white/[.07] bg-[#151720]"}`}>
                <div className="mb-2 flex items-center justify-between text-xs font-black">
                  <span className={ready ? "text-[#ffa31a]" : "text-white/45"}>{tx("Tier {0}", [tier])}</span>
                  {claimed ? <Check size={15} className="text-emerald-300" /> : tier > reached ? <Lock size={13} className="text-white/30" /> : <Sparkles size={14} className="text-[#ffa31a]" />}
                </div>
                <div className={`grid min-h-[96px] flex-1 place-items-center ${tier > reached ? "opacity-55" : ""}`}><RewardArt reward={r} season={number} /></div>
                {r.kind === "item" && <div className="mt-1 text-center text-[11px] text-white/45"><Usd skinId={r.skinId} /></div>}
                {tier === PASS_TIERS && <div className="mt-1 text-center text-[10px] font-bold uppercase tracking-wider text-[#c9a7ff]">{tx("+ title «{0}»", [tx(passTitles[PASS_TIERS], [number])])}</div>}
                {ready && <button type="button" onClick={() => claimPass(tier)} className="mt-2 rounded-lg bg-[#ffa31a] py-1.5 text-xs font-black text-[#1a1206] hover:bg-[#ffb84d]">{tx("Claim")}</button>}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h2 className="mb-1 flex items-center gap-2 font-black"><Star size={17} className="text-[#ffa31a]" />{tx("How to earn pass XP")}</h2>
          <p className="mb-3 text-sm text-white/50">{tx("{0} pass XP per tier. Everything you already do counts.", [PASS_XP_PER_TIER])}</p>
          <table className="w-full text-sm"><tbody>
            {earnRows.map(([label, xp]) => <tr key={label} className="border-t border-white/[.06]"><td className="py-2 pr-2">{tx(label)}</td><td className="py-2 text-right font-bold tabular-nums text-[#c9a7ff]">+{xp}</td></tr>)}
          </tbody></table>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h2 className="mb-1 flex items-center gap-2 font-black"><Package size={17} className="text-[#3fd18c]" />{tx("Your free openings")}</h2>
          <p className="mb-3 text-sm text-white/50">{tx("Use them on the case page: they cost nothing and have the same odds as a normal opening.")}</p>
          {freeCases.length === 0 ? <p className="text-sm text-white/40">{tx("None yet — tiers 4, 9, 14, 19, 24 and 29 give one.")}</p> : (
            <ul className="space-y-2">
              {freeCases.map(([id, n]) => {
                const c = caseById.get(id);
                if (!c) return null;
                return (
                  <li key={id}><Link href={`/case/${id}`} className="flex items-center gap-3 rounded-lg bg-black/25 p-2 hover:bg-black/40">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                    <img src={c.image} alt="" className="h-10 w-12 object-contain" />
                    <span className="flex-1 font-semibold">{c.name}</span>
                    <span className="rounded-md bg-[#3fd18c]/15 px-2 py-0.5 text-sm font-black text-[#7ff0b8]">×{n}</span>
                  </Link></li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h2 className="mb-1 flex items-center gap-2 font-black"><Award size={17} className="text-[#c9a7ff]" />{tx("Your titles")}</h2>
          <p className="mb-3 text-sm text-white/50">{tx("Titles stay forever, even after the season. Pick one to show on your profile.")}</p>
          {titles.length === 0 ? <p className="text-sm text-white/40">{tx("Unlock your first title at tier 5.")}</p> : (
            <div className="flex flex-wrap gap-2">
              {titles.map((t) => (
                <button key={t} type="button" aria-pressed={state.title === t} onClick={() => setTitle(state.title === t ? null : t)} className={`rounded-full border px-3 py-1.5 text-sm font-bold ${state.title === t ? "border-[#c9a7ff] bg-[#c9a7ff]/15 text-[#e2d3ff]" : "border-white/10 text-white/60 hover:border-white/25"}`}>«{tx(t)}»</button>
              ))}
            </div>
          )}
        </section>
      </div>
      <p className="text-xs text-white/40">{tx("The battle pass is free: there is no paid track and nothing can be bought. Rewards are demo balance, prize-wheel spins (odds shown on the wheel page), free case openings with the same public odds, catalogue items and cosmetic titles — none has real value.")}</p>
    </div>
  );
}
