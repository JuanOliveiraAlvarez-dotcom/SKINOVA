"use client";

// Target rush: hit as many targets as you can in 30 seconds. The reward depends only on the score (table shown
// before playing); there is no entry cost and no random prize.
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Crosshair, Play, RotateCcw, Timer, Trophy } from "lucide-react";
import { useDemo, type AimResult } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { AIM_DURATION_MS, AIM_POINTS, AIM_REWARDED_RUNS, aimTiers } from "@/lib/aim";
import { dayKey } from "@/lib/progression";
import { formatMoney } from "@/lib/economy";
import { useT } from "@/components/i18n";

type Target = { id: number; x: number; y: number; size: number; gold: boolean; born: number; life: number };
type Phase = "idle" | "countdown" | "playing" | "done";

/** Difficulty for the elapsed share of the round (0 → 1): targets get smaller, shorter-lived and more numerous. */
const ramp = (p: number) => ({ life: 1500 - 700 * p, size: 68 - 26 * p, max: p < 0.33 ? 2 : p < 0.7 ? 3 : 4, gap: 520 - 260 * p });
const GOLD_SHARE = 0.1;

export function TargetRush() {
  const tx = useT();
  const { state, hydrated, finishAim } = useDemo();
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [targets, setTargets] = useState<Target[]>([]);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [shots, setShots] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [left, setLeft] = useState(AIM_DURATION_MS);
  const [pops, setPops] = useState<{ id: number; x: number; y: number; text: string; gold: boolean }[]>([]);
  const [result, setResult] = useState<AimResult | null>(null);
  const start = useRef(0);
  const lastSpawn = useRef(0);
  const nextId = useRef(1);
  const scoreRef = useRef(0);

  const today = dayKey();
  const aim = state.aim?.day === today ? state.aim : { best: state.aim?.best ?? 0, rewarded: 0, plays: 0 };
  const runsLeft = Math.max(0, AIM_REWARDED_RUNS - aim.rewarded);

  const begin = () => {
    setScore(0); setHits(0); setShots(0); setCombo(0); setBestCombo(0); setTargets([]); setPops([]); setResult(null);
    scoreRef.current = 0;
    setLeft(AIM_DURATION_MS);
    setCount(3);
    setPhase("countdown");
    sfx.click();
  };

  // 3-2-1 countdown
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) { start.current = performance.now(); lastSpawn.current = 0; setPhase("playing"); sfx.charge(); return; }
    sfx.tick();
    const t = window.setTimeout(() => setCount((c) => c - 1), 700);
    return () => window.clearTimeout(t);
  }, [phase, count]);

  const end = useCallback(() => {
    setPhase("done");
    setTargets([]);
    const r = finishAim(scoreRef.current);
    setResult(r);
    if (r.reward > 0) sfx.win(); else sfx.lose();
  }, [finishAim]);

  // Game loop: timer, spawning and expiry.
  useEffect(() => {
    if (phase !== "playing") return;
    const loop = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - start.current;
      if (elapsed >= AIM_DURATION_MS) { window.clearInterval(loop); setLeft(0); end(); return; }
      setLeft(AIM_DURATION_MS - elapsed);
      const d = ramp(elapsed / AIM_DURATION_MS);
      setTargets((list) => {
        const alive = list.filter((t) => now - t.born < t.life);
        if (alive.length < list.length) setCombo(0);
        if (alive.length < d.max && now - lastSpawn.current > d.gap) {
          lastSpawn.current = now;
          const gold = Math.random() < GOLD_SHARE;
          alive.push({ id: nextId.current++, x: 8 + Math.random() * 84, y: 10 + Math.random() * 80, size: gold ? d.size * 0.62 : d.size, gold, born: now, life: gold ? d.life * 0.8 : d.life });
        }
        return alive;
      });
    }, 40);
    return () => window.clearInterval(loop);
  }, [phase, end]);

  const hit = (t: Target, e: React.PointerEvent) => {
    e.stopPropagation();
    const pts = t.gold ? AIM_POINTS.gold : AIM_POINTS.normal;
    scoreRef.current += pts;
    setScore(scoreRef.current);
    setHits((h) => h + 1);
    setShots((s) => s + 1);
    setCombo((c) => { const n = c + 1; setBestCombo((b) => Math.max(b, n)); return n; });
    setTargets((list) => list.filter((x) => x.id !== t.id));
    setPops((p) => [...p.slice(-6), { id: t.id, x: t.x, y: t.y, text: `+${pts}`, gold: t.gold }]);
    if (t.gold) sfx.coin(); else sfx.tick();
  };
  const miss = () => { if (phase !== "playing") return; setShots((s) => s + 1); setCombo(0); };

  const accuracy = shots ? Math.round((hits / shots) * 100) : 0;
  const secs = Math.ceil(left / 1000);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#11131a]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/[.07] px-4 py-3 text-sm">
          <span className="flex items-center gap-1.5 font-black tabular-nums"><Timer size={15} className="text-[#ffa31a]" />{secs}{tx(" s")}</span>
          <span className="font-black tabular-nums">{tx("Score")} <span className="text-[#ffa31a]">{score}</span></span>
          <span className="tabular-nums text-white/55">{tx("Accuracy")} {accuracy}%</span>
          <span className="tabular-nums text-white/55">{tx("Combo")} ×{combo}</span>
          <div className="ml-auto h-1.5 w-32 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#ffa31a] transition-[width] duration-100" style={{ width: `${(left / AIM_DURATION_MS) * 100}%` }} /></div>
        </div>
        <div
          className="relative aspect-[4/5] touch-none select-none sm:aspect-[16/10]"
          style={{ backgroundImage: "radial-gradient(circle at 50% 40%, rgba(255,163,26,.08), transparent 60%), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)", backgroundSize: "100% 100%, 40px 40px, 40px 40px", cursor: phase === "playing" ? "crosshair" : "default" }}
          onPointerDown={miss}
        >
          <AnimatePresence>
            {targets.map((t) => (
              <motion.button
                key={t.id}
                type="button"
                aria-label={t.gold ? tx("Gold target, 3 points") : tx("Target, 1 point")}
                initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.12 }}
                onPointerDown={(e) => hit(t, e)}
                className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                style={{ left: `${t.x}%`, top: `${t.y}%`, width: t.size, height: t.size, cursor: "crosshair",
                  background: t.gold ? "radial-gradient(circle, #fff6d5 0 18%, #f6d477 19% 42%, #b8892a 43% 60%, #f6d477 61% 100%)" : "radial-gradient(circle, #fff 0 16%, #ffa31a 17% 40%, #1a1206 41% 56%, #ffa31a 57% 100%)",
                  boxShadow: t.gold ? "0 0 24px rgba(246,212,119,.7)" : "0 0 18px rgba(255,163,26,.45)" }}
              />
            ))}
            {pops.map((p) => (
              <motion.span key={`pop-${p.id}`} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -36 }} transition={{ duration: 0.6 }} onAnimationComplete={() => setPops((list) => list.filter((x) => x.id !== p.id))} className={`pointer-events-none absolute -translate-x-1/2 text-lg font-black ${p.gold ? "text-[#f6d477]" : "text-white"}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.text}</motion.span>
            ))}
          </AnimatePresence>

          {phase === "countdown" && <div className="absolute inset-0 grid place-items-center"><motion.span key={count} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display text-8xl font-black text-[#ffa31a]">{count || tx("Go!")}</motion.span></div>}

          {phase === "idle" && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center">
              <div className="max-w-sm">
                <Crosshair size={44} className="mx-auto text-[#ffa31a]" />
                <h2 className="display mt-2 text-4xl font-black">{tx("Target rush")}</h2>
                <p className="mt-2 text-white/60">{tx("Hit as many targets as you can in 30 seconds. Gold targets are smaller and worth 3 points.")}</p>
                <button type="button" disabled={!hydrated} onClick={begin} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#ffa31a] px-7 py-3 text-lg font-black text-[#1a1206] shadow-[0_0_30px_rgba(255,163,26,.35)] transition hover:bg-[#ffb84d] disabled:opacity-50"><Play size={19} />{tx("Play — free")}</button>
              </div>
            </div>
          )}

          {phase === "done" && result && (
            <div className="absolute inset-0 grid place-items-center bg-[#0d0e14]/80 p-6 text-center backdrop-blur-sm">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-sm">
                <p className="text-xs font-black uppercase tracking-[.2em] text-white/50">{tx("Round over")}</p>
                <div className="display text-7xl font-black text-[#ffa31a]">{score}</div>
                <p className="text-white/60">{tx("{0} hits · {1}% accuracy · best combo ×{2}", [hits, accuracy, bestCombo])}</p>
                {result.best && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f6d477]/15 px-3 py-1 text-sm font-bold text-[#f6d477]"><Trophy size={14} />{tx("New personal best!")}</p>}
                <p className="mt-3 text-lg font-bold">
                  {result.rewarded
                    ? result.reward > 0 ? tx("+{0} demo balance", [formatMoney(result.reward)]) : tx("No reward this time: reach {0} points for the first one.", [aimTiers[aimTiers.length - 1].min])
                    : tx("Rewarded rounds used up for today — playing for your best score.")}
                </p>
                {result.rewarded && <p className="text-sm text-white/45">{tx("{0} rewarded rounds left today", [result.runsLeft])}</p>}
                <button type="button" onClick={begin} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#ffa31a] px-6 py-3 font-black text-[#1a1206] hover:bg-[#ffb84d]"><RotateCcw size={17} />{tx("Play again")}</button>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h3 className="font-black">{tx("Rewards per round")}</h3>
          <p className="mb-3 text-sm text-white/50">{tx("Fixed by score — no luck involved. The first {0} rounds each day pay out.", [AIM_REWARDED_RUNS])}</p>
          <table className="w-full text-sm">
            <tbody>
              {[...aimTiers].reverse().map((t) => (
                <tr key={t.min} className={`border-t border-white/[.06] ${score >= t.min && phase !== "idle" ? "text-[#ffa31a]" : ""}`}>
                  <td className="py-2">{tx("{0}+ points", [t.min])}</td>
                  <td className="py-2 text-right font-bold tabular-nums">{formatMoney(t.reward)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#171923] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Personal best")}</div><div className="text-2xl font-black tabular-nums">{hydrated ? aim.best : "—"}</div></div>
          <div className="rounded-xl border border-white/10 bg-[#171923] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Paid rounds left")}</div><div className="text-2xl font-black tabular-nums">{hydrated ? `${runsLeft}/${AIM_REWARDED_RUNS}` : "—"}</div></div>
        </div>
        <p className="px-1 text-xs text-white/40">{tx("Free to play, no entry cost. Rewards are demo balance with no real value. With an account, your best score appears in the player ranking.")}</p>
      </aside>
    </div>
  );
}
