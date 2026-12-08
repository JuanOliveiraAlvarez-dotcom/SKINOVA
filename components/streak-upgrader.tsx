"use client";

// Streak upgrader: pick one item and a multiplier, then climb. Each hit swaps your item for one worth about
// ×mult; every 2 hits earn a defuse kit (max 3) that saves your streak on a miss. Cash out between spins.
// Every spin is decided by the store before the needle moves; the animation only shows it.
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronsUp, FastForward, Flame, HandCoins, Info, Play, RotateCcw, Square } from "lucide-react";
import { skinById, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { rarityColor } from "@/components/price";
import { DefuseKit, DEFUSE, WIN } from "@/components/upgrade-wheel";
import { formatMoney, itemValue } from "@/lib/economy";
import { STREAK_FAST_MS, STREAK_KIT_EVERY, STREAK_MAX_KITS, STREAK_MAX_WINS, STREAK_MULTS, STREAK_RTP, STREAK_SPIN_MS, spinChance, streakTarget, withKits, type StreakMult, type StreakSpin } from "@/lib/streak";
import type { ClimbItem } from "@/lib/trade";
import { useT } from "@/components/i18n";

const weaponOf = (id: string) => skinById.get(id)?.weapon;
const LOSE = "#ff4d4d";

function ItemFace({ item, label, color, dim }: { item: ClimbItem | null; label: string; color: string; dim?: boolean }) {
  const skin = item ? skinById.get(item.skinId) : undefined;
  return (
    <div className="relative flex min-h-[190px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/[.07] p-3 text-center" style={{ background: `radial-gradient(80% 60% at 50% 40%, ${skin ? rarityColor(skin) : color}2a, transparent 70%), linear-gradient(180deg,#161823,#0f1017)` }}>
      <span className="absolute left-3 top-2 text-[10px] font-black uppercase tracking-[.2em]" style={{ color }}>{label}</span>
      <AnimatePresence mode="wait">
        {skin && item ? (
          <motion.div key={`${item.skinId}|${item.wear}`} initial={{ scale: 0.6, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: dim ? 0.35 : 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
            <img src={skin.image} alt="" className={`h-20 w-36 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,.7)] ${dim ? "grayscale" : ""}`} />
            <div className="mt-1 max-w-[200px] truncate text-xs font-semibold text-white/55">{skin.weapon}</div>
            <div className="max-w-[200px] truncate text-sm font-bold">{skin.name}{item.wear && <span className="ml-1 rounded bg-white/10 px-1 text-[10px] text-white/60">{item.wear}</span>}</div>
            <div className="mt-1 text-xl font-black tabular-nums text-[#ffa31a]">{formatMoney(item.value)}</div>
          </motion.div>
        ) : <div className="h-24 w-24 rounded-2xl border border-dashed border-white/15" />}
      </AnimatePresence>
    </div>
  );
}

function Kits({ kits, toKit }: { kits: number; toKit: number }) {
  const tx = useT();
  return (
    <div className="flex items-center gap-3 rounded-xl border px-3 py-2" style={{ borderColor: `${DEFUSE}40`, background: `${DEFUSE}0d` }}>
      <div className="flex gap-1">
        {Array.from({ length: STREAK_MAX_KITS }, (_, i) => (
          <motion.div key={i} initial={false} animate={{ scale: i < kits ? 1 : 0.85, opacity: i < kits ? 1 : 0.25 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
            <DefuseKit className="h-9 w-9" blink={i < kits} />
          </motion.div>
        ))}
      </div>
      <div className="text-xs">
        <div className="font-black" style={{ color: DEFUSE }}>{tx("Defuse kits: {0}/{1}", [kits, STREAK_MAX_KITS])}</div>
        <div className="text-white/50">{kits >= STREAK_MAX_KITS ? tx("Full — hits don't add more") : tx("Next kit in {0} hit(s)", [toKit])}</div>
      </div>
    </div>
  );
}

export function StreakUpgrader() {
  const tx = useT();
  const { state, hydrated, streakStart, streakSpin, streakCashOut } = useDemo();
  const run = hydrated ? state.streakRun ?? null : null;
  const [pick, setPick] = useState<string | null>(null);
  const [mult, setMult] = useState<StreakMult>(2);
  const [fast, setFast] = useState(false);
  const [auto, setAuto] = useState(false);
  const [rot, setRot] = useState(0);
  const [anim, setAnim] = useState<{ spin: StreakSpin; ms: number } | null>(null);
  const [last, setLast] = useState<StreakSpin | null>(null);
  const [ended, setEnded] = useState<{ kind: "lost" | "cashed"; item: ClimbItem; wins: number; start: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trail, setTrail] = useState<ClimbItem[]>([]);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const owned = useMemo(() => state.inventory.map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId, i.wear) })).filter((i) => i.skin).sort((a, b) => b.value - a.value), [state.inventory]);
  const picked = owned.find((i) => i.uid === pick) ?? null;
  const pickedItem: ClimbItem | null = picked ? { skinId: picked.skinId, wear: picked.wear ?? null, value: picked.value } : null;

  // What the stage shows: the spin in flight, else the run, else the chosen item.
  const cur = anim ? anim.spin.from : run ? run.item : pickedItem;
  const m = run ? run.mult : mult;
  const maxed = !!run && run.wins >= STREAK_MAX_WINS;
  const target = anim ? anim.spin.target : cur && !maxed ? streakTarget(cur, m, weaponOf) : null;
  const chance = anim ? anim.spin.chance : cur && target ? spinChance(cur, target, m) : 0;
  const kits = run ? run.kits : 0;
  const spinning = !!anim;
  const lastOutcome = !spinning ? last?.outcome : undefined;

  const start = () => {
    setError(null);
    if (!pick) return;
    const r = streakStart(pick, mult);
    if ("error" in r) { setError(tx(r.error)); return; }
    setPick(null); setEnded(null); setLast(null); setTrail([r.run.item]);
    sfx.click();
  };

  const spin = () => {
    if (spinning || !run) return;
    setError(null);
    const ms = fast ? STREAK_FAST_MS : STREAK_SPIN_MS;
    const r = streakSpin(ms);
    if ("error" in r) { setError(tx(r.error)); setAuto(false); return; }
    // The needle ends exactly at the roll: 0 % at 12 o'clock, clockwise; the win zone covers [0, chance).
    setRot((p) => p - (p % 360) + 360 * (fast ? 2 : 5) + (r.roll / 100) * 360);
    setAnim({ spin: r, ms });
    sfx.charge();
    timer.current = window.setTimeout(() => {
      setAnim(null);
      setLast(r);
      if (r.outcome === "win") { setTrail((t) => [...t, r.target]); sfx.win(); if (r.kitEarned) sfx.coin(); if (r.target.value >= (run.startValue * 10)) confetti(); }
      else if (r.outcome === "saved") sfx.reveal(2);
      else { sfx.lose(); setAuto(false); setEnded({ kind: "lost", item: r.from, wins: run.wins, start: run.startValue }); }
    }, ms + 150);
  };

  // Auto: keep spinning after each result until the streak ends or you stop it.
  useEffect(() => {
    if (!auto || spinning || !run) return;
    const t = window.setTimeout(spin, fast ? 250 : 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- spin reads the latest run each time
  }, [auto, spinning, run?.spins, fast]);

  const cashOut = () => {
    if (!run || spinning) return;
    const item = run.item;
    const r = streakCashOut();
    if ("error" in r) { setError(tx(r.error)); return; }
    setAuto(false);
    setEnded({ kind: "cashed", item, wins: run.wins, start: run.startValue });
    if (item.value > run.startValue) { sfx.win(); confetti(); }
  };

  const ringColor = lastOutcome === "win" ? WIN : lastOutcome === "saved" ? DEFUSE : lastOutcome === "lost" ? LOSE : "#ffa31a";
  const R = 128, C = 2 * Math.PI * R;
  const ratio = cur && target ? target.value / cur.value : m;

  if (!hydrated) return <p className="text-white/50">{tx("Loading…")}</p>;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
        <ItemFace item={cur} label={run ? tx("Your item") : tx("Stake")} color="#ffa31a" dim={lastOutcome === "lost" && !run} />

        {/* wheel */}
        <div className="flex flex-col items-center gap-3">
          <div className={`relative aspect-square w-full max-w-[300px] ${lastOutcome === "lost" && !spinning ? "gold-shake" : ""}`}>
            <div className="pointer-events-none absolute inset-6 rounded-full blur-3xl transition-colors duration-500" style={{ background: `${ringColor}40` }} />
            <svg viewBox="0 0 300 300" className="relative h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="150" cy="150" r={R + 16} fill="#0d0e14" stroke="rgba(255,255,255,.06)" strokeWidth="2" />
              <circle cx="150" cy="150" r={R} fill="none" stroke="#1d1f2b" strokeWidth="22" />
              {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return <line key={i} x1={150 + Math.cos(a) * (R + 14)} y1={150 + Math.sin(a) * (R + 14)} x2={150 + Math.cos(a) * (R + (i % 5 ? 10 : 6))} y2={150 + Math.sin(a) * (R + (i % 5 ? 10 : 6))} stroke="rgba(255,255,255,.18)" strokeWidth={i % 5 ? 1 : 2} />; })}
              {chance > 0 && <motion.circle cx="150" cy="150" r={R} fill="none" stroke="#f4f6fb" strokeWidth="22" initial={false} animate={{ strokeDasharray: `${(chance / 100) * C} ${C}` }} transition={{ duration: 0.4 }} style={{ filter: "drop-shadow(0 0 8px rgba(255,255,255,.55))" }} />}
              {chance > 0 && kits > 0 && <motion.circle cx="150" cy="150" r={R - 16} fill="none" stroke={DEFUSE} strokeWidth="3" strokeDasharray="4 5" initial={false} animate={{ opacity: 0.8 }} />}
            </svg>
            {/* needle */}
            <div className="absolute inset-0" style={{ transform: `rotate(${rot}deg)`, transition: spinning ? `transform ${anim!.ms}ms cubic-bezier(.12,.75,.12,1)` : "none" }}>
              <div className="absolute left-1/2 top-[1.5%] -translate-x-1/2">
                <div className="h-0 w-0 border-x-[10px] border-t-[20px] border-x-transparent border-t-[#ffd23f] drop-shadow-[0_0_10px_rgba(255,210,63,.95)]" />
              </div>
            </div>
            {/* centre */}
            <div className="absolute inset-[19%] grid place-items-center rounded-full border border-white/[.06] bg-[radial-gradient(circle_at_50%_35%,#1d2030,#0d0e14_70%)] text-center">
              <AnimatePresence mode="wait">
                {lastOutcome === "saved" ? (
                  <motion.div key={`saved-${last?.roll}`} initial={{ scale: 0.3, opacity: 0, rotate: -15 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 12 }} className="flex flex-col items-center">
                    <DefuseKit className="h-14 w-14" />
                    <div className="display text-xl font-black" style={{ color: DEFUSE }}>{tx("Defuse kit!")}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/50">{tx("Streak saved")}</div>
                  </motion.div>
                ) : (
                  <motion.div key={`s-${run?.wins ?? 0}-${lastOutcome ?? ""}`} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: lastOutcome === "win" ? [1.25, 1] : 1, opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
                    <div className="text-[10px] font-black uppercase tracking-[.25em] text-white/45">{tx("Streak")}</div>
                    <div className="display text-5xl font-black tabular-nums" style={{ color: lastOutcome === "lost" && !run ? LOSE : WIN }}><ChevronsUp className="mr-1 inline" size={26} />{run?.wins ?? ended?.wins ?? 0}×</div>
                    <div className="text-sm font-black tabular-nums text-white/80">{chance > 0 ? `${chance.toFixed(2)}%` : "—"}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{spinning ? tx("Rolling…") : tx("per spin")}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {run && <Kits kits={run.kits} toKit={run.toKit} />}

          {run ? (
            <div className="flex w-full max-w-[340px] flex-col gap-2">
              <button type="button" onClick={() => (auto ? setAuto(false) : spin())} disabled={spinning && !auto || !target} className="flex items-center justify-center gap-2 rounded-xl bg-[#ffa31a] py-3.5 text-lg font-black text-[#1a1206] shadow-[0_0_30px_rgba(255,163,26,.35)] transition hover:bg-[#ffb84d] disabled:opacity-40">
                {auto ? <><Square size={18} />{tx("Stop auto")}</> : <><Play size={18} />{tx("Spin ×{0}", [m])}</>}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={cashOut} disabled={spinning} className="flex items-center justify-center gap-1.5 rounded-xl border border-[#3fd18c]/50 bg-[#3fd18c]/10 py-2.5 text-sm font-black text-[#3fd18c] hover:bg-[#3fd18c]/20 disabled:opacity-40"><HandCoins size={16} />{tx("Cash out {0}", [formatMoney(run.item.value)])}</button>
                <button type="button" onClick={() => setAuto(!auto)} disabled={!target} aria-pressed={auto} className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-black ${auto ? "border-[#ffa31a] bg-[#ffa31a]/15 text-[#ffa31a]" : "border-white/15 text-white/70 hover:border-white/30"}`}><Flame size={16} />{tx("Auto")}</button>
              </div>
              <label className="flex items-center justify-center gap-2 text-xs text-white/55"><input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} className="accent-[#ffa31a]" /><FastForward size={13} />{tx("Skip animation")}</label>
              {!target && <p className="text-center text-xs text-[#ffd23f]">{maxed ? tx("Top of the streak reached — cash out.") : tx("No pricier item left to aim at — cash out.")}</p>}
            </div>
          ) : (
            <div className="flex w-full max-w-[340px] flex-col gap-2">
              <div className="grid grid-cols-5 gap-1">
                {STREAK_MULTS.map((x) => (
                  <button key={x} type="button" aria-pressed={mult === x} onClick={() => setMult(x)} className={`rounded-lg border py-2 text-sm font-black tabular-nums ${mult === x ? "border-[#ffa31a] bg-[#ffa31a]/15 text-[#ffa31a]" : "border-white/10 text-white/65 hover:border-white/30"}`}>×{x}</button>
                ))}
              </div>
              <button type="button" onClick={start} disabled={!pick || !target} className="flex items-center justify-center gap-2 rounded-xl bg-[#ffa31a] py-3.5 text-lg font-black text-[#1a1206] hover:bg-[#ffb84d] disabled:opacity-40"><Flame size={18} />{tx("Start streak")}</button>
              {pick && !target && <p className="text-center text-xs text-[#ffd23f]">{tx("No item in the catalogue is worth enough for that multiplier.")}</p>}
            </div>
          )}
          {error && <p className="text-sm text-red-300">{error}</p>}
        </div>

        <ItemFace item={target} label={tx("Next ×{0}", [ratio.toFixed(2)])} color={WIN} />
      </div>

      {/* climb trail */}
      {trail.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto rounded-xl border border-white/10 bg-[#171923] p-2">
          {trail.map((it, i) => { const sk = skinById.get(it.skinId); return sk ? (
            <motion.div key={i} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex shrink-0 items-center gap-2">
              {i > 0 && <ChevronsUp size={14} className="rotate-90 text-[#3fd18c]" />}
              <div className="rounded-lg bg-black/30 px-2 py-1 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                <img src={sk.image} alt="" className="mx-auto h-8 w-14 object-contain" />
                <div className="text-[10px] font-black tabular-nums text-[#ffa31a]">{formatMoney(it.value)}</div>
              </div>
            </motion.div>
          ) : null; })}
        </div>
      )}

      {ended && !run && (
        <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4" style={{ borderColor: ended.kind === "cashed" ? `${WIN}60` : `${LOSE}60`, background: ended.kind === "cashed" ? `${WIN}12` : `${LOSE}12` }}>
          <div>
            <div className="font-black" style={{ color: ended.kind === "cashed" ? WIN : LOSE }}>{ended.kind === "cashed" ? tx("Cashed out after a ×{0} streak", [ended.wins]) : tx("Streak over after ×{0} — no kits left", [ended.wins])}</div>
            <div className="text-sm text-white/60">{ended.kind === "cashed" ? tx("{0} added to your collection (you started with {1}).", [formatMoney(ended.item.value), formatMoney(ended.start)]) : tx("The {0} item is gone (you started with {1}).", [formatMoney(ended.item.value), formatMoney(ended.start)])}</div>
          </div>
          <button type="button" onClick={() => { setEnded(null); setLast(null); setTrail([]); }} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-bold hover:border-white/35"><RotateCcw size={14} />{tx("New streak")}</button>
        </motion.div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {!run && (
          <section className="rounded-2xl border border-white/10 bg-[#171923] p-4">
            <h3 className="mb-2 font-black">{tx("Choose the item to stake")}</h3>
            {owned.length === 0 ? <p className="py-6 text-center text-sm text-white/50">{tx("Your collection is empty — open a case first.")}</p> : (
              <div className="grid max-h-[380px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 xl:grid-cols-5">
                {owned.map((i) => (
                  <button key={i.uid} type="button" onClick={() => { setPick(i.uid === pick ? null : i.uid); setEnded(null); setLast(null); setTrail([]); sfx.click(); }} aria-pressed={pick === i.uid} className="rounded-xl border p-1.5 text-left transition hover:-translate-y-0.5" style={{ borderColor: pick === i.uid ? rarityColor(i.skin) : "rgba(255,255,255,.06)", background: `radial-gradient(90% 70% at 50% 30%, ${rarityColor(i.skin)}22, transparent 70%), #12131b` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                    <img src={i.skin.image} alt="" loading="lazy" className="mx-auto h-12 w-full object-contain" />
                    <div className="truncate text-[10px] text-white/55">{i.skin.weapon} | {i.skin.name}</div>
                    <div className="text-xs font-black tabular-nums text-[#ffa31a]">{formatMoney(i.value)}</div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
        <section className={`rounded-2xl border border-white/10 bg-[#171923] p-4 text-sm ${run ? "lg:col-span-2" : ""}`}>
          <h3 className="mb-2 flex items-center gap-2 font-black"><Info size={16} className="text-[#ffa31a]" />{tx("How the streak works")}</h3>
          <ul className="space-y-1.5 text-white/65">
            <li>{tx("Each spin aims at an item worth about ×{0} yours. If the needle stops on the white zone, you swap up and the streak grows.", [m])}</li>
            <li>{tx("Every {0} hits earn a defuse kit (max {1}). If the needle misses and you have a kit, the kit is spent and you keep your item and streak.", [STREAK_KIT_EVERY, STREAK_MAX_KITS])}</li>
            <li>{tx("Cash out between spins to keep the item. A miss with no kits ends the streak and the item is lost. A streak goes up to {0} hits.", [STREAK_MAX_WINS])}</li>
            <li>{tx("The multiplier is fixed for the whole streak, so kits can't be moved between cheap and risky spins.")}</li>
          </ul>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-black/25 p-2"><div className="text-[10px] uppercase tracking-wider text-white/45">{tx("Per spin")}</div><div className="font-black tabular-nums">{chance ? `${chance.toFixed(2)}%` : "—"}</div></div>
            <div className="rounded-lg bg-black/25 p-2"><div className="text-[10px] uppercase tracking-wider text-white/45">{tx("With your kits")}</div><div className="font-black tabular-nums" style={{ color: DEFUSE }}>{chance ? `${withKits(chance, kits).toFixed(1)}%` : "—"}</div></div>
            <div className="rounded-lg bg-black/25 p-2"><div className="text-[10px] uppercase tracking-wider text-white/45">{tx("Max return")}</div><div className="font-black tabular-nums">{Math.round(STREAK_RTP * 100)}%</div></div>
          </div>
          <p className="mt-2 text-xs text-white/40">{tx("Kits are insurance, so the chance per spin is lower than in the classic upgrader: it is set so that no way of playing — not even cashing out at the perfect moment — returns more than {0}% of what you put in. A probability is not a guarantee. Demo items only.", [Math.round(STREAK_RTP * 100)])}</p>
        </section>
      </div>
    </div>
  );
}
