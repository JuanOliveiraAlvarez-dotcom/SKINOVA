"use client";

// Prize wheels: spend earned spins (Target rush, battle pass). Slices are drawn exactly proportional to the odds
// listed next to each wheel. The prize is decided before the wheel turns; the animation only shows it.
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Crosshair, Crown, Sparkles } from "lucide-react";
import { caseById, skinById, useDemo } from "@/components/demo-store";
import { ItemThumb } from "@/components/skin-art";
import { confetti, sfx } from "@/components/fx";
import { WheelIcon } from "@/components/battle-pass";
import { formatMoney, itemValue } from "@/lib/economy";
import { segments, wheels, type WheelKind, type WheelPrize, type WheelWin } from "@/lib/wheel";
import { useT } from "@/components/i18n";

const SPIN_MS = 5000;
const tierName: Record<string, string> = { "Mil-Spec": "Mil-Spec", Restricted: "Restricted", Classified: "Classified", Covert: "Covert", Gold: "★ Knife / Gloves" };

function useLabels() {
  const tx = useT();
  const short = (p: WheelPrize) =>
    p.kind === "coins" ? formatMoney(p.amount)
      : p.kind === "item" ? tx(p.tier === "Gold" ? "★ Gold" : tierName[p.tier])
        : p.kind === "case" ? tx("Free case")
          : p.wheel === "gold" ? tx("Gold spin") : tx("+{0} spins", [p.count]);
  const long = (p: WheelPrize, kind: WheelKind) =>
    p.kind === "coins" ? tx("{0} demo balance", [formatMoney(p.amount)])
      : p.kind === "item" ? (p.tier === "Gold" ? tx("A random knife or gloves ★") : tx("A random {0} item", [tx(tierName[p.tier])]))
        : p.kind === "case" ? (kind === "gold" ? tx("Free opening of a premium case") : tx("Free opening of an affordable case"))
          : p.wheel === "gold" ? tx("1 gold wheel spin") : tx("{0} prize wheel spins", [p.count]);
  return { short, long };
}

function Wheel({ kind }: { kind: WheelKind }) {
  const tx = useT();
  const { state, hydrated, spinWheel } = useDemo();
  const { short, long } = useLabels();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [win, setWin] = useState<WheelWin | null>(null);
  const timer = useRef<number | null>(null);
  const segs = segments(kind);
  const left = hydrated ? state.spins?.[kind] ?? 0 : 0;
  const gold = kind === "gold";
  const accent = gold ? "#f6d477" : "#e8ad3e";

  const go = () => {
    if (spinning) return;
    const r = spinWheel(kind);
    if ("error" in r) return;
    const seg = segs[r.index];
    const margin = (seg.end - seg.start) * 0.18;
    const target = seg.start + margin + Math.random() * (seg.end - seg.start - 2 * margin);
    // Turn clockwise so the chosen angle ends under the pointer at the top.
    const base = rotation - (rotation % 360);
    const next = base + 360 * 6 + (360 - target);
    setWin(null);
    setSpinning(true);
    setRotation(next);
    sfx.charge();
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      setWin(r.win);
      const big = (r.win.kind === "item" && (r.win.tier === "Gold" || r.win.tier === "Covert")) || (r.win.kind === "coins" && r.win.amount >= 10000);
      if (big) { sfx.boom(); confetti(gold ? ["#f6d477", "#fff6dc", "#b8892a"] : undefined); } else sfx.win();
    }, SPIN_MS);
  };

  const R = 140;
  const pt = (a: number, r = R) => [150 + r * Math.sin((a * Math.PI) / 180), 150 - r * Math.cos((a * Math.PI) / 180)];

  return (
    <section className="rounded-2xl border p-5" style={{ borderColor: `${accent}40`, background: gold ? "linear-gradient(160deg,#2a2410,#14201a 55%)" : "linear-gradient(160deg,#2a1d0c,#14201a 55%)" }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="display flex items-center gap-2 text-3xl font-black" style={{ color: gold ? accent : undefined }}>{gold && <Crown size={22} />}{tx(wheels[kind].name)}</h2>
          <p className="text-sm text-white/55">{gold ? tx("Rarer wheel: Covert items, big balance prizes and a 2% chance of a knife or gloves.") : tx("Everyday wheel: balance, items, free cases and a shot at the gold wheel.")}</p>
        </div>
        <div className="rounded-xl bg-black/30 px-4 py-2 text-center"><div className="text-[10px] font-bold uppercase tracking-wider text-white/45">{tx("Spins")}</div><div className="display text-3xl font-black tabular-nums" style={{ color: accent }}>{left}</div></div>
      </div>

      <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="relative mx-auto w-full max-w-[340px]">
          <svg viewBox="0 0 300 300" className="w-full drop-shadow-[0_20px_40px_rgba(0,0,0,.55)]" role="img" aria-label={tx(wheels[kind].name)}>
            <circle cx="150" cy="150" r="149" fill="#09110c" stroke={accent} strokeOpacity=".6" strokeWidth="2" />
            <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "150px 150px", transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.75,.12,1)` : "none" }}>
              {segs.map((s, i) => {
                const [x0, y0] = pt(s.start);
                const [x1, y1] = pt(s.end);
                const large = s.end - s.start > 180 ? 1 : 0;
                const mid = (s.start + s.end) / 2;
                const [lx, ly] = pt(mid, 92);
                return (
                  <g key={i}>
                    <path d={`M150 150 L${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`} fill={s.prize.color} stroke="#09110c" strokeWidth="1.5" />
                    {s.prize.chance >= 7 && <text x={lx} y={ly} fill="#fff" fontSize="11" fontWeight="900" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${mid} ${lx} ${ly})`} style={{ textShadow: "0 1px 2px rgba(0,0,0,.6)" }}>{short(s.prize)}</text>}
                  </g>
                );
              })}
              {Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(i * 15, 146); return <circle key={i} cx={x} cy={y} r="2.2" fill={accent} opacity=".8" />; })}
            </g>
            <circle cx="150" cy="150" r="30" fill="#0f1a14" stroke={accent} strokeWidth="3" />
            <text x="150" y="151" fill={accent} fontSize="13" fontWeight="900" textAnchor="middle" dominantBaseline="middle">{gold ? "★" : "SKN"}</text>
            <path d="M150 22 L139 0 L161 0 Z" fill="#fff" stroke="#09110c" strokeWidth="2" />
          </svg>
        </div>

        <div>
          <table className="w-full text-sm">
            <tbody>
              {wheels[kind].prizes.map((p, i) => (
                <tr key={i} className="border-t border-white/[.06]">
                  <td className="py-1.5 pr-2"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.color }} />{long(p, kind)}</span></td>
                  <td className="py-1.5 text-right font-bold tabular-nums" style={{ color: p.kind === "item" && p.tier === "Gold" ? "#f6d477" : undefined }}>{p.chance}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-white/40">{tx("Each slice is drawn exactly as big as its chance. A probability is not a guarantee.")}</p>
          <button type="button" onClick={go} disabled={!left || spinning} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-lg font-black text-[#1a1306] transition disabled:opacity-40" style={{ background: accent, boxShadow: left && !spinning ? `0 0 30px ${accent}55` : undefined }}>
            <Sparkles size={18} />{spinning ? tx("Spinning…") : left ? tx("Spin ({0} left)", [left]) : tx("No spins yet")}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {win && !spinning && (
          <motion.div initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="mt-5 flex items-center gap-4 rounded-xl border p-4" style={{ borderColor: `${accent}60`, background: "rgba(0,0,0,.3)" }}>
            {win.kind === "item" ? <ItemThumb skin={skinById.get(win.skinId)!} className="h-16 w-24" />
              : win.kind === "case" ? (/* eslint-disable-next-line @next/next/no-img-element -- local case art */ <img src={caseById.get(win.caseId)?.image} alt="" className="h-16 w-24 object-contain" />)
                : win.kind === "spin" ? <WheelIcon gold={win.wheel === "gold"} size={56} />
                  : <span className="display text-4xl font-black text-[#e8ad3e]">$</span>}
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wider" style={{ color: accent }}>{tx("You won")}</div>
              <div className="truncate text-lg font-black">
                {win.kind === "coins" && tx("{0} demo balance", [formatMoney(win.amount)])}
                {win.kind === "item" && `${skinById.get(win.skinId)!.weapon} | ${skinById.get(win.skinId)!.name}`}
                {win.kind === "case" && tx("Free opening: {0}", [caseById.get(win.caseId)?.name ?? win.caseId])}
                {win.kind === "spin" && (win.wheel === "gold" ? tx("1 gold wheel spin") : tx("{0} prize wheel spins", [win.count]))}
              </div>
              {win.kind === "item" && <div className="text-sm text-white/55">{tx(tierName[win.tier])} · ≈ {formatMoney(itemValue(win.skinId))} · {tx("added to your collection")}</div>}
              {win.kind === "case" && <Link href={`/case/${win.caseId}`} className="text-sm font-bold text-[#7ff0b8] hover:underline">{tx("Open it now")}</Link>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function PrizeWheels() {
  const tx = useT();
  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#e8ad3e]">{tx("Rewards")}</p>
        <h1 className="display text-4xl font-black md:text-5xl">{tx("Prize wheels")}</h1>
        <p className="max-w-2xl text-white/55">{tx("Spins are earned by playing — they can't be bought. Every prize and its exact chance are listed next to each wheel before you spin.")}</p>
      </header>
      <div className="grid gap-5 xl:grid-cols-2">
        <Wheel kind="basic" />
        <Wheel kind="gold" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/arcade" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#14201a] p-4 hover:border-white/25"><Crosshair className="text-[#e8ad3e]" /><div><div className="font-semibold">{tx("Target rush")}</div><div className="text-sm text-white/50">{tx("Up to 3 spins per round, plus a gold spin at 60 points.")}</div></div></Link>
        <Link href="/pass" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#14201a] p-4 hover:border-white/25"><Crown className="text-[#c9a7ff]" /><div><div className="font-semibold">{tx("Battle pass")}</div><div className="text-sm text-white/50">{tx("15 spins across the season, 4 of them on the gold wheel.")}</div></div></Link>
      </div>
      <p className="text-xs text-white/40">{tx("Wheel prizes are demo balance, free case openings with the same public odds, and catalogue items — none has real value.")}</p>
    </div>
  );
}
