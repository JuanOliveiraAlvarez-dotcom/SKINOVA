"use client";

// Target rush: a free shooting range. Training bots pop up from behind cover for 30 seconds and you shoot them
// with the range pistol (12-round magazine). The reward depends only on the score (table shown before playing):
// there is no entry cost and no random prize.
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Play, RotateCcw, Timer, Trophy } from "lucide-react";
import { useDemo, type AimResult } from "@/components/demo-store";
import { sfx } from "@/components/fx";
import { AIM_DURATION_MS, AIM_MAG, AIM_POINTS, AIM_RELOAD_MS, AIM_REWARDED_RUNS, aimTiers } from "@/lib/aim";
import { dayKey } from "@/lib/progression";
import { formatMoney } from "@/lib/economy";
import { useT } from "@/components/i18n";

type Bot = { id: number; lane: number; x: number; vx: number; born: number; life: number; gold: boolean; dead: number | null; fall: number };
type Phase = "idle" | "countdown" | "playing" | "done";
type Stats = { score: number; hits: number; shots: number; heads: number; combo: number; best: number; escaped: number };
type Pop = { id: number; x: number; y: number; text: string; tone: "gold" | "head" | "body" };
type Hole = { id: number; x: number; y: number };

/** Three lanes from far to near: baseline (% of the range height) and scale. */
const LANES = [{ y: 47, s: 0.5 }, { y: 66, s: 0.74 }, { y: 90, s: 1 }] as const;
const BOT_H = 36; // bot height at scale 1 (% of the range height)
const COVER_H = 11; // cover height at scale 1
const RISE_MS = 170;
const FALL_MS = 450;
const GOLD_SHARE = 0.08;
/** Difficulty for the elapsed share of the round (0 → 1): bots stay up less, come more often and strafe more. */
const ramp = (p: number) => ({ life: 1750 - 800 * p, max: p < 0.3 ? 2 : p < 0.65 ? 3 : 4, gap: 650 - 330 * p, strafe: 0.15 + 0.55 * p });
const freshStats = (): Stats => ({ score: 0, hits: 0, shots: 0, heads: 0, combo: 0, best: 0, escaped: 0 });

/** Training bot: a plain target robot (original design), labelled BOT. Head and body are separate hit zones. */
function BotFigure({ gold }: { gold: boolean }) {
  const metal = gold ? "#e9c25c" : "#7d869b";
  const light = gold ? "#fff0b8" : "#a9b1c4";
  const dark = gold ? "#7a5c1c" : "#353b4b";
  const accent = gold ? "#fff7d6" : "#ffa31a";
  return (
    <svg viewBox="0 0 60 110" className="h-full w-auto overflow-visible" aria-hidden="true">
      <g data-part="body">
        <rect x="18" y="76" width="9" height="34" rx="3" fill={dark} />
        <rect x="33" y="76" width="9" height="34" rx="3" fill={dark} />
        <rect x="2" y="36" width="9" height="30" rx="4.5" fill={dark} />
        <rect x="49" y="36" width="9" height="30" rx="4.5" fill={dark} />
        <rect x="25" y="25" width="10" height="8" fill={dark} />
        <path d="M13 34 Q30 27 47 34 L51 62 Q51 74 42 78 L18 78 Q9 74 9 62 Z" fill={metal} />
        <path d="M15 35 Q30 29 45 35 L46 40 Q30 34 14 40 Z" fill={light} opacity=".55" />
        <circle cx="30" cy="51" r="9.5" fill="none" stroke={accent} strokeWidth="2.2" />
        <circle cx="30" cy="51" r="3.2" fill={accent} />
        <text x="30" y="71.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill={dark} fontFamily="sans-serif">BOT</text>
      </g>
      <g data-part="head">
        <rect x="27.5" y="-1" width="5" height="6" rx="1.5" fill={dark} />
        <rect x="17" y="3" width="26" height="24" rx="8" fill={metal} />
        <rect x="19" y="5" width="22" height="5" rx="2.5" fill={light} opacity=".5" />
        <rect x="20" y="12" width="20" height="7" rx="3.5" fill={accent} />
      </g>
    </svg>
  );
}

/** Range pistol (original design), drawn side-on with the barrel to the left. */
function RangePistol({ flashRef }: { flashRef: React.RefObject<SVGGElement | null> }) {
  return (
    <svg viewBox="0 0 240 190" className="h-auto w-full overflow-visible drop-shadow-[0_18px_30px_rgba(0,0,0,.6)]" aria-hidden="true">
      <g ref={flashRef} opacity="0">
        <path d="M22 57 L-26 40 L2 54 L-34 62 L2 66 L-22 84 L22 70 Z" fill="#ffd36b" />
        <path d="M22 59 L-6 52 L6 60 L-10 66 L22 67 Z" fill="#fff6dc" />
      </g>
      {/* slide */}
      <rect x="22" y="42" width="160" height="34" rx="6" fill="#2a2f3e" />
      <rect x="26" y="44" width="152" height="6" rx="3" fill="#41485d" />
      {[146, 153, 160, 167].map((x) => <rect key={x} x={x} y="52" width="3" height="18" rx="1.5" fill="#1b1f2a" />)}
      <rect x="14" y="52" width="10" height="16" rx="2" fill="#1b1f2a" />
      <rect x="40" y="38" width="7" height="6" rx="1.5" fill="#1b1f2a" />
      <rect x="168" y="37" width="10" height="7" rx="1.5" fill="#1b1f2a" />
      <text x="62" y="66" fontSize="11" fontWeight="900" fill="#ffffff" opacity=".28" fontFamily="sans-serif" letterSpacing="2">SKN-9</text>
      {/* frame, trigger and grip */}
      <path d="M36 76 L184 76 L184 96 L64 96 Q52 96 48 88 Z" fill="#1c1f29" />
      <rect x="66" y="80" width="70" height="4" rx="2" fill="#ffa31a" />
      <path d="M104 96 Q102 124 126 124 L140 124 L140 116 L128 116 Q114 116 114 96 Z" fill="#1c1f29" />
      <path d="M120 96 Q126 108 124 114" stroke="#5b6378" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M140 84 L190 84 L210 172 Q212 186 198 188 L160 188 Q146 188 144 174 Z" fill="#1c1f29" />
      <path d="M152 100 L184 100 L198 168 L164 168 Z" fill="#262a36" />
      {[0, 1, 2, 3, 4].map((n) => <rect key={n} x={160 + n * 2.6} y={110 + n * 11} width="26" height="3" rx="1.5" fill="#1c1f29" />)}
      <rect x="146" y="176" width="58" height="8" rx="3" fill="#ffa31a" />
      {/* glove */}
      <path d="M150 92 Q140 120 150 150 Q166 196 236 190 L240 120 Q214 96 186 92 Z" fill="#14161d" />
      <path d="M134 104 Q128 112 136 118 L176 120 Q186 116 182 106 Z" fill="#1d2029" />
      <path d="M140 120 Q132 130 140 136 L178 136 Q186 130 180 122 Z" fill="#1d2029" />
      <path d="M144 137 Q138 146 146 152 L180 150 Q186 144 180 138 Z" fill="#1d2029" />
    </svg>
  );
}

export function TargetRush() {
  const tx = useT();
  const { state, hydrated, finishAim } = useDemo();
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [now, setNow] = useState(0);
  const [stats, setStats] = useState<Stats>(freshStats);
  const [ammo, setAmmo] = useState(AIM_MAG);
  const [reloading, setReloading] = useState(false);
  const [pops, setPops] = useState<Pop[]>([]);
  const [holes, setHoles] = useState<Hole[]>([]);
  const [result, setResult] = useState<AimResult | null>(null);
  const [touch, setTouch] = useState(false);

  const bots = useRef<Bot[]>([]);
  const start = useRef(0);
  const lastSpawn = useRef(0);
  const lastFrame = useRef(0);
  const nextId = useRef(1);
  const scoreRef = useRef(0);
  const ammoRef = useRef(AIM_MAG);
  const reloadRef = useRef(false);
  const reloadTimer = useRef<number | null>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const gunRef = useRef<HTMLDivElement>(null);
  const gunKickRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<SVGGElement>(null);

  const today = dayKey();
  const aim = state.aim?.day === today ? state.aim : { best: state.aim?.best ?? 0, rewarded: 0, plays: 0 };
  const runsLeft = Math.max(0, AIM_REWARDED_RUNS - aim.rewarded);

  const stopReload = () => {
    if (reloadTimer.current) window.clearTimeout(reloadTimer.current);
    reloadTimer.current = null;
    reloadRef.current = false;
    setReloading(false);
  };

  const begin = () => {
    stopReload();
    bots.current = [];
    scoreRef.current = 0;
    ammoRef.current = AIM_MAG;
    setAmmo(AIM_MAG);
    setStats(freshStats());
    setPops([]); setHoles([]); setResult(null);
    setNow(0);
    setCount(3);
    setPhase("countdown");
    sfx.click();
  };

  // 3-2-1 countdown
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) { start.current = performance.now(); lastSpawn.current = 0; setPhase("playing"); sfx.reload(); return; }
    sfx.tick();
    const t = window.setTimeout(() => setCount((c) => c - 1), 700);
    return () => window.clearTimeout(t);
  }, [phase, count]);

  const end = useCallback(() => {
    stopReload();
    bots.current = [];
    setPhase("done");
    const r = finishAim(scoreRef.current);
    setResult(r);
    if (r.reward > 0) sfx.win(); else sfx.lose();
  }, [finishAim]);

  const reload = useCallback(() => {
    if (reloadRef.current || ammoRef.current === AIM_MAG) return;
    reloadRef.current = true;
    setReloading(true);
    sfx.reload();
    gunKickRef.current?.animate(
      [{ transform: "translateY(0) rotate(0deg)" }, { transform: "translateY(26%) rotate(-24deg)", offset: 0.35 }, { transform: "translateY(26%) rotate(-24deg)", offset: 0.7 }, { transform: "translateY(0) rotate(0deg)" }],
      { duration: AIM_RELOAD_MS, easing: "ease-in-out" }
    );
    reloadTimer.current = window.setTimeout(() => {
      ammoRef.current = AIM_MAG;
      setAmmo(AIM_MAG);
      reloadRef.current = false;
      reloadTimer.current = null;
      setReloading(false);
    }, AIM_RELOAD_MS);
  }, []);

  // R reloads during a round.
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "r" || e.key === "R") { e.preventDefault(); reload(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, reload]);

  useEffect(() => () => { if (reloadTimer.current) window.clearTimeout(reloadTimer.current); }, []);

  // Game loop: timer, spawning, strafing and bots that drop back behind cover.
  useEffect(() => {
    if (phase !== "playing") return;
    // A ~60 fps timer rather than requestAnimationFrame, so the round keeps its pace where frames are throttled.
    let timer = 0;
    lastFrame.current = performance.now();
    const spawn = (t: number, d: ReturnType<typeof ramp>) => {
      lastSpawn.current = t;
      const lane = Math.random() < 0.3 ? 0 : Math.random() < 0.55 ? 1 : 2;
      let x = 12 + Math.random() * 76;
      for (let i = 0; i < 6 && bots.current.some((b) => b.lane === lane && Math.abs(b.x - x) < 14); i++) x = 12 + Math.random() * 76;
      const gold = Math.random() < GOLD_SHARE;
      const strafe = Math.random() < d.strafe;
      const speed = (7 + Math.random() * 12) * (gold ? 1.5 : 1) * (lane === 0 ? 0.7 : 1);
      bots.current.push({ id: nextId.current++, lane, x, vx: strafe ? (Math.random() < 0.5 ? -speed : speed) : 0, born: t, life: gold ? d.life * 0.75 : d.life, gold, dead: null, fall: 1 });
    };
    const step = () => {
      const t = performance.now();
      const elapsed = t - start.current;
      if (elapsed >= AIM_DURATION_MS) { window.clearInterval(timer); setNow(t); end(); return; }
      const dt = Math.min(0.05, (t - lastFrame.current) / 1000);
      lastFrame.current = t;
      const d = ramp(elapsed / AIM_DURATION_MS);
      let escaped = 0;
      bots.current = bots.current.filter((b) => {
        if (b.dead !== null) return t - b.dead < FALL_MS;
        if (t - b.born >= b.life) { escaped++; return false; }
        if (b.vx) {
          b.x += b.vx * dt;
          if (b.x < 8 || b.x > 92) { b.vx = -b.vx; b.x = Math.max(8, Math.min(92, b.x)); }
        }
        return true;
      });
      if (escaped) setStats((s) => ({ ...s, combo: 0, escaped: s.escaped + escaped }));
      if (bots.current.filter((b) => b.dead === null).length < d.max && t - lastSpawn.current > d.gap) spawn(t, d);
      setNow(t);
    };
    timer = window.setInterval(step, 16);
    return () => window.clearInterval(timer);
  }, [phase, end]);

  /** Moves the crosshair and turns the pistol towards it. */
  const aimAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const arena = arenaRef.current;
    if (!arena) return;
    if (e.pointerType === "touch") { if (!touch) setTouch(true); } else if (touch) setTouch(false);
    const r = arena.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (crossRef.current) crossRef.current.style.transform = `translate(${x}px, ${y}px)`;
    if (gunRef.current) {
      const px = r.width * 0.93;
      const py = r.height * 1.02;
      const deg = (Math.atan2(y - py, x - px) * 180) / Math.PI;
      let rot = deg - 180;
      if (rot < -180) rot += 360;
      rot = Math.max(4, Math.min(62, rot));
      gunRef.current.style.transform = `translateX(${(x / r.width - 0.6) * 9}%) rotate(${rot}deg)`;
    }
  };

  const fire = (e: React.PointerEvent<HTMLDivElement>) => {
    aimAt(e);
    if (phase !== "playing") return;
    e.preventDefault();
    if (reloadRef.current) { sfx.empty(); return; }
    if (ammoRef.current <= 0) { reload(); return; }
    ammoRef.current -= 1;
    setAmmo(ammoRef.current);
    sfx.shot();
    gunKickRef.current?.animate([{ transform: "translate(0,0) rotate(0deg)" }, { transform: "translate(7%, 3%) rotate(9deg)" }, { transform: "translate(0,0) rotate(0deg)" }], { duration: 150, easing: "ease-out" });
    flashRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 70 });

    const r = arenaRef.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    const part = (e.target as Element).closest("[data-part]");
    const botEl = part?.closest("[data-bot]");
    const bot = botEl ? bots.current.find((b) => b.id === Number(botEl.getAttribute("data-bot")) && b.dead === null) : undefined;
    if (bot && part) {
      const head = part.getAttribute("data-part") === "head";
      const pts = bot.gold ? (head ? AIM_POINTS.goldHead : AIM_POINTS.gold) : head ? AIM_POINTS.head : AIM_POINTS.body;
      bot.dead = performance.now();
      bot.fall = px < bot.x ? 1 : -1;
      scoreRef.current += pts;
      setStats((s) => { const combo = s.combo + 1; return { ...s, score: scoreRef.current, hits: s.hits + 1, shots: s.shots + 1, heads: s.heads + (head ? 1 : 0), combo, best: Math.max(s.best, combo) }; });
      const id = nextId.current++;
      setPops((p) => [...p.slice(-6), { id, x: px, y: py, text: head ? `+${pts} ${tx("HEADSHOT")}` : `+${pts}`, tone: bot.gold ? "gold" : head ? "head" : "body" }]);
      markerRef.current?.animate([{ opacity: 1, transform: "scale(1.5)" }, { opacity: 1, transform: "scale(1)", offset: 0.3 }, { opacity: 0, transform: "scale(1)" }], { duration: 260 });
      if (markerRef.current) markerRef.current.style.color = head ? "#ff4d4d" : "#ffffff";
      if (head) { sfx.headshot(); arenaRef.current?.animate([{ transform: "translate(0,0)" }, { transform: "translate(3px,-2px)" }, { transform: "translate(-2px,2px)" }, { transform: "translate(0,0)" }], { duration: 140 }); }
      else sfx.hit();
      if (bot.gold) sfx.coin();
    } else {
      setStats((s) => ({ ...s, shots: s.shots + 1, combo: 0 }));
      const id = nextId.current++;
      setHoles((h) => [...h.slice(-20), { id, x: px, y: py }]);
    }
    if (ammoRef.current === 0) reload();
  };

  const accuracy = stats.shots ? Math.round((stats.hits / stats.shots) * 100) : 0;
  const elapsed = phase === "playing" && now ? Math.min(AIM_DURATION_MS, now - start.current) : phase === "done" ? AIM_DURATION_MS : 0;
  const left = AIM_DURATION_MS - elapsed;
  const secs = Math.ceil(left / 1000);
  const playing = phase === "playing";

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#11131a]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/[.07] px-4 py-3 text-sm">
          <span className="flex items-center gap-1.5 font-black tabular-nums"><Timer size={15} className="text-[#ffa31a]" />{secs}{tx(" s")}</span>
          <span className="font-black tabular-nums">{tx("Score")} <span className="text-[#ffa31a]">{stats.score}</span></span>
          <span className="tabular-nums text-white/55">{tx("Accuracy")} {accuracy}%</span>
          <span className="tabular-nums text-white/55">{tx("Headshots")} {stats.heads}</span>
          <span className="tabular-nums text-white/55">{tx("Combo")} ×{stats.combo}</span>
          <div className="ml-auto h-1.5 w-28 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#ffa31a]" style={{ width: `${(left / AIM_DURATION_MS) * 100}%` }} /></div>
        </div>
        <div
          ref={arenaRef}
          className="relative aspect-[4/5] touch-none select-none overflow-hidden sm:aspect-[16/10]"
          style={{ cursor: playing && !touch ? "none" : "default", background: "linear-gradient(#1c2030 0%, #151826 44%, #0e1018 44.2%, #0b0c12 100%)" }}
          onPointerDown={fire}
          onPointerMove={aimAt}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* back wall: panels and lamps */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[44%]" style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 1px, transparent 1px 12.5%), radial-gradient(ellipse at 20% 0%, rgba(255,214,140,.16), transparent 45%), radial-gradient(ellipse at 80% 0%, rgba(255,214,140,.16), transparent 45%)" }} />
          <div className="pointer-events-none absolute inset-x-0 top-[6%] flex justify-center"><span className="rounded border border-[#ffa31a]/30 bg-black/30 px-3 py-0.5 text-[10px] font-black uppercase tracking-[.3em] text-[#ffa31a]/70">{tx("Training range · bots only")}</span></div>
          {/* floor perspective */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%]" style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.03) 0 1px, transparent 1px 9%), linear-gradient(90deg, transparent 49.8%, rgba(255,163,26,.12) 49.8% 50.2%, transparent 50.2%)" }} />

          {/* bullet holes */}
          {holes.map((h) => <span key={h.id} className="pointer-events-none absolute z-[1] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 shadow-[0_0_0_2px_rgba(255,255,255,.12)] [animation:fade-out_2.4s_forwards]" style={{ left: `${h.x}%`, top: `${h.y}%` }} />)}

          {/* lanes: bots behind each cover */}
          {LANES.map((lane, li) => {
            const coverH = COVER_H * lane.s;
            const botH = BOT_H * lane.s;
            return (
              <div key={li} className="contents">
                <div className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ height: `${lane.y}%` }}>
                  {bots.current.filter((b) => b.lane === li).map((b) => {
                    const age = now - b.born;
                    const rest = b.life - age;
                    const down = b.dead !== null ? 0 : age < RISE_MS ? 1 - age / RISE_MS : rest < RISE_MS ? 1 - Math.max(0, rest) / RISE_MS : 0;
                    const dying = b.dead !== null ? Math.min(1, (now - b.dead) / FALL_MS) : 0;
                    return (
                      <div
                        key={b.id}
                        data-bot={b.id}
                        className="absolute bottom-0"
                        style={{
                          left: `${b.x}%`,
                          height: `${(botH / lane.y) * 100}%`,
                          transform: `translateX(-50%) translateY(${down * 100 + dying * 35}%) rotate(${dying * 75 * b.fall}deg)`,
                          transformOrigin: "50% 100%",
                          opacity: 1 - dying * 0.9,
                          pointerEvents: b.dead !== null || down > 0.45 ? "none" : "auto",
                          filter: b.gold ? "drop-shadow(0 0 10px rgba(246,212,119,.7))" : b.dead !== null ? "brightness(1.6)" : undefined
                        }}
                      >
                        <BotFigure gold={b.gold} />
                      </div>
                    );
                  })}
                </div>
                <div
                  className="absolute inset-x-0"
                  style={{
                    top: `${lane.y - coverH}%`, height: `${coverH}%`,
                    background: li === 2
                      ? "linear-gradient(#3a3f50, #23262f)"
                      : li === 1 ? "linear-gradient(#323646, #1f222b)" : "linear-gradient(#2b2f3d, #1b1d26)",
                    boxShadow: "0 -1px 0 rgba(255,255,255,.12) inset, 0 10px 20px rgba(0,0,0,.45)"
                  }}
                >
                  <div className="absolute inset-x-0 top-0 h-[16%]" style={{ backgroundImage: "repeating-linear-gradient(135deg, #ffa31a 0 10px, #1a1206 10px 20px)", opacity: li === 2 ? 0.75 : 0.35 }} />
                </div>
              </div>
            );
          })}

          {/* score pops */}
          {pops.map((p) => (
            <motion.span key={p.id} initial={{ opacity: 1, y: 0, scale: 1.15 }} animate={{ opacity: 0, y: -40, scale: 1 }} transition={{ duration: 0.7 }} onAnimationComplete={() => setPops((list) => list.filter((x) => x.id !== p.id))} className={`pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap text-lg font-black drop-shadow ${p.tone === "gold" ? "text-[#f6d477]" : p.tone === "head" ? "text-[#ff5c5c]" : "text-white"}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.text}</motion.span>
          ))}

          {/* pistol */}
          <div ref={gunRef} className="pointer-events-none absolute bottom-[-7%] right-[-3%] z-10 w-[46%] sm:w-[30%]" style={{ transformOrigin: "88% 92%", transform: "rotate(24deg)" }}>
            <div ref={gunKickRef} style={{ transformOrigin: "80% 80%" }}><RangePistol flashRef={flashRef} /></div>
          </div>

          {/* ammo */}
          {phase !== "idle" && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg bg-black/50 px-3 py-2 backdrop-blur">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/45">{reloading ? tx("Reloading…") : tx("Ammo")}</div>
              <div className="flex items-end gap-2">
                <span className={`display text-3xl font-black tabular-nums leading-none ${ammo <= 3 && !reloading ? "text-[#ff5c5c]" : "text-white"}`}>{reloading ? "—" : ammo}</span>
                <span className="pb-0.5 text-sm text-white/40">/{AIM_MAG}</span>
              </div>
              <div className="mt-1 flex gap-[3px]">{Array.from({ length: AIM_MAG }, (_, i) => <span key={i} className={`h-2.5 w-1 rounded-sm ${i < ammo && !reloading ? "bg-[#ffa31a]" : "bg-white/15"}`} />)}</div>
            </div>
          )}

          {/* crosshair (mouse only) */}
          <div ref={crossRef} className={`pointer-events-none absolute left-0 top-0 z-30 ${playing && !touch ? "" : "hidden"}`}>
            <div className="relative -translate-x-1/2 -translate-y-1/2">
              <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
                {[["M17 2 V12"], ["M17 22 V32"], ["M2 17 H12"], ["M22 17 H32"]].map(([d]) => <path key={d} d={d} stroke="#000" strokeOpacity=".6" strokeWidth="4" />)}
                {[["M17 2 V12"], ["M17 22 V32"], ["M2 17 H12"], ["M22 17 H32"]].map(([d]) => <path key={`c${d}`} d={d} stroke="#7dff9b" strokeWidth="2" />)}
                <circle cx="17" cy="17" r="1.6" fill="#7dff9b" />
              </svg>
              <div ref={markerRef} className="absolute inset-0 opacity-0" style={{ color: "#fff" }}>
                <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M8 8 L13 13 M26 8 L21 13 M8 26 L13 21 M26 26 L21 21" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
              </div>
            </div>
          </div>

          {phase === "countdown" && <div className="absolute inset-0 z-30 grid place-items-center"><motion.span key={count} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display text-8xl font-black text-[#ffa31a]">{count || tx("Go!")}</motion.span></div>}

          {phase === "idle" && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-[#0d0e14]/55 p-6 text-center backdrop-blur-[2px]">
              <div className="max-w-sm">
                <div className="mx-auto h-24 w-fit"><BotFigure gold={false} /></div>
                <h2 className="display mt-2 text-4xl font-black">{tx("Target rush")}</h2>
                <p className="mt-2 text-white/65">{tx("Training bots pop up from behind cover for 30 seconds. Shoot them before they duck: headshots count double and gold bots are worth more.")}</p>
                <p className="mt-2 text-sm text-white/45">{tx("{0}-round magazine · press R or keep shooting when empty to reload", [AIM_MAG])}</p>
                <button type="button" disabled={!hydrated} onPointerDown={(e) => e.stopPropagation()} onClick={begin} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#ffa31a] px-7 py-3 text-lg font-black text-[#1a1206] shadow-[0_0_30px_rgba(255,163,26,.35)] transition hover:bg-[#ffb84d] disabled:opacity-50"><Play size={19} />{tx("Play — free")}</button>
              </div>
            </div>
          )}

          {phase === "done" && result && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-[#0d0e14]/80 p-6 text-center backdrop-blur-sm">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-sm">
                <p className="text-xs font-black uppercase tracking-[.2em] text-white/50">{tx("Round over")}</p>
                <div className="display text-7xl font-black text-[#ffa31a]">{stats.score}</div>
                <p className="text-white/60">{tx("{0} bots down · {1} headshots · {2}% accuracy · best combo ×{3}", [stats.hits, stats.heads, accuracy, stats.best])}</p>
                {result.best && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f6d477]/15 px-3 py-1 text-sm font-bold text-[#f6d477]"><Trophy size={14} />{tx("New personal best!")}</p>}
                <p className="mt-3 text-lg font-bold">
                  {result.rewarded
                    ? result.reward > 0 ? tx("+{0} demo balance", [formatMoney(result.reward)]) : tx("No reward this time: reach {0} points for the first one.", [aimTiers[aimTiers.length - 1].min])
                    : tx("Rewarded rounds used up for today — playing for your best score.")}
                </p>
                {result.rewarded && <p className="text-sm text-white/45">{tx("{0} rewarded rounds left today", [result.runsLeft])}</p>}
                <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={begin} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#ffa31a] px-6 py-3 font-black text-[#1a1206] hover:bg-[#ffb84d]"><RotateCcw size={17} />{tx("Play again")}</button>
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
                <tr key={t.min} className={`border-t border-white/[.06] ${stats.score >= t.min && phase !== "idle" ? "text-[#ffa31a]" : ""}`}>
                  <td className="py-2">{tx("{0}+ points", [t.min])}</td>
                  <td className="py-2 text-right font-bold tabular-nums">{formatMoney(t.reward)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#171923] p-5">
          <h3 className="mb-2 flex items-center gap-2 font-black"><Crosshair size={16} className="text-[#ffa31a]" />{tx("Points")}</h3>
          <table className="w-full text-sm"><tbody>
            {([["Bot · body", AIM_POINTS.body], ["Bot · head", AIM_POINTS.head], ["Gold bot · body", AIM_POINTS.gold], ["Gold bot · head", AIM_POINTS.goldHead]] as const).map(([label, pts]) => (
              <tr key={label} className="border-t border-white/[.06]"><td className="py-1.5">{tx(label)}</td><td className="py-1.5 text-right font-bold tabular-nums text-[#ffa31a]">+{pts}</td></tr>
            ))}
          </tbody></table>
          <p className="mt-2 text-xs text-white/45">{tx("Cover stops bullets. A bot that ducks before you hit it breaks your combo.")}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#171923] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Personal best")}</div><div className="text-2xl font-black tabular-nums">{hydrated ? aim.best : "—"}</div></div>
          <div className="rounded-xl border border-white/10 bg-[#171923] p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-white/40">{tx("Paid rounds left")}</div><div className="text-2xl font-black tabular-nums">{hydrated ? `${runsLeft}/${AIM_REWARDED_RUNS}` : "—"}</div></div>
        </div>
        <p className="px-1 text-xs text-white/40">{tx("Free to play, no entry cost. The targets are training bots, not players. Rewards are demo balance with no real value. With an account, your best score appears in the player ranking.")}</p>
      </aside>
    </div>
  );
}
