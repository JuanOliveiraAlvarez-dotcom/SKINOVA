"use client";

// Target rush: a free tactical shooting range (original scene and models). Training bots peek from windows,
// doors and cover and shoot back; you have a pistol, a rifle and a precision rifle. The reward — prize-wheel
// spins — depends only on the score, following the table shown before playing: no entry cost, no luck.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import { motion } from "framer-motion";
import { Coins, Crosshair, Heart, Play, RotateCcw, Skull, Sparkles, Trophy } from "lucide-react";
import { useDemo, type AimResult } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { WheelIcon } from "@/components/battle-pass";
import { AIM_COINS_PER_POINT, AIM_DURATION_MS, AIM_HP, AIM_POINTS, AIM_REWARDED_RUNS, aimReward, aimTiers } from "@/lib/aim";
import { formatMoney } from "@/lib/economy";
import { dayKey } from "@/lib/progression";
import { useT } from "@/components/i18n";

// ---------- weapons ----------
type WeaponId = "pistol" | "rifle" | "sniper";
const WEAPONS: Record<WeaponId, { name: string; key: string; mag: number; rate: number; auto: boolean; reload: number; body: number; head: number; spread: number; scopedSpread?: number }> = {
  pistol: { name: "P9 «Viper»", key: "1", mag: 12, rate: 170, auto: false, reload: 1100, body: 50, head: 200, spread: 2 },
  rifle: { name: "R7 «Bastion»", key: "2", mag: 30, rate: 100, auto: true, reload: 2000, body: 34, head: 200, spread: 3 },
  sniper: { name: "X1 «Longshot»", key: "3", mag: 5, rate: 1250, auto: false, reload: 2400, body: 200, head: 200, spread: 48, scopedSpread: 0 }
};
const ORDER: WeaponId[] = ["pistol", "rifle", "sniper"];
const SWITCH_MS = 350;

// ---------- scene (SVG units, 1600 × 900) ----------
type Mode = "rise" | "left" | "right" | "run";
/** clip: lowest visible y, so a bot rising from behind cover never shows below it. */
type Spawn = { x: number; y: number; s: number; mode: Mode; hide: number; layer: 0 | 1 | 2 | 3; clip?: number };
const SPAWNS: Spawn[] = [
  { x: 650, y: 395, s: 0.42, mode: "rise", hide: 100, layer: 0, clip: 470 }, // back window left
  { x: 1030, y: 395, s: 0.42, mode: "rise", hide: 100, layer: 0, clip: 470 }, // back window right
  { x: 850, y: 470, s: 0.45, mode: "right", hide: 75, layer: 0 }, // back doorway
  { x: 440, y: 525, s: 0.5, mode: "run", hide: 1300, layer: 1 }, // runner crossing the plaza
  { x: 300, y: 640, s: 0.7, mode: "right", hide: 95, layer: 2 }, // left building door
  { x: 480, y: 640, s: 0.7, mode: "left", hide: -80, layer: 2 }, // left building corner
  { x: 1250, y: 610, s: 0.7, mode: "rise", hide: 160, layer: 2, clip: 640 }, // behind the big crate
  { x: 1385, y: 650, s: 0.7, mode: "rise", hide: 160, layer: 2, clip: 640 }, // behind the small crate
  { x: 385, y: 900, s: 1, mode: "left", hide: -120, layer: 3 }, // near crate
  { x: 1265, y: 900, s: 1, mode: "right", hide: 130, layer: 3 }, // near barrels
  { x: 800, y: 900, s: 1, mode: "rise", hide: 230, layer: 3, clip: 900 } // behind the sandbags
];
const ENTER_MS = 200;
const FALL_MS = 520;

type Bot = { id: number; spawn: number; born: number; life: number; hp: number; gold: boolean; dead: number | null; fall: number; nextShot: number; flash: number; tag: number };
type Phase = "idle" | "countdown" | "playing" | "done";
type Stats = { score: number; kills: number; heads: number; shots: number; hits: number; combo: number; best: number; taken: number };
type Feed = { id: number; at: number; weapon: WeaponId; head: boolean; gold: boolean; tag: number };
type Pop = { id: number; x: number; y: number; text: string; tone: "gold" | "head" | "body" };
type Mark = { id: number; x: number; y: number };

const freshStats = (): Stats => ({ score: 0, kills: 0, heads: 0, shots: 0, hits: 0, combo: 0, best: 0, taken: 0 });
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
/** Difficulty over the round (0 → 1): more bots at once, shorter peeks, faster and harder return fire. */
const ramp = (p: number) => ({ max: p < 0.25 ? 2 : p < 0.6 ? 3 : 4, gap: 900 - 450 * p, life: 2600 - 900 * p, aim: 1150 - 450 * p, dmg: Math.round(5 + 5 * p), gold: 0.07 });

/** Training bot (original design): tactical gear, robot visor and a BOT plate. Head and body are separate hit zones. */
function BotModel({ bot, firing }: { bot: Bot; firing: boolean }) {
  const g = bot.gold;
  const vest = g ? "#d9b24a" : "#55604a";
  const dark = g ? "#7a5c1c" : "#2c3128";
  const helmet = g ? "#e9c25c" : "#46503d";
  const visor = g ? "#fff6d5" : "#ffa31a";
  return (
    <>
      <g data-part="body">
        <rect x="-22" y="-96" width="17" height="96" rx="5" fill={dark} />
        <rect x="5" y="-96" width="17" height="96" rx="5" fill={dark} />
        <rect x="-26" y="-104" width="52" height="16" rx="4" fill="#23271f" />
        <path d="M-34 -160 Q0 -172 34 -160 L38 -104 L-38 -104 Z" fill={vest} />
        <rect x="-22" y="-150" width="44" height="34" rx="4" fill={dark} opacity=".55" />
        <text x="0" y="-127" textAnchor="middle" fontSize="15" fontWeight="900" fill={visor} fontFamily="sans-serif">BOT</text>
        <text x="0" y="-111" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffffff" opacity=".55" fontFamily="sans-serif">{String(bot.tag).padStart(2, "0")}</text>
        <rect x="-50" y="-158" width="16" height="44" rx="7" fill={vest} />
        <rect x="34" y="-158" width="16" height="44" rx="7" fill={vest} />
        <rect x="-26" y="-170" width="10" height="14" fill={dark} />
        {!g && (
          <g>
            <rect x="-46" y="-128" width="78" height="15" rx="3" fill="#1b1e18" />
            <rect x="-14" y="-118" width="10" height="20" rx="2" fill="#1b1e18" />
            <circle cx="-46" cy="-120" r="6" fill="#0d0f0c" />
          </g>
        )}
      </g>
      <g data-part="head">
        <rect x="-9" y="-172" width="18" height="12" fill={dark} />
        <path d="M-25 -180 Q-25 -212 0 -212 Q25 -212 25 -180 L25 -170 L-25 -170 Z" fill={helmet} />
        <rect x="-21" y="-190" width="42" height="13" rx="6" fill={visor} />
        <rect x="-21" y="-190" width="42" height="4" rx="2" fill="#ffffff" opacity=".35" />
        <rect x="-28" y="-182" width="56" height="5" rx="2.5" fill={dark} />
      </g>
      {firing && <g pointerEvents="none"><circle cx="-54" cy="-120" r="16" fill="#ffd36b" /><circle cx="-54" cy="-120" r="8" fill="#fffbe6" /></g>}
    </>
  );
}

// ---------- first-person weapons (original designs, barrel to the left) ----------
function PistolModel() {
  return (
    <g>
      <rect x="22" y="42" width="160" height="34" rx="6" fill="#2a2f3e" />
      <rect x="26" y="44" width="152" height="6" rx="3" fill="#41485d" />
      {[146, 153, 160, 167].map((x) => <rect key={x} x={x} y="52" width="3" height="18" rx="1.5" fill="#1b1f2a" />)}
      <rect x="14" y="52" width="10" height="16" rx="2" fill="#1b1f2a" />
      <path d="M36 76 L184 76 L184 96 L64 96 Q52 96 48 88 Z" fill="#1c1f29" />
      <rect x="66" y="80" width="70" height="4" rx="2" fill="#ffa31a" />
      <path d="M104 96 Q102 124 126 124 L140 124 L140 116 L128 116 Q114 116 114 96 Z" fill="#1c1f29" />
      <path d="M140 84 L190 84 L210 172 Q212 186 198 188 L160 188 Q146 188 144 174 Z" fill="#1c1f29" />
      <path d="M150 92 Q140 120 150 150 Q166 196 236 190 L240 120 Q214 96 186 92 Z" fill="#14161d" />
    </g>
  );
}
function RifleModel() {
  return (
    <g>
      <rect x="-60" y="56" width="90" height="10" rx="3" fill="#1b1f2a" />
      <rect x="20" y="44" width="150" height="34" rx="5" fill="#3a3f2f" />
      <rect x="24" y="46" width="140" height="6" rx="3" fill="#525a43" />
      {[40, 58, 76, 94].map((x) => <rect key={x} x={x} y="56" width="10" height="14" rx="2" fill="#2a2e22" />)}
      <rect x="120" y="30" width="56" height="14" rx="3" fill="#1b1f2a" />
      <rect x="130" y="24" width="10" height="8" fill="#1b1f2a" />
      <path d="M170 44 L240 44 L240 84 L170 84 Z" fill="#2a2f3e" />
      <path d="M150 78 L184 78 L196 150 L166 154 Z" fill="#2a2e22" />
      <rect x="160" y="82" width="20" height="4" fill="#ffa31a" />
      <path d="M236 50 L330 60 L330 110 L236 92 Z" fill="#3a3f2f" />
      <path d="M200 84 Q196 118 214 150 Q236 196 330 190 L330 120 Q280 90 226 86 Z" fill="#14161d" />
      <path d="M60 78 Q40 110 70 132 Q100 150 130 130 L120 80 Z" fill="#14161d" />
    </g>
  );
}
function SniperModel() {
  return (
    <g>
      <rect x="-120" y="58" width="150" height="9" rx="3" fill="#1b1f2a" />
      <rect x="-128" y="54" width="14" height="17" rx="2" fill="#1b1f2a" />
      <rect x="24" y="48" width="160" height="30" rx="5" fill="#2e3a4a" />
      <rect x="70" y="14" width="110" height="26" rx="10" fill="#14181f" />
      <rect x="60" y="18" width="14" height="18" rx="3" fill="#1d232d" />
      <rect x="176" y="18" width="16" height="18" rx="3" fill="#1d232d" />
      <rect x="110" y="38" width="12" height="12" fill="#14181f" />
      <circle cx="62" cy="27" r="7" fill="#7fd1ff" opacity=".35" />
      <path d="M184 48 L330 62 L330 120 L184 82 Z" fill="#2e3a4a" />
      <rect x="40" y="62" width="80" height="4" fill="#ffa31a" />
      <path d="M196 82 Q190 118 210 150 Q236 196 330 190 L330 128 Q280 96 224 86 Z" fill="#14161d" />
      <path d="M70 78 Q50 110 80 130 Q110 146 140 128 L130 80 Z" fill="#14161d" />
    </g>
  );
}

/** The range: an original sun-baked courtyard. Cover is drawn after the bots it hides. */
function Scene({ bots, now, marks }: { bots: Bot[]; now: number; marks: Mark[] }) {
  const layer = (l: number) => bots.filter((b) => SPAWNS[b.spawn].layer === l).map((b) => <BotAt key={b.id} bot={b} now={now} />);
  return (
    <>
      <defs>
        <linearGradient id="tr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fa9cf" /><stop offset="1" stopColor="#efd9b4" /></linearGradient>
        <linearGradient id="tr-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9a676" /><stop offset="1" stopColor="#8f6f47" /></linearGradient>
        <linearGradient id="tr-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8b582" /><stop offset="1" stopColor="#b89262" /></linearGradient>
        <linearGradient id="tr-wall2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a47e52" /><stop offset="1" stopColor="#c29c6a" /></linearGradient>
        {SPAWNS.map((sp, i) => sp.clip ? <clipPath key={i} id={`tr-clip-${i}`}><rect x="-400" y="-400" width="2400" height={sp.clip + 400} /></clipPath> : null)}
        <pattern id="tr-planks" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#8d5d2e" /><rect width="40" height="3" fill="#6b4420" /><rect x="0" y="20" width="40" height="2" fill="#7a4f26" /></pattern>
      </defs>
      <rect x="-200" y="-100" width="2000" height="620" fill="url(#tr-sky)" />
      <path d="M-200 470 L-200 360 L80 360 L80 300 L200 300 L200 380 L1300 380 L1300 320 L1460 320 L1460 370 L1800 370 L1800 470 Z" fill="#c9a77d" opacity=".75" />
      <rect x="-200" y="470" width="2000" height="560" fill="url(#tr-ground)" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${800 + (i - 4) * 60} 470 L${800 + (i - 4) * 420} 1000`} stroke="#000" strokeOpacity=".06" strokeWidth="3" />)}
      {[520, 580, 660, 760, 880].map((y) => <rect key={y} x="-200" y={y} width="2000" height="2" fill="#000" opacity=".05" />)}

      {/* back building: dark interiors, bots, then the wall with openings */}
      <rect x="600" y="250" width="100" height="100" fill="#2a1f17" />
      <rect x="980" y="250" width="100" height="100" fill="#2a1f17" />
      <rect x="800" y="320" width="100" height="150" fill="#22190f" />
      {layer(0)}
      <path fillRule="evenodd" d="M520 150 L1180 150 L1180 470 L520 470 Z M600 250 L700 250 L700 350 L600 350 Z M980 250 L1080 250 L1080 350 L980 350 Z M800 340 Q850 300 900 340 L900 470 L800 470 Z" fill="url(#tr-wall)" />
      <rect x="510" y="140" width="680" height="18" fill="#a7835a" />
      <rect x="592" y="350" width="116" height="10" fill="#a7835a" /><rect x="972" y="350" width="116" height="10" fill="#a7835a" />
      <rect x="560" y="190" width="40" height="40" fill="#000" opacity=".06" /><rect x="1110" y="200" width="36" height="60" fill="#000" opacity=".05" />

      {layer(1)}

      {/* left building with a door, and the crates on the right */}
      <rect x="250" y="430" width="100" height="210" fill="#1f1712" />
      {bots.filter((b) => b.spawn === 4).map((b) => <BotAt key={b.id} bot={b} now={now} />)}
      <path fillRule="evenodd" d="M-200 120 L430 120 L430 640 L-200 640 Z M250 450 Q300 410 350 450 L350 640 L250 640 Z" fill="url(#tr-wall2)" />
      <rect x="-200" y="110" width="650" height="18" fill="#93704a" />
      <rect x="60" y="230" width="120" height="90" fill="#2a1f17" /><rect x="54" y="320" width="132" height="10" fill="#93704a" />
      <rect x="425" y="120" width="10" height="520" fill="#000" opacity=".12" />
      {bots.filter((b) => b.spawn === 5).map((b) => <BotAt key={b.id} bot={b} now={now} />)}
      {bots.filter((b) => b.spawn === 6 || b.spawn === 7).map((b) => <BotAt key={b.id} bot={b} now={now} />)}
      <rect x="1170" y="540" width="160" height="100" fill="url(#tr-planks)" stroke="#5c3a1a" strokeWidth="4" />
      <path d="M1170 540 L1330 640 M1330 540 L1170 640" stroke="#5c3a1a" strokeWidth="5" />
      <rect x="1330" y="580" width="110" height="60" fill="url(#tr-planks)" stroke="#5c3a1a" strokeWidth="4" />
      <rect x="1160" y="636" width="290" height="10" fill="#000" opacity=".18" />

      {/* near cover */}
      {layer(3)}
      <rect x="60" y="600" width="270" height="320" fill="url(#tr-planks)" stroke="#5c3a1a" strokeWidth="6" />
      <path d="M60 600 L330 920 M330 600 L60 920" stroke="#5c3a1a" strokeWidth="8" />
      {[1330, 1420].map((x) => (
        <g key={x}>
          <rect x={x} y="660" width="100" height="260" rx="10" fill="#566a4b" />
          <rect x={x} y="700" width="100" height="10" fill="#3d4c35" /><rect x={x} y="820" width="100" height="10" fill="#3d4c35" />
          <ellipse cx={x + 50} cy="662" rx="50" ry="10" fill="#65795a" />
        </g>
      ))}
      {[0, 1, 2].map((row) => Array.from({ length: 8 - row }, (_, i) => (
        <rect key={`${row}-${i}`} x={520 + row * 35 + i * 72} y={850 - row * 34} width="78" height="40" rx="18" fill={row % 2 ? "#a08865" : "#ae966f"} stroke="#7d6849" strokeWidth="3" />
      )))}

      {marks.map((m) => <circle key={m.id} cx={m.x} cy={m.y} r="4" fill="#1a1410" opacity=".75" style={{ animation: "fade-out 3s forwards" }} pointerEvents="none" />)}
    </>
  );
}

function BotAt({ bot, now }: { bot: Bot; now: number }) {
  const sp = SPAWNS[bot.spawn];
  const enter = clamp((now - bot.born) / ENTER_MS);
  const exit = clamp((now - (bot.born + bot.life)) / ENTER_MS);
  const vis = bot.dead !== null ? 1 : sp.mode === "run" ? 1 : enter * (1 - exit);
  let x = sp.x;
  let y = sp.y;
  if (sp.mode === "rise") y += (1 - vis) * sp.hide;
  if (sp.mode === "left" || sp.mode === "right") x += (1 - vis) * sp.hide;
  if (sp.mode === "run") x += clamp((Math.min(now, bot.dead ?? now) - bot.born) / bot.life) * sp.hide;
  const dying = bot.dead !== null ? clamp((now - bot.dead) / FALL_MS) : 0;
  const live = bot.dead === null && vis > 0.6;
  return (
    <g clipPath={sp.clip ? `url(#tr-clip-${bot.spawn})` : undefined}>
    <g
      data-bot={bot.id}
      transform={`translate(${x} ${y + dying * 30 * sp.s}) scale(${sp.s}) rotate(${dying * 80 * bot.fall})`}
      opacity={1 - dying * 0.85}
      pointerEvents={live ? "auto" : "none"}
      style={bot.gold ? { filter: "drop-shadow(0 0 8px rgba(246,212,119,.8))" } : undefined}
    >
      <BotModel bot={bot} firing={now < bot.flash && bot.dead === null} />
    </g>
    </g>
  );
}

export function TargetRush() {
  const tx = useT();
  const { state, hydrated, finishAim } = useDemo();
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [now, setNow] = useState(0);
  const [stats, setStats] = useState<Stats>(freshStats);
  const [hp, setHp] = useState(AIM_HP);
  const [weapon, setWeapon] = useState<WeaponId>("rifle");
  const [ammo, setAmmo] = useState<Record<WeaponId, number>>({ pistol: 12, rifle: 30, sniper: 5 });
  const [reloading, setReloading] = useState(false);
  const [scoped, setScoped] = useState(false);
  const [feed, setFeed] = useState<Feed[]>([]);
  const [pops, setPops] = useState<Pop[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [result, setResult] = useState<AimResult | null>(null);
  const [died, setDied] = useState(false);
  const [touch, setTouch] = useState(false);

  const bots = useRef<Bot[]>([]);
  const start = useRef(0);
  const lastSpawn = useRef(0);
  const nextId = useRef(1);
  const scoreRef = useRef(0);
  const hpRef = useRef(AIM_HP);
  const weaponRef = useRef<WeaponId>("rifle");
  const ammoRef = useRef<Record<WeaponId, number>>({ pistol: 12, rifle: 30, sniper: 5 });
  const busyUntil = useRef(0); // reload / switch / bolt
  const reloadTimer = useRef<number | null>(null);
  const lastShot = useRef(0);
  const spray = useRef(0);
  const holding = useRef(false);
  const cursor = useRef({ x: 0, y: 0 });
  const scopedRef = useRef(false);
  const phaseRef = useRef<Phase>("idle");
  const arenaRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const sceneRef = useRef<SVGGElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const gunRef = useRef<HTMLDivElement>(null);
  const kickRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<SVGGElement>(null);
  const hurtRef = useRef<HTMLDivElement>(null);
  const scopeRef = useRef<HTMLDivElement>(null);
  phaseRef.current = phase;

  const today = dayKey();
  const aim = state.aim?.day === today ? state.aim : { best: state.aim?.best ?? 0, rewarded: 0, plays: 0 };
  const runsLeft = Math.max(0, AIM_REWARDED_RUNS - aim.rewarded);
  const spins = hydrated ? (state.spins?.basic ?? 0) + (state.spins?.gold ?? 0) : 0;
  // Live reward tracking: the round pays if it started with rewarded rounds left (finishAim only updates the count at the end).
  const paying = runsLeft > 0;
  const nextTier = [...aimTiers].reverse().find((t) => stats.score < t.min);
  const curTier = aimTiers.find((t) => stats.score >= t.min);
  const prevMin = curTier?.min ?? 0;
  const tierPct = nextTier ? Math.max(0, Math.min(100, ((stats.score - prevMin) / (nextTier.min - prevMin)) * 100)) : 100;
  const liveReward = aimReward(stats.score);

  const cancelReload = () => {
    if (reloadTimer.current) window.clearTimeout(reloadTimer.current);
    reloadTimer.current = null;
    setReloading(false);
  };

  const setScope = useCallback((on: boolean) => {
    scopedRef.current = on;
    setScoped(on);
    if (!on && svgRef.current) svgRef.current.style.transform = "";
  }, []);

  const begin = () => {
    cancelReload();
    bots.current = [];
    scoreRef.current = 0;
    hpRef.current = AIM_HP;
    ammoRef.current = { pistol: 12, rifle: 30, sniper: 5 };
    busyUntil.current = 0;
    spray.current = 0;
    holding.current = false;
    setAmmo({ ...ammoRef.current });
    setHp(AIM_HP);
    setStats(freshStats());
    setFeed([]); setPops([]); setMarks([]); setResult(null); setDied(false);
    setScope(false);
    setNow(0);
    setCount(3);
    setPhase("countdown");
    sfx.click();
  };

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) { start.current = performance.now(); lastSpawn.current = performance.now() - 600; setPhase("playing"); sfx.reload(); return; }
    sfx.tick();
    const t = window.setTimeout(() => setCount((c) => c - 1), 700);
    return () => window.clearTimeout(t);
  }, [phase, count]);

  const end = useCallback((dead: boolean) => {
    cancelReload();
    holding.current = false;
    setScope(false);
    setDied(dead);
    setPhase("done");
    const r = finishAim(scoreRef.current);
    setResult(r);
    if (r.reward.basic || r.reward.gold) sfx.win(); else sfx.lose();
  }, [finishAim, setScope]);

  const reload = useCallback(() => {
    const w = weaponRef.current;
    if (reloadTimer.current || ammoRef.current[w] === WEAPONS[w].mag) return;
    setReloading(true);
    setScope(false);
    sfx.reload();
    const ms = WEAPONS[w].reload;
    busyUntil.current = performance.now() + ms;
    kickRef.current?.animate([{ transform: "translateY(0) rotate(0deg)" }, { transform: "translateY(30%) rotate(-22deg)", offset: 0.3 }, { transform: "translateY(30%) rotate(-22deg)", offset: 0.75 }, { transform: "translateY(0) rotate(0deg)" }], { duration: ms, easing: "ease-in-out" });
    reloadTimer.current = window.setTimeout(() => {
      ammoRef.current = { ...ammoRef.current, [w]: WEAPONS[w].mag };
      setAmmo({ ...ammoRef.current });
      reloadTimer.current = null;
      setReloading(false);
    }, ms);
  }, [setScope]);

  const switchTo = useCallback((w: WeaponId) => {
    if (w === weaponRef.current) return;
    cancelReload();
    setScope(false);
    weaponRef.current = w;
    setWeapon(w);
    spray.current = 0;
    busyUntil.current = Math.max(busyUntil.current, performance.now() + SWITCH_MS);
    kickRef.current?.animate([{ transform: "translateY(60%)" }, { transform: "translateY(0)" }], { duration: SWITCH_MS, easing: "ease-out" });
    sfx.click();
  }, [setScope]);

  /** One shot at the current crosshair, with spread and (for the rifle) recoil. */
  const shoot = useCallback(() => {
    const t = performance.now();
    const w = weaponRef.current;
    const spec = WEAPONS[w];
    if (t < busyUntil.current || t - lastShot.current < spec.rate) return;
    if (ammoRef.current[w] <= 0) { sfx.empty(); reload(); return; }
    const arena = arenaRef.current;
    if (!arena) return;
    if (t - lastShot.current > 260) spray.current = 0;
    lastShot.current = t;
    ammoRef.current = { ...ammoRef.current, [w]: ammoRef.current[w] - 1 };
    setAmmo({ ...ammoRef.current });
    sfx.shot();
    kickRef.current?.animate([{ transform: "translate(0,0) rotate(0deg)" }, { transform: `translate(${w === "sniper" ? 10 : 6}%, 3%) rotate(${w === "sniper" ? 14 : 7}deg)` }, { transform: "translate(0,0) rotate(0deg)" }], { duration: w === "sniper" ? 380 : 130, easing: "ease-out" });
    flashRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 60 });

    const r = arena.getBoundingClientRect();
    const k = r.width / 1000;
    const n = spray.current++;
    const recoilY = w === "rifle" ? -Math.min(n, 6) * 5 * k : 0;
    const recoilX = w === "rifle" ? Math.sin(n * 0.9) * Math.min(n, 6) * 1.4 * k : 0;
    const sp = (scopedRef.current && spec.scopedSpread !== undefined ? spec.scopedSpread : spec.spread) * k;
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.random() * sp;
    const cx = r.left + cursor.current.x + recoilX + Math.cos(ang) * dist;
    const cy = r.top + cursor.current.y + recoilY + Math.sin(ang) * dist;
    const el = document.elementFromPoint(cx, cy);
    const part = el?.closest("[data-part]");
    const botEl = part?.closest("[data-bot]");
    const bot = botEl ? bots.current.find((b) => b.id === Number(botEl.getAttribute("data-bot")) && b.dead === null) : undefined;
    const px = ((cx - r.left) / r.width) * 100;
    const py = ((cy - r.top) / r.height) * 100;
    if (bot && part) {
      const head = part.getAttribute("data-part") === "head";
      bot.hp -= head ? spec.head : spec.body;
      markerRef.current?.animate([{ opacity: 1, transform: "scale(1.4)" }, { opacity: 1, transform: "scale(1)", offset: 0.3 }, { opacity: 0 }], { duration: 240 });
      if (markerRef.current) markerRef.current.style.color = head ? "#ff4d4d" : "#ffffff";
      if (bot.hp <= 0) {
        bot.dead = t;
        bot.fall = Math.random() < 0.5 ? -1 : 1;
        const pts = bot.gold ? (head ? AIM_POINTS.goldHead : AIM_POINTS.gold) : head ? AIM_POINTS.head : AIM_POINTS.body;
        scoreRef.current += pts;
        setStats((s) => { const combo = s.combo + 1; return { ...s, score: scoreRef.current, kills: s.kills + 1, heads: s.heads + (head ? 1 : 0), hits: s.hits + 1, shots: s.shots + 1, combo, best: Math.max(s.best, combo) }; });
        const id = nextId.current++;
        setPops((p) => [...p.slice(-5), { id, x: px, y: py, text: `+${pts}`, tone: bot.gold ? "gold" : head ? "head" : "body" }]);
        setFeed((f) => [...f.slice(-4), { id, at: t, weapon: w, head, gold: bot.gold, tag: bot.tag }]);
        if (head) sfx.headshot(); else sfx.hit();
        if (bot.gold) sfx.coin();
      } else {
        setStats((s) => ({ ...s, hits: s.hits + 1, shots: s.shots + 1 }));
        sfx.hit();
      }
    } else {
      setStats((s) => ({ ...s, shots: s.shots + 1 }));
      const svg = svgRef.current;
      const g = sceneRef.current;
      if (svg && g) {
        const ctm = g.getScreenCTM();
        if (ctm) {
          const p = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
          const id = nextId.current++;
          setMarks((m) => [...m.slice(-24), { id, x: p.x, y: p.y }]);
        }
      }
    }
    if (w === "sniper") { busyUntil.current = t + spec.rate; if (scopedRef.current) setScope(false); }
    if (ammoRef.current[w] === 0) reload();
  }, [reload, setScope]);

  // Keyboard: 1/2/3 weapons, R reload.
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const w = ORDER.find((id) => WEAPONS[id].key === e.key);
      if (w) { e.preventDefault(); switchTo(w); }
      if (e.key === "r" || e.key === "R") { e.preventDefault(); reload(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, reload, switchTo]);

  useEffect(() => () => { if (reloadTimer.current) window.clearTimeout(reloadTimer.current); }, []);

  // Game loop (~60 fps timer, so the pace holds even where animation frames are throttled).
  useEffect(() => {
    if (phase !== "playing") return;
    const step = () => {
      const t = performance.now();
      const elapsed = t - start.current;
      if (elapsed >= AIM_DURATION_MS) { window.clearInterval(timer); setNow(t); end(false); return; }
      const d = ramp(elapsed / AIM_DURATION_MS);
      if (holding.current && WEAPONS[weaponRef.current].auto) shoot();
      let escaped = 0;
      let damage = 0;
      bots.current = bots.current.filter((b) => {
        if (b.dead !== null) return t - b.dead < FALL_MS;
        if (t > b.born + b.life + ENTER_MS) { escaped++; return false; }
        const sp = SPAWNS[b.spawn];
        const shown = t - b.born >= ENTER_MS && t < b.born + b.life;
        if (!b.gold && sp.mode !== "run" && shown && t >= b.nextShot) {
          damage += d.dmg;
          b.flash = t + 90;
          b.nextShot = t + 800 + Math.random() * 350;
        }
        return true;
      });
      if (escaped) setStats((s) => ({ ...s, combo: 0 }));
      if (damage) {
        hpRef.current = Math.max(0, hpRef.current - damage);
        setHp(hpRef.current);
        setStats((s) => ({ ...s, taken: s.taken + damage }));
        hurtRef.current?.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 420 });
        sfx.lose();
        if (hpRef.current <= 0) { window.clearInterval(timer); setNow(t); end(true); return; }
      }
      const alive = bots.current.filter((b) => b.dead === null).length;
      if (alive < d.max && t - lastSpawn.current > d.gap) {
        const busy = new Set(bots.current.map((b) => b.spawn));
        const free = SPAWNS.map((_, i) => i).filter((i) => !busy.has(i));
        if (free.length) {
          lastSpawn.current = t;
          const spawn = free[Math.floor(Math.random() * free.length)];
          const run = SPAWNS[spawn].mode === "run";
          bots.current.push({ id: nextId.current++, spawn, born: t, life: run ? 3200 : d.life, hp: 100, gold: Math.random() < d.gold, dead: null, fall: 1, nextShot: t + ENTER_MS + d.aim + Math.random() * 250, flash: 0, tag: 1 + Math.floor(Math.random() * 99) });
        }
      }
      setNow(t);
    };
    const timer = window.setInterval(step, 16);
    return () => window.clearInterval(timer);
  }, [phase, end, shoot]);

  /** Crosshair, parallax, scope zoom and the weapon turning towards the aim point. */
  const aimAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const arena = arenaRef.current;
    if (!arena) return;
    const isTouch = e.pointerType === "touch";
    if (isTouch !== touch) setTouch(isTouch);
    const r = arena.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    cursor.current = { x, y };
    if (crossRef.current) crossRef.current.style.transform = `translate(${x}px, ${y}px)`;
    if (sceneRef.current) sceneRef.current.setAttribute("transform", `translate(${(0.5 - x / r.width) * 50} ${(0.5 - y / r.height) * 20})`);
    if (svgRef.current && scopedRef.current) { svgRef.current.style.transformOrigin = `${x}px ${y}px`; svgRef.current.style.transform = "scale(2.6)"; }
    if (scopeRef.current) scopeRef.current.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent 0, transparent ${r.height * 0.36}px, #000 ${r.height * 0.36 + 2}px)`;
    if (gunRef.current) {
      const deg = (Math.atan2(y - r.height * 1.02, x - r.width * 0.93) * 180) / Math.PI;
      let rot = deg - 180;
      if (rot < -180) rot += 360;
      gunRef.current.style.transform = `translateX(${(x / r.width - 0.6) * 8}%) rotate(${clamp(rot, 4, 60)}deg)`;
    }
  };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    aimAt(e);
    if (phaseRef.current !== "playing") return;
    e.preventDefault();
    if (e.button === 2) { if (weaponRef.current === "sniper" && !reloadTimer.current) { setScope(!scopedRef.current); if (scopedRef.current) aimAt(e); } return; }
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    holding.current = true;
    shoot();
  };
  const up = () => { holding.current = false; };

  const accuracy = stats.shots ? Math.round((stats.hits / stats.shots) * 100) : 0;
  const elapsed = phase === "playing" && now ? Math.min(AIM_DURATION_MS, now - start.current) : phase === "done" ? AIM_DURATION_MS : 0;
  const left = Math.max(0, AIM_DURATION_MS - elapsed);
  const secs = Math.ceil(left / 1000);
  const playing = phase === "playing";
  const spec = WEAPONS[weapon];
  const tierNote = (t: (typeof aimTiers)[number]) => [t.basic ? tx("{0} prize spins", [t.basic]) : "", t.gold ? tx("+{0} gold spin", [t.gold]) : ""].filter(Boolean).join(" ");

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c10]">
        <div
          ref={arenaRef}
          className="relative aspect-video touch-none select-none overflow-hidden"
          style={{ cursor: playing && !touch ? "none" : "default" }}
          onPointerDown={down}
          onPointerMove={aimAt}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
          onContextMenu={(e) => e.preventDefault()}
        >
          <svg ref={svgRef} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" style={{ transition: "transform 120ms ease-out" }}>
            <g ref={sceneRef}><Scene bots={bots.current} now={now} marks={marks} /></g>
          </svg>

          {/* damage flash and low health */}
          <div ref={hurtRef} className="pointer-events-none absolute inset-0 opacity-0" style={{ boxShadow: "inset 0 0 160px 40px rgba(220,30,30,.85)" }} />
          {playing && hp <= 30 && <div className="pointer-events-none absolute inset-0 animate-pulse" style={{ boxShadow: "inset 0 0 120px 20px rgba(220,30,30,.45)" }} />}

          {/* scope */}
          {scoped && (
            <div ref={scopeRef} className="pointer-events-none absolute inset-0 z-20">
              <div className="absolute left-0 top-0" style={{ transform: `translate(${cursor.current.x}px, ${cursor.current.y}px)` }}>
                <div className="absolute -left-[50vw] top-0 h-px w-[100vw] bg-black/90" /><div className="absolute -top-[50vh] left-0 h-[100vh] w-px bg-black/90" />
              </div>
            </div>
          )}

          {/* score pops */}
          {pops.map((p) => (
            <motion.span key={p.id} initial={{ opacity: 1, y: 0, scale: 1.2 }} animate={{ opacity: 0, y: -40, scale: 1 }} transition={{ duration: 0.7 }} onAnimationComplete={() => setPops((list) => list.filter((x) => x.id !== p.id))} className={`pointer-events-none absolute z-30 -translate-x-1/2 text-xl font-black drop-shadow-[0_2px_2px_rgba(0,0,0,.8)] ${p.tone === "gold" ? "text-[#f6d477]" : p.tone === "head" ? "text-[#ff5c5c]" : "text-white"}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.text}</motion.span>
          ))}

          {/* first-person weapon */}
          {!scoped && (
            <div ref={gunRef} className="pointer-events-none absolute bottom-[-8%] right-[-4%] z-10 w-[44%] sm:w-[34%]" style={{ transformOrigin: "88% 92%", transform: "rotate(22deg)" }}>
              <div ref={kickRef} style={{ transformOrigin: "80% 80%" }}>
                <svg viewBox="-140 0 480 200" className="h-auto w-full overflow-visible drop-shadow-[0_18px_30px_rgba(0,0,0,.6)]" aria-hidden="true">
                  <g ref={flashRef} opacity="0" transform={`translate(${weapon === "pistol" ? 0 : weapon === "rifle" ? -80 : -140} 0)`}>
                    <path d="M22 57 L-26 40 L2 54 L-34 62 L2 66 L-22 84 L22 70 Z" fill="#ffd36b" /><path d="M22 59 L-6 52 L6 60 L-10 66 L22 67 Z" fill="#fff6dc" />
                  </g>
                  {weapon === "pistol" ? <PistolModel /> : weapon === "rifle" ? <RifleModel /> : <SniperModel />}
                </svg>
              </div>
            </div>
          )}

          {/* HUD */}
          {phase !== "idle" && (
            <>
              <div className="pointer-events-none absolute left-1/2 top-2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 text-white sm:top-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-black/55 px-3 py-1 font-mono text-lg font-black tabular-nums backdrop-blur sm:text-2xl">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
                  <span className="rounded-md bg-[#ffa31a]/90 px-3 py-1 text-sm font-black text-[#1a1206] sm:text-lg">{stats.score} {tx("pts")}</span>
                  {paying && <span className="flex items-center gap-1 rounded-md bg-black/55 px-2 py-1 text-sm font-black tabular-nums text-[#7ff0b8] backdrop-blur sm:text-lg"><Coins size={15} />+{formatMoney(stats.score * AIM_COINS_PER_POINT)}</span>}
                  {paying && (liveReward.basic > 0 || liveReward.gold > 0) && (
                    <motion.span key={curTier?.min} initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1 rounded-md bg-black/55 px-2 py-0.5 text-sm font-black backdrop-blur sm:text-lg">
                      {liveReward.basic > 0 && <><WheelIcon size={20} />×{liveReward.basic}</>}
                      {liveReward.gold > 0 && <span className="ml-1 flex items-center gap-1 text-[#f6d477]"><WheelIcon gold size={20} />×{liveReward.gold}</span>}
                    </motion.span>
                  )}
                </div>
                {paying ? (
                  <div className="w-56 rounded-md bg-black/55 px-2 py-1 backdrop-blur sm:w-72">
                    <div className="flex justify-between text-[10px] font-bold sm:text-xs"><span className="text-white/60">{nextTier ? tx("Next reward") : tx("Top reward reached!")}</span>{nextTier && <span className={nextTier.gold ? "text-[#f6d477]" : "text-[#ffa31a]"}>{tx("{0} pts", [nextTier.min])} → {tierNote(nextTier)}</span>}</div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${tierPct}%`, background: nextTier?.gold || !nextTier ? "linear-gradient(90deg,#ffa31a,#f6d477)" : "#ffa31a" }} /></div>
                  </div>
                ) : <span className="rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white/60 sm:text-xs">{tx("Practice round · rewarded rounds used up today")}</span>}
              </div>
              <div className="pointer-events-none absolute right-2 top-2 z-30 w-44 space-y-1 sm:right-3 sm:top-3 sm:w-56">
                {feed.filter((f) => now - f.at < 4500 || phase === "done").slice(-4).map((f) => (
                  <div key={f.id} className="flex items-center justify-end gap-1.5 rounded bg-black/55 px-2 py-0.5 text-[10px] font-bold backdrop-blur sm:text-xs">
                    <span className="text-[#7ff0b8]">{tx("You")}</span>
                    <span className="text-white/60">{WEAPONS[f.weapon].name.split(" ")[0]}</span>
                    {f.head && <Crosshair size={11} className="text-[#ff5c5c]" />}
                    <span className={f.gold ? "text-[#f6d477]" : "text-[#ff8a8a]"}>BOT {String(f.tag).padStart(2, "0")}</span>
                  </div>
                ))}
              </div>
              <div className="pointer-events-none absolute bottom-2 left-2 z-30 rounded-lg bg-black/55 px-3 py-2 backdrop-blur sm:bottom-3 sm:left-3">
                <div className="flex items-center gap-2"><Heart size={16} className={hp <= 30 ? "fill-[#ff5c5c] text-[#ff5c5c]" : "fill-white text-white"} /><span className={`font-mono text-xl font-black tabular-nums sm:text-3xl ${hp <= 30 ? "text-[#ff5c5c]" : "text-white"}`}>{hp}</span></div>
                <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-white/15 sm:w-32"><div className="h-full rounded-full transition-[width]" style={{ width: `${hp}%`, background: hp <= 30 ? "#ff5c5c" : "#7ff0b8" }} /></div>
              </div>
              <div className="absolute bottom-2 right-2 z-30 rounded-lg bg-black/55 px-3 py-2 text-right backdrop-blur sm:bottom-3 sm:right-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/55 sm:text-xs">{reloading ? tx("Reloading…") : spec.name}</div>
                <div className="font-mono text-xl font-black tabular-nums sm:text-3xl"><span className={ammo[weapon] <= Math.ceil(spec.mag / 4) && !reloading ? "text-[#ff5c5c]" : "text-white"}>{reloading ? "—" : ammo[weapon]}</span><span className="text-sm text-white/45 sm:text-base"> / {spec.mag}</span></div>
                <div className="mt-1 flex justify-end gap-1">
                  {ORDER.map((w) => (
                    <button key={w} type="button" onPointerDown={(e) => { e.stopPropagation(); switchTo(w); }} className={`rounded px-1.5 py-0.5 text-[10px] font-black ${w === weapon ? "bg-[#ffa31a] text-[#1a1206]" : "bg-white/10 text-white/60 hover:bg-white/20"}`}>{WEAPONS[w].key}</button>
                  ))}
                  {touch && playing && <button type="button" onPointerDown={(e) => { e.stopPropagation(); reload(); }} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-black text-white/70">R</button>}
                  {touch && playing && weapon === "sniper" && <button type="button" onPointerDown={(e) => { e.stopPropagation(); setScope(!scopedRef.current); }} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-black text-white/70">{tx("Scope")}</button>}
                </div>
              </div>
            </>
          )}

          {/* crosshair (mouse only) */}
          <div ref={crossRef} className={`pointer-events-none absolute left-0 top-0 z-40 ${playing && !touch ? "" : "hidden"}`}>
            <div className="relative -translate-x-1/2 -translate-y-1/2">
              {!scoped && (
                <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                  {(() => {
                    const gap = 4 + Math.min(10, spray.current * 1.2) + (weapon === "sniper" ? 8 : 0);
                    const lines = [`M20 ${20 - gap} V4`, `M20 ${20 + gap} V36`, `M${20 - gap} 20 H4`, `M${20 + gap} 20 H36`];
                    return lines.map((d) => <g key={d}><path d={d} stroke="#000" strokeOpacity=".6" strokeWidth="4" /><path d={d} stroke="#7dff9b" strokeWidth="2" /></g>);
                  })()}
                  <circle cx="20" cy="20" r="1.5" fill="#7dff9b" />
                </svg>
              )}
              <div ref={markerRef} className="absolute inset-0 opacity-0" style={{ color: "#fff" }}>
                <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M10 10 L15 15 M30 10 L25 15 M10 30 L15 25 M30 30 L25 25" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
              </div>
            </div>
          </div>

          {phase === "countdown" && <div className="absolute inset-0 z-50 grid place-items-center bg-black/25"><motion.span key={count} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display text-8xl font-black text-[#ffa31a] drop-shadow-[0_4px_12px_rgba(0,0,0,.8)]">{count || tx("Go!")}</motion.span></div>}

          {phase === "idle" && (
            <div className="absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0d0e14]/75 p-4 text-center backdrop-blur-[2px] sm:p-6">
              <div className="max-w-xl">
                <p className="text-[10px] font-black uppercase tracking-[.3em] text-[#ffa31a] sm:text-xs">{tx("Training range · bots only")}</p>
                <h2 className="display text-4xl font-black sm:text-6xl">{tx("Target rush")}</h2>
                <p className="mt-1 hidden text-white/70 sm:block">{tx("Bots peek from windows, doors and cover — and they shoot back. Take them down before they take you down: headshots are worth double.")}</p>
                <div className="mt-3 hidden grid-cols-3 gap-2 text-left text-xs sm:grid">
                  {ORDER.map((w) => (
                    <div key={w} className="rounded-lg border border-white/10 bg-black/40 p-2.5">
                      <div className="font-black text-[#ffa31a]">[{WEAPONS[w].key}] {WEAPONS[w].name}</div>
                      <div className="text-white/55">{w === "pistol" ? tx("Precise, 12 rounds") : w === "rifle" ? tx("Automatic, 30 rounds · pull down against the recoil") : tx("One shot, one bot · right-click to scope")}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-white/45 sm:text-xs">{tx("Click to shoot · 1/2/3 weapons · R reload · right-click scope")}</p>
                <div className="mt-3 rounded-xl border border-[#f6d477]/30 bg-black/45 p-3">
                  <div className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider text-[#f6d477]"><Sparkles size={14} />{hydrated && runsLeft > 0 ? tx("{0} of {1} rewarded rounds left today", [runsLeft, AIM_REWARDED_RUNS]) : tx("Rewarded rounds used up for today")}</div>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold sm:text-sm">
                    <span className="flex items-center gap-1 rounded-lg bg-[#7ff0b8]/10 px-2 py-1 text-[#7ff0b8]"><Coins size={14} />{tx("{0} per point", [formatMoney(AIM_COINS_PER_POINT)])}</span>
                    {[...aimTiers].reverse().map((t) => (
                      <span key={t.min} className={`flex items-center gap-1 rounded-lg px-2 py-1 ${t.gold ? "bg-[#f6d477]/15 text-[#f6d477]" : "bg-white/10"}`}>{t.min}+ <WheelIcon gold={!!t.gold} size={16} />×{t.basic + t.gold}</span>
                    ))}
                  </div>
                </div>
                <button type="button" disabled={!hydrated} onPointerDown={(e) => e.stopPropagation()} onClick={begin} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#ffa31a] px-7 py-3 text-lg font-black text-[#1a1206] shadow-[0_0_30px_rgba(255,163,26,.35)] transition hover:bg-[#ffb84d] disabled:opacity-50"><Play size={19} />{tx("Play — free")}</button>
              </div>
            </div>
          )}

          {phase === "done" && result && (
            <div className="absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0d0e14]/85 p-4 text-center backdrop-blur-sm">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-md">
                <p className={`flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-[.2em] ${died ? "text-[#ff5c5c]" : "text-white/50"}`}>{died ? <><Skull size={14} />{tx("You were taken down")}</> : tx("Round over")}</p>
                <div className="display text-6xl font-black text-[#ffa31a] sm:text-7xl">{stats.score}</div>
                <p className="text-sm text-white/60">{tx("{0} bots down · {1} headshots · {2}% accuracy · best streak ×{3}", [stats.kills, stats.heads, accuracy, stats.best])}</p>
                {result.best && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f6d477]/15 px-3 py-1 text-sm font-bold text-[#f6d477]"><Trophy size={14} />{tx("New personal best!")}</p>}
                <div className="mt-4">
                  {result.rewarded ? (
                    <>
                      <p className="mb-2 text-xs font-black uppercase tracking-[.2em] text-[#f6d477]">{tx("Your rewards")}</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {[
                          result.reward.coins > 0 && { k: "c", icon: <Coins size={34} className="text-[#7ff0b8]" />, big: `+${formatMoney(result.reward.coins)}`, sub: tx("demo balance"), color: "#7ff0b8" },
                          result.reward.basic > 0 && { k: "b", icon: <WheelIcon size={40} />, big: `×${result.reward.basic}`, sub: tx("Prize wheel"), color: "#ffa31a" },
                          result.reward.gold > 0 && { k: "g", icon: <WheelIcon gold size={40} />, big: `×${result.reward.gold}`, sub: tx("Gold wheel"), color: "#f6d477" }
                        ].filter((c): c is { k: string; icon: ReactElement; big: string; sub: string; color: string } => !!c).map((c, i) => (
                          <motion.div key={c.k} initial={{ y: 24, opacity: 0, rotateX: 80 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} transition={{ delay: 0.25 + i * 0.22, type: "spring", stiffness: 260, damping: 18 }} className="flex w-28 flex-col items-center gap-1 rounded-xl border-2 bg-black/50 px-3 py-3 sm:w-32" style={{ borderColor: c.color, boxShadow: `0 0 28px ${c.color}40` }}>
                            {c.icon}
                            <div className="display text-2xl font-black" style={{ color: c.color }}>{c.big}</div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-white/55">{c.sub}</div>
                          </motion.div>
                        ))}
                      </div>
                      {!result.reward.basic && !result.reward.gold && <p className="mt-2 font-bold">{tx("No spins this time: reach {0} points for your first spin.", [aimTiers[aimTiers.length - 1].min])}</p>}
                      {nextTier && <p className="mt-2 text-sm text-white/60">{tx("{0} more points and you'd have won {1}.", [nextTier.min - stats.score, tierNote(nextTier)])}</p>}
                      <p className="mt-1 text-sm text-white/45">{tx("{0} rewarded rounds left today", [result.runsLeft])}</p>
                    </>
                  ) : <p className="font-bold">{tx("Rewarded rounds used up for today — playing for your best score.")}</p>}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={begin} className="inline-flex items-center gap-2 rounded-xl bg-[#ffa31a] px-6 py-3 font-black text-[#1a1206] hover:bg-[#ffb84d]"><RotateCcw size={17} />{tx("Play again")}</button>
                  {(result.reward.basic > 0 || result.reward.gold > 0) && <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: [0.8, 1.08, 1], opacity: 1 }} transition={{ delay: 0.9 }}><Link href="/wheel" onPointerDown={(e) => e.stopPropagation()} className="inline-flex items-center gap-2 rounded-xl bg-[#f6d477] px-6 py-3 font-black text-[#1a1206] shadow-[0_0_30px_rgba(246,212,119,.45)] hover:bg-[#ffe39a]"><WheelIcon gold size={20} />{tx("Spin now ({0})", [spins])}</Link></motion.div>}
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h3 className="font-black">{tx("Rewards per round")}</h3>
          <p className="mb-3 text-sm text-white/50">{tx("Fixed by score — no luck involved. The first {0} rounds each day pay {1} per point plus prize-wheel spins.", [AIM_REWARDED_RUNS, formatMoney(AIM_COINS_PER_POINT)])}</p>
          <table className="w-full text-sm"><tbody>
            {[...aimTiers].reverse().map((t) => (
              <tr key={t.min} className={`border-t border-white/[.06] ${stats.score >= t.min && phase !== "idle" ? "text-[#ffa31a]" : ""}`}>
                <td className="py-2">{tx("{0}+ points", [t.min])}</td>
                <td className={`py-2 text-right font-bold ${t.gold ? "text-[#f6d477]" : ""}`}>{tierNote(t)}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h3 className="mb-2 flex items-center gap-2 font-black"><Crosshair size={16} className="text-[#ffa31a]" />{tx("Points per bot")}</h3>
          <table className="w-full text-sm"><tbody>
            {([["Bot · body", AIM_POINTS.body], ["Bot · headshot", AIM_POINTS.head], ["Gold bot · body", AIM_POINTS.gold], ["Gold bot · headshot", AIM_POINTS.goldHead]] as const).map(([label, pts]) => (
              <tr key={label} className="border-t border-white/[.06]"><td className="py-1.5">{tx(label)}</td><td className="py-1.5 text-right font-bold tabular-nums text-[#ffa31a]">+{pts}</td></tr>
            ))}
          </tbody></table>
          <p className="mt-2 text-xs text-white/45">{tx("Bots shoot back while they're in sight; gold bots don't. At 0 health the round ends with the points you have.")}</p>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-[#171923] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Personal best")}</div><div className="text-2xl font-black tabular-nums">{hydrated ? aim.best : "—"}</div></div>
            <div className="rounded-xl border border-white/10 bg-[#171923] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Paid rounds left")}</div><div className="text-2xl font-black tabular-nums">{hydrated ? `${runsLeft}/${AIM_REWARDED_RUNS}` : "—"}</div></div>
          </div>
          <Link href="/wheel" className="flex items-center gap-3 rounded-xl border border-[#f6d477]/30 bg-[#f6d477]/[.07] p-4 hover:bg-[#f6d477]/[.12]"><WheelIcon gold size={34} /><div><div className="font-black text-[#f6d477]">{tx("Prize wheels")}</div><div className="text-sm text-white/55">{tx("You have {0} spins to use", [spins])}</div></div></Link>
          <p className="px-1 text-xs text-white/40">{tx("Free to play, no entry cost. The targets are training bots, not players. Rewards are prize-wheel spins with demo prizes of no real value.")}</p>
        </div>
      </div>
    </div>
  );
}
