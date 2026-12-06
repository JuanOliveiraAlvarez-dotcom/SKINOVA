"use client";

import { useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Zap } from "lucide-react";
import { sfx } from "@/components/fx";
import { formatMoney } from "@/lib/economy";
import { UPGRADE_BOOST_ZONE, UPGRADE_DEFUSE_AT, UPGRADE_DEFUSE_ZONE, UPGRADE_SPIN_MS, UPGRADE_STREAK_SPIN_MS, inWinZone, type ClimbItem, type UpgradeOutcome } from "@/lib/trade";
import type { Skin } from "@/types/catalog";
import type { Wear } from "@/lib/wear";
import { skinById } from "@/components/demo-store";
import { useT } from "@/components/i18n";

export const WIN = "#3fd18c";
export const BOOST = "#4e9dff";
export const DEFUSE = "#ffd23f";

/** Original defuse-kit illustration: a padded pouch with a wire cutter and a blinking LED. */
export function DefuseKit({ className = "h-24 w-24", blink = true }: { className?: string; blink?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="dk-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4f3a" /><stop offset="1" stopColor="#2a2d20" /></linearGradient>
        <linearGradient id="dk-tape" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffd23f" /><stop offset="1" stopColor="#e0a800" /></linearGradient>
      </defs>
      <rect x="18" y="30" width="84" height="62" rx="12" fill="url(#dk-body)" stroke="#11130c" strokeWidth="3" />
      <rect x="18" y="52" width="84" height="12" fill="url(#dk-tape)" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${22 + i * 12} 52 l8 12`} stroke="#1a1a10" strokeWidth="4" />)}
      <rect x="30" y="38" width="22" height="8" rx="3" fill="#1b1d14" />
      <rect x="68" y="72" width="26" height="12" rx="3" fill="#1b1d14" />
      <path d="M48 30 C 48 14, 72 14, 72 30" fill="none" stroke="#2a2d20" strokeWidth="6" strokeLinecap="round" />
      <path d="M26 92 q 10 14 26 4" fill="none" stroke="#ff4d4d" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 92 q 14 18 34 6" fill="none" stroke="#4e9dff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="86" cy="42" r="5" fill={WIN} className={blink ? "dk-led" : undefined} />
      <path d="M78 96 l14 14 M92 96 l-14 14" stroke="#c9ced6" strokeWidth="5" strokeLinecap="round" />
      <circle cx="85" cy="103" r="3" fill="#7d8aa8" />
    </svg>
  );
}

/** step -1: the main spin · step ≥ 0: automatic Defuse streak spin number `step` (positions in `streak`). */
export type WheelSpin = { chance: number; roll: number; outcome: UpgradeOutcome; target: Skin; targetWear?: Wear | null; targetValue?: number; streakChances: number[]; streakItems: ClimbItem[]; prize: ClimbItem | null; boosted: boolean; defuseAmount: number; done: boolean; revealId: string; inputValue: number; streak: number[]; step: number };

const R = 128;
const C = 2 * Math.PI * R;
/** SVG arc for a share of the ring in % starting at `from` %. */
const arc = (from: number, size: number) => ({ strokeDasharray: `${(Math.max(0, size) / 100) * C} ${C}`, strokeDashoffset: `${-(from / 100) * C}` });
/** Same as `arc` for a ring of another radius. */
const arcAt = (r: number, from: number, size: number) => { const c = 2 * Math.PI * r; return { strokeDasharray: `${(size / 100) * c} ${c}`, strokeDashoffset: `${-(from / 100) * c}` }; };

const mainAngle = (s: WheelSpin) => 360 * 5 + (s.roll / 100) * 360;
const streakAngle = (s: WheelSpin, i: number) => 360 * (5 + 2 * (i + 1)) + (s.streak[i] / 100) * 360;
const finalAngle = (s: WheelSpin) => (s.streak.length ? streakAngle(s, s.streak.length - 1) : mainAngle(s));

/**
 * The upgrade wheel: green win zone centred on 12 o'clock, the blue Boost zone right after it and a small
 * striped Defuse zone fixed at 6 o'clock. The needle's final angle is the roll (0–100 → 0–360°), so where it
 * stops is the result. Landing on Defuse switches the wheel to automatic 50 % spins until the first miss.
 */
export function UpgradeWheel({ chance, target, spin, onDone }: { chance: number; target: Skin | null; spin: WheelSpin | null; onDone: () => void }) {
  const tx = useT();
  const reduce = useReducedMotion();
  const streakView = !!spin && spin.outcome === "defuse" && (spin.step >= 0 || spin.done);
  const climbStep = spin ? (spin.done ? spin.streak.length - 1 : spin.step) : -1;
  const shown = streakView ? spin!.streakChances[Math.max(0, climbStep)] ?? 50 : spin ? spin.chance : chance;
  const angle = !spin ? 0 : spin.done ? finalAngle(spin) : spin.step < 0 ? mainAngle(spin) : streakAngle(spin, spin.step);
  const from = !spin || spin.done ? angle : spin.step < 0 ? 0 : spin.step === 0 ? mainAngle(spin) : streakAngle(spin, spin.step - 1);
  const lastTick = useRef(-1);
  const outcome = spin?.done ? spin.outcome : null;
  const ringColor = streakView ? DEFUSE : outcome === "win" ? WIN : outcome === "boost" ? BOOST : outcome === "lose" ? "#ff4d4d" : "#ffa31a";
  const lastPos = spin && streakView && spin.step >= 0 && !spin.done ? spin.streak[spin.step - 1] : undefined;
  // Item being aimed at (while climbing) or kept (at the end).
  const aim = spin && streakView ? (spin.done ? spin.prize : spin.streakItems[Math.max(0, spin.step)] ?? null) : null;
  const aimSkin = aim ? skinById.get(aim.skinId) : undefined;
  const winsSoFar = spin && streakView ? spin.streak.slice(0, spin.done ? spin.streak.length : Math.max(0, spin.step)).filter((p, i) => inWinZone(p, spin.streakChances[i])).length : 0;
  const d0 = UPGRADE_DEFUSE_AT - UPGRADE_DEFUSE_ZONE / 2;
  return (
    <div className={`relative mx-auto aspect-square w-full max-w-[320px] ${outcome === "lose" ? "gold-shake" : ""}`}>
      {/* glow */}
      <div className="pointer-events-none absolute inset-6 rounded-full blur-3xl transition-colors duration-500" style={{ background: `${ringColor}${outcome || streakView ? "55" : "22"}` }} />
      <svg viewBox="0 0 300 300" className="relative h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <pattern id="defuse-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={DEFUSE} />
            <rect width="3.5" height="8" fill="#1a1608" />
          </pattern>
        </defs>
        <circle cx="150" cy="150" r={R + 16} fill="#0d0e14" stroke="rgba(255,255,255,.06)" strokeWidth="2" />
        <circle cx="150" cy="150" r={R} fill="none" stroke="#1d1f2b" strokeWidth="20" />
        {Array.from({ length: 50 }, (_, i) => {
          const a = (i / 50) * Math.PI * 2;
          return <line key={i} x1={150 + Math.cos(a) * (R + 13)} y1={150 + Math.sin(a) * (R + 13)} x2={150 + Math.cos(a) * (R + (i % 5 ? 9 : 5))} y2={150 + Math.sin(a) * (R + (i % 5 ? 9 : 5))} stroke="rgba(255,255,255,.18)" strokeWidth={i % 5 ? 1 : 2} />;
        })}
        {streakView ? (
          <>
            {/* Defuse streak: 50 % win zone centred on 12 o'clock */}
            <motion.circle cx="150" cy="150" r={R} fill="none" stroke={DEFUSE} strokeWidth="20" initial={false} animate={arc(100 - shown / 2, shown / 2)} transition={{ duration: 0.4 }} style={{ filter: `drop-shadow(0 0 6px ${DEFUSE})` }} />
            <motion.circle cx="150" cy="150" r={R} fill="none" stroke={DEFUSE} strokeWidth="20" initial={false} animate={arc(0, shown / 2)} transition={{ duration: 0.4 }} style={{ filter: `drop-shadow(0 0 6px ${DEFUSE})` }} />
          </>
        ) : (
          <>
            {shown > 0 && (
              <>
                <motion.circle cx="150" cy="150" r={R} fill="none" stroke={WIN} strokeWidth="20" initial={false} animate={arc(100 - shown / 2, shown / 2)} transition={{ duration: 0.4 }} style={{ filter: `drop-shadow(0 0 6px ${WIN})` }} />
                <motion.circle cx="150" cy="150" r={R} fill="none" stroke={WIN} strokeWidth="20" initial={false} animate={arc(0, shown / 2)} transition={{ duration: 0.4 }} style={{ filter: `drop-shadow(0 0 6px ${WIN})` }} />
                <motion.circle cx="150" cy="150" r={R} fill="none" stroke={BOOST} strokeWidth="20" initial={false} animate={arc(shown / 2, UPGRADE_BOOST_ZONE)} transition={{ duration: 0.4 }} />
              </>
            )}
            {/* Defuse zone: fixed, striped, at 6 o'clock */}
            <circle cx="150" cy="150" r={R} fill="none" stroke="url(#defuse-stripes)" strokeWidth="24" style={{ ...arc(d0, UPGRADE_DEFUSE_ZONE), filter: `drop-shadow(0 0 5px ${DEFUSE})` }} />
            <circle cx="150" cy="150" r={R + 13} fill="none" stroke={DEFUSE} strokeWidth="2" style={arcAt(R + 13, d0, UPGRADE_DEFUSE_ZONE)} />
            <circle cx="150" cy="150" r={R - 13} fill="none" stroke={DEFUSE} strokeWidth="2" style={arcAt(R - 13, d0, UPGRADE_DEFUSE_ZONE)} />
          </>
        )}
        {lastPos !== undefined && (
          // marker where the previous streak spin stopped
          <circle cx={150 + Math.cos((lastPos / 100) * Math.PI * 2) * R} cy={150 + Math.sin((lastPos / 100) * Math.PI * 2) * R} r="4" fill="#fff" />
        )}
        <circle cx="150" cy="150" r={R - 16} fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />
      </svg>

      {/* defuse badge under the zone */}
      {!streakView && (
        <div className="pointer-events-none absolute left-1/2 top-[81.5%] flex -translate-x-1/2 flex-col items-center" title={tx("Defuse zone")}>
          <DefuseKit className="h-6 w-6 drop-shadow-[0_0_6px_rgba(255,210,63,.6)]" blink={false} />
        </div>
      )}

      {/* needle */}
      <motion.div
        key={spin ? `${spin.roll}-${spin.step}-${spin.done ? "end" : "run"}` : "idle"}
        className="absolute inset-0"
        initial={{ rotate: from }}
        animate={{ rotate: angle }}
        transition={{
          duration: !spin || spin.done ? 0 : reduce ? 0.3 : (spin.step < 0 ? UPGRADE_SPIN_MS : UPGRADE_STREAK_SPIN_MS) / 1000,
          delay: spin && !spin.done && spin.step >= 0 ? (spin.step === 0 ? 1 : 0.45) : 0,
          ease: [0.12, 0.75, 0.18, 1]
        }}
        onUpdate={(l) => {
          const deg = Number(String(l.rotate ?? 0).replace("deg", ""));
          const t = Math.floor(deg / 18);
          if (t !== lastTick.current) { lastTick.current = t; sfx.tick(); }
        }}
        onAnimationComplete={() => spin && !spin.done && onDone()}
      >
        <div className="absolute left-1/2 top-[3%] h-[17%] w-0 -translate-x-1/2">
          <div className="absolute left-1/2 top-0 h-0 w-0 -translate-x-1/2 border-x-[9px] border-t-[18px] border-x-transparent border-t-white drop-shadow-[0_0_8px_rgba(255,255,255,.9)]" />
          <div className="absolute left-1/2 top-4 h-[calc(100%-1rem)] w-[3px] -translate-x-1/2 rounded-full bg-gradient-to-b from-white to-white/0" />
        </div>
      </motion.div>

      {/* center */}
      <div className="absolute inset-[18%] grid place-items-center rounded-full border border-white/[.06] bg-[radial-gradient(circle_at_50%_35%,#1d2030,#0d0e14_70%)] text-center">
        <AnimatePresence mode="wait">
          {streakView ? (
            <motion.div key="defuse" initial={{ y: -40, opacity: 0, rotate: -12 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="flex flex-col items-center">
              {aimSkin ? (
                // eslint-disable-next-line @next/next/no-img-element -- local item render
                <img key={aim!.skinId + aim!.wear} src={aimSkin.image} alt="" className="h-14 w-24 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,.7)]" />
              ) : <DefuseKit className="h-14 w-14 opacity-60" blink={false} />}
              <div className="text-[10px] font-black uppercase tracking-wider" style={{ color: DEFUSE }}>{spin!.done ? (aim ? tx("Kept") : tx("Auto upgrade missed")) : spin!.step <= 0 ? tx("Defuse · auto upgrade") : tx("Climb {0} · {1}%", [spin!.step, shown])}</div>
              {aim && <div className="text-xl font-black tabular-nums">{formatMoney(aim.value)}{aim.wear && <span className="ml-1 text-[10px] text-white/50">{aim.wear}</span>}</div>}
              <div className="max-w-[150px] truncate text-[10px] font-bold uppercase tracking-wider text-white/50">{aimSkin ? `${aimSkin.weapon} | ${aimSkin.name}` : ""}{!spin!.done && winsSoFar > 0 ? tx(" · {0} up", [winsSoFar]) : ""}</div>
            </motion.div>
          ) : outcome === "boost" ? (
            <motion.div key="boost" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }} className="flex flex-col items-center">
              <Zap size={44} className="fill-[#4e9dff] text-[#4e9dff] drop-shadow-[0_0_14px_#4e9dff]" />
              <div className="text-xs font-black uppercase tracking-wider" style={{ color: BOOST }}>{tx("Boost")}</div>
              <div className="text-lg font-black">{tx("×1.2 next")}</div>
            </motion.div>
          ) : (
            <motion.div key={outcome === "win" ? "win" : "idle"} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: outcome === "win" ? [1, 1.12, 1] : 1, opacity: 1 }} className="flex flex-col items-center px-2">
              {target ? (
                // eslint-disable-next-line @next/next/no-img-element -- local item render
                <img src={target.image} alt="" className={`h-16 w-24 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,.7)] ${outcome === "lose" ? "opacity-30 grayscale" : ""}`} />
              ) : <div className="h-16 w-24 rounded-lg border border-dashed border-white/10" />}
              <div className="text-3xl font-black tabular-nums" style={{ color: outcome === "win" ? WIN : undefined }}>{shown.toFixed(2)}%</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/45">{outcome === "win" ? tx("Upgraded!") : outcome === "lose" ? tx("Missed") : spin ? tx("Rolling…") : spin === null && chance > 0 ? tx("win chance") : tx("pick a target")}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
