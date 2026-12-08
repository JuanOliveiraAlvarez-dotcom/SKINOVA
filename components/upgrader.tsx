"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowUpCircle, Check, ChevronsUp, FastForward, Info, RotateCcw, Search, Target, X, Zap } from "lucide-react";
import { inventoryValue, skinById, useDemo } from "@/components/demo-store";
import { confetti, sfx } from "@/components/fx";
import { rarityColor } from "@/components/price";
import { BOOST, DEFUSE, DefuseKit, SAVED, UpgradeWheel, WIN, type WheelSpin } from "@/components/upgrade-wheel";
import { formatMoney, itemValue } from "@/lib/economy";
import {
  MAX_UPGRADE_CHANCE, MAX_UPGRADE_INPUTS, UPGRADE_BOOST_MULT, UPGRADE_BOOST_ZONE, UPGRADE_DEFUSE_ZONE, UPGRADE_EDGE,
  UPGRADE_MAX_KITS, boostedChance, pickKit, upgradeChance, upgradeTargets, upgradeZones
} from "@/lib/trade";
import type { Skin } from "@/types/catalog";
import { WEARS, wearName, type Wear } from "@/lib/wear";
import { useT } from "@/components/i18n";

type Sort = "high" | "low";
const ranges = [
  { id: "all", label: "All", min: 0, max: Infinity },
  { id: "x2", label: "×1–2", min: 0, max: 2 },
  { id: "x5", label: "×2–5", min: 2, max: 5 },
  { id: "x10", label: "×5–10", min: 5, max: 10 },
  { id: "x10-100", label: "×10–100", min: 10, max: 100 },
  { id: "x100+", label: "×100+", min: 100, max: Infinity }
] as const;
const chancePresets = [75, 50, 30, 15, 5, 1];

function chanceColor(c: number) {
  return c >= 50 ? WIN : c >= 20 ? "#ffd23f" : c >= 8 ? "#ff8540" : "#ff4d6d";
}

/** Item card used in both lists: rarity glow, render, name, price and an optional badge. */
function UpCard({ skin, value, selected, disabled, onClick, badge, badgeColor, wear }: {
  skin: Skin; value: number; selected: boolean; disabled?: boolean; onClick: () => void; badge?: string; badgeColor?: string; wear?: Wear | null;
}) {
  const tx = useT();
  const color = rarityColor(skin);
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-pressed={selected}
      className={`group relative flex flex-col overflow-hidden rounded-xl border p-2 pb-2.5 text-left transition duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8ad3e] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 ${selected ? "border-transparent" : "border-white/[.05] hover:border-white/15"}`}
      style={{ background: `radial-gradient(90% 70% at 50% 30%, ${color}26, transparent 70%), #0f1913`, boxShadow: selected ? `0 0 0 2px ${color}, 0 10px 24px -12px ${color}` : undefined }}
    >
      {badge && <span className="absolute left-1.5 top-1.5 z-10 rounded px-1.5 py-0.5 text-[10px] font-black tabular-nums" style={{ color: badgeColor, background: `${badgeColor}1f` }}>{badge}</span>}
      {selected && <span className="absolute right-1.5 top-1.5 z-10 grid h-5 w-5 place-items-center rounded-full text-[#0a120d]" style={{ background: color }}><Check size={12} strokeWidth={3.5} /></span>}
      <div className="relative flex h-16 items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
        <img src={skin.image} alt="" loading="lazy" className="h-14 w-full object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,.7)] transition duration-300 group-hover:scale-110" />
      </div>
      <div className="mt-1 truncate text-[10px] font-semibold text-white/45">{skin.weapon}</div>
      <div className="truncate text-xs font-bold text-white/85">{skin.name}</div>
      <div className="mt-1 flex items-center justify-between gap-1"><span className="text-xs font-black tabular-nums text-[#e8ad3e]">{formatMoney(value)}</span>{wear && <span className="rounded bg-white/[.07] px-1 text-[9px] font-black text-white/60" title={tx(wearName[wear])}>{wear}</span>}</div>
      <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color }} />
    </button>
  );
}

/** The big cards on each side of the wheel. */
function StageCard({ title, color, empty, children, onClear }: { title: string; color: string; empty: string; children?: React.ReactNode; onClear?: () => void }) {
  const tx = useT();
  return (
    <div className="relative flex min-h-[230px] flex-col overflow-hidden rounded-2xl border border-white/[.07] p-3 md:min-h-[300px] md:p-4" style={{ background: `radial-gradient(80% 60% at 50% 45%, ${color}22, transparent 70%), linear-gradient(180deg, #161823, #0c1510)` }}>
      <div className="banner-floor pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-60" style={{ ["--floor" as string]: `${color}30` }} aria-hidden="true" />
      <div className="relative flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-[.2em]" style={{ color }}>{tx(title)}</span>
        {onClear && <button type="button" onClick={onClear} className="grid h-6 w-6 place-items-center rounded-md text-white/40 hover:bg-white/10 hover:text-white" aria-label={tx("Clear {0}", [title.toLowerCase()])}><X size={14} /></button>}
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
        {children ?? <><div className="grid h-20 w-20 place-items-center rounded-2xl border border-dashed border-white/15 text-white/25"><Target size={30} /></div><p className="mt-3 max-w-[180px] text-xs text-white/40">{empty}</p></>}
      </div>
    </div>
  );
}

export function Upgrader() {
  const tx = useT();
  const { state, hydrated, upgrade, settleReveal } = useDemo();
  const [inputs, setInputs] = useState<string[]>([]);
  // "Upgrade this item" from the collection: /upgrade?items=uid,uid preselects them (up to 5 you still own).
  const preselected = useRef(false);
  useEffect(() => {
    if (!hydrated || preselected.current) return;
    preselected.current = true;
    const ids = new URLSearchParams(window.location.search).get("items")?.split(",") ?? [];
    const valid = ids.filter((id) => state.inventory.some((i) => i.uid === id)).slice(0, 5);
    if (valid.length) setInputs(valid);
  }, [hydrated, state.inventory]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [invQuery, setInvQuery] = useState("");
  const [invSort, setInvSort] = useState<Sort>("high");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("low");
  const [range, setRange] = useState<(typeof ranges)[number]["id"]>("all");
  const [wearFilter, setWearFilter] = useState<Wear | "all">("all");
  const [spin, setSpin] = useState<WheelSpin | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** What went into the running/finished spin, so the left card keeps showing it. */
  const [staked, setStaked] = useState<{ items: { uid: string; skin: Skin; value: number }[]; value: number } | null>(null);

  const owned = useMemo(() => state.inventory.map((i) => ({ ...i, skin: skinById.get(i.skinId)!, value: itemValue(i.skinId, i.wear) })), [state.inventory]);
  const inputValue = inventoryValue(state.inventory.filter((i) => inputs.includes(i.uid)));
  const targets = useMemo(() => (inputValue > 0 ? upgradeTargets(inputValue) : []), [inputValue]);
  const target = targetId ? targets.find((t) => t.key === targetId) ?? null : null;
  const boost = !!state.upgradeBoost;
  const baseChance = target ? upgradeChance(inputValue, target.value) : 0;
  const chance = boost ? boostedChance(baseChance) : baseChance;
  const spinning = !!spin && !spin.done;
  const selected = owned.filter((i) => inputs.includes(i.uid)).sort((a, b) => b.value - a.value);

  const invList = useMemo(() => {
    const q = invQuery.trim().toLowerCase();
    return owned.filter((i) => !q || `${i.skin.weapon} ${i.skin.name}`.toLowerCase().includes(q)).sort((a, b) => (invSort === "high" ? b.value - a.value : a.value - b.value));
  }, [owned, invQuery, invSort]);
  const targetList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const r = ranges.find((x) => x.id === range)!;
    return targets
      .filter((t) => !q || `${t.skin.weapon} ${t.skin.name}`.toLowerCase().includes(q))
      .filter((t) => wearFilter === "all" || t.wear === wearFilter)
      .filter((t) => { const m = t.value / inputValue; return m > r.min && m <= r.max; })
      .sort((a, b) => (sort === "low" ? a.value - b.value : b.value - a.value))
      .slice(0, 120);
  }, [targets, query, range, sort, inputValue, wearFilter]);

  // A changed selection invalidates a target that is no longer valid.
  useEffect(() => { if (targetId && !targets.some((t) => t.key === targetId)) setTargetId(null); }, [targets, targetId]);

  const reset = () => { if (!spinning && spin) { setSpin(null); setStaked(null); } };
  const toggle = (uid: string) => {
    if (spinning) return;
    reset(); sfx.click();
    setInputs((cur) => (cur.includes(uid) ? cur.filter((x) => x !== uid) : cur.length >= MAX_UPGRADE_INPUTS ? cur : [...cur, uid]));
  };
  const pickTarget = (id: string) => { if (spinning) return; reset(); sfx.click(); setTargetId(id === targetId ? null : id); };
  /** Target whose chance is closest to the wanted one. */
  const pickChance = (want: number) => {
    if (spinning || !targets.length) return;
    const ch = (t: (typeof targets)[number]) => (boost ? boostedChance(t.chance) : t.chance);
    const best = [...targets].sort((a, b) => Math.abs(ch(a) - want) - Math.abs(ch(b) - want))[0];
    reset(); setTargetId(best.key); sfx.click();
  };
  const pickMultiplier = (m: number) => {
    if (spinning || !targets.length) return;
    const goal = inputValue * m;
    const best = [...targets].sort((a, b) => Math.abs(a.value - goal) - Math.abs(b.value - goal))[0];
    reset(); setTargetId(best.key); sfx.click();
  };
  const go = () => {
    if (!target || spinning) return;
    setError(null);
    const res = upgrade(inputs, target.skin.id, target.wear);
    if ("error" in res) { setError(res.error); return; }
    setStaked({ items: selected, value: inputValue });
    setInputs([]);
    setSpin({ ...res, done: false });
  };
  // Leaving the page mid-spin still pays the prize (the store also settles it on reload).
  const spinRef = useRef<WheelSpin | null>(null);
  spinRef.current = spin;
  const settleRef = useRef(settleReveal);
  settleRef.current = settleReveal;
  // Empty deps: runs only on unmount (settleReveal is a new function on every render).
  useEffect(() => () => { const s = spinRef.current; if (s && !s.done) settleRef.current(s.revealId); }, []);

  /** The wheel animation ended. */
  const advance = () => finish();

  /** The wheel stopped (or was skipped): pay the prize now, so the result, collection and balance agree. */
  const finish = () => {
    if (!spin || spin.done) return;
    settleReveal(spin.revealId);
    if (spin.outcome === "win") { sfx.win(); confetti([WIN, "#a8ffd6", "#ffffff"], 140); }
    else if (spin.outcome === "boost") { sfx.reveal(3); confetti([BOOST, "#a9d0ff", "#ffffff"], 70); }
    else if (spin.outcome === "defuse") { sfx.coin(); confetti([DEFUSE, "#fff1a8", "#ffffff"], 70); }
    else if (spin.saved) { sfx.reveal(2); confetti([SAVED, "#ffd9a0", "#ffffff"], 50); }
    else sfx.lose();
    setSpin({ ...spin, done: true });
  };

  if (!hydrated) return <p className="text-white/50">{tx("Loading…")}</p>;
  if (!state.inventory.length && !spin) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-14 text-center">
        <ArrowUpCircle size={34} className="mx-auto text-white/25" />
        <p className="mt-2 font-semibold text-white/70">{tx("You need items in your collection first.")}</p>
        <Link href="/" className="mt-3 inline-block rounded-lg bg-[#e8ad3e] px-4 py-2 text-sm font-bold text-[#1a1306]">{tx("Open a case")}</Link>
      </div>
    );
  }

  const shownTarget = spin ? spin.target : target?.skin ?? null;
  const shownChance = spin ? spin.chance : chance;
  const shownWear = spin ? spin.targetWear ?? null : target?.wear ?? null;
  const shownValue = spin ? spin.targetValue ?? itemValue(spin.target.id) : target?.value ?? 0;
  // Defuse kits (extra lives) and whether one covers the current stake.
  const kits = hydrated ? state.defuseKits ?? [] : [];
  const kitCovers = inputValue > 0 && pickKit(kits, inputValue) >= 0;
  // While the wheel turns, the counter shows the kits held before the spin, so it can't give the result away.
  const kitCount = spin && !spin.done ? spin.kitsLeft - (spin.kitEarned ? 1 : 0) + (spin.saved ? 1 : 0) : kits.length;
  const tColor = shownTarget ? rarityColor(shownTarget) : WIN;
  const mult = target && inputValue ? target.value / inputValue : 0;
  // What can happen, shown before confirming. Zones: [0, win) win · then Boost · then Defuse · rest loses.

  const loseChance = Math.max(0, 100 - chance - UPGRADE_BOOST_ZONE - UPGRADE_DEFUSE_ZONE);
  // Win, plus the Defuse zone: the items come back now and the kit can give them back once more later.
  const expectedBack = target ? (chance / 100) * target.value + 2 * (UPGRADE_DEFUSE_ZONE / 100) * inputValue : 0;
  const notEnough = selected.length > 0 && targets.length === 0;
  const left = spin && staked ? staked.items : selected;
  const leftValue = spin && staked ? staked.value : inputValue;
  const burnt = !!spin?.done && spin.outcome !== "defuse" && !spin.saved;

  return (
    <div className="space-y-4">
      {/* ---------- stage ---------- */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[.07] bg-[#0a120d] p-3 md:p-5" aria-label={tx("Upgrade")}>
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(520px 300px at 50% 40%, ${spin?.done ? (spin.outcome === "lose" ? "#ff4d4d" : spin.outcome === "boost" ? BOOST : spin.outcome === "defuse" ? DEFUSE : WIN) : WIN}1c, transparent 70%)` }} />
        <div className="relative grid grid-cols-2 items-center gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)_minmax(0,1fr)] lg:gap-5">
          {/* your items */}
          <StageCard title={spin ? tx("Staked") : tx("Your items · {0}/{1}", [selected.length, MAX_UPGRADE_INPUTS])} color="#e8ad3e" empty={tx("Pick up to {0} items from your collection below.", [MAX_UPGRADE_INPUTS])} onClear={selected.length && !spinning ? () => { setInputs([]); reset(); } : undefined}>
            {left.length ? (
              <>
                <div className="relative h-28 w-full md:h-36" style={{ perspective: 600 }}>
                  {left.slice(0, 3).reverse().map((i, k, arr) => {
                    const d = arr.length - 1 - k; // 0 = front
                    return (
                      <motion.div key={i.uid} initial={{ opacity: 0, y: 20 }} animate={{ opacity: (burnt ? 0.3 : 1) - d * 0.25, y: -d * 14, x: d * 34, rotateY: -d * 18, scale: 1 - d * 0.14 }} className="absolute inset-0 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                        <img src={i.skin.image} alt={`${i.skin.weapon} | ${i.skin.name}`} className={`float-3d h-full w-[85%] object-contain drop-shadow-[0_14px_16px_rgba(0,0,0,.8)] ${burnt ? "grayscale" : ""}`} style={{ animationDelay: `${d * -1.2}s` }} />
                      </motion.div>
                    );
                  })}
                </div>
                <div className="mt-2 w-full truncate text-xs font-bold text-white/70">{left.length === 1 ? `${left[0].skin.weapon} | ${left[0].skin.name}` : tx("{0} items", [left.length])}</div>
                <div className="text-xl font-black tabular-nums text-[#e8ad3e] md:text-2xl">{formatMoney(leftValue)}</div>
              </>
            ) : undefined}
          </StageCard>

          {/* target */}
          <div className="lg:order-last">
            <StageCard title={tx("Target")} color={tColor} empty={tx("Choose a target, or use a chance preset.")} onClear={target && !spin ? () => setTargetId(null) : undefined}>
              {shownTarget ? (
                <>
                  <div className="relative flex h-28 w-full items-center justify-center md:h-36">
                    <span className="absolute h-24 w-24 rounded-full opacity-50 blur-3xl" style={{ background: tColor }} />
                    {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
                    <motion.img key={shownTarget.id} initial={{ scale: 0.6, opacity: 0, rotateY: -60 }} animate={{ scale: 1, opacity: spin?.done && spin.outcome !== "win" ? 0.35 : 1, rotateY: 0 }} src={shownTarget.image} alt="" className={`float-3d relative h-full w-[90%] object-contain drop-shadow-[0_14px_16px_rgba(0,0,0,.8)] ${spin?.done && spin.outcome !== "win" ? "grayscale" : ""}`} />
                  </div>
                  <div className="mt-2 w-full truncate text-[11px] font-semibold text-white/45">{shownTarget.weapon}</div>
                  <div className="w-full truncate text-sm font-black" style={{ color: tColor }}>{shownTarget.name}</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="text-xl font-black tabular-nums md:text-2xl">{formatMoney(shownValue)}</span>
                    {shownWear && <span className="rounded-md bg-white/[.07] px-1.5 py-0.5 text-[11px] font-black text-white/70" title={tx(wearName[shownWear])}>{shownWear}</span>}
                    {mult > 0 && !spin && <span className="rounded-md bg-white/[.07] px-1.5 py-0.5 text-[11px] font-black tabular-nums text-white/70">×{mult.toFixed(2)}</span>}
                  </div>
                </>
              ) : undefined}
            </StageCard>
          </div>

          {/* wheel + controls */}
          <div className="col-span-2 flex flex-col items-center lg:col-span-1">
            {boost && !spin && <motion.span animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 1.6 }} className="mb-2 flex items-center gap-1 rounded-full bg-[#4e9dff]/15 px-2.5 py-1 text-[11px] font-black uppercase text-[#4e9dff] ring-1 ring-[#4e9dff]/40"><Zap size={12} className="fill-[#4e9dff]" />{tx(" Boost ×")}{UPGRADE_BOOST_MULT}{tx(" active")}</motion.span>}
            <div className="w-full max-w-[340px]">
              <UpgradeWheel chance={shownChance} target={shownTarget} spin={spin} onDone={advance} />
            </div>
            {spinning && <button type="button" onClick={finish} className="mt-2 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-white/50 hover:bg-white/5 hover:text-white"><FastForward size={13} />{tx(" Skip animation")}</button>}
            <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[10px] font-black uppercase tracking-wide">
              <span className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-1" style={{ color: WIN }}><span className="h-2 w-2 rounded-full" style={{ background: WIN }} />{tx("Win ")}{shownChance > 0 ? `${shownChance.toFixed(2)}%` : "—"}</span>
              <span className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-1" style={{ color: BOOST }} title={tx("Next upgrade ×{0} chance", [UPGRADE_BOOST_MULT])}><span className="h-2 w-2 rounded-full" style={{ background: BOOST }} />{tx("Boost ")}{UPGRADE_BOOST_ZONE}%</span>
              <span className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-1" style={{ color: DEFUSE }} title={tx("Bottom zone: you keep your items and earn a defuse kit — an extra life for a later miss")}><span className="h-2 w-2 rounded-full" style={{ background: DEFUSE }} />{tx("Defuse ")}{UPGRADE_DEFUSE_ZONE}%</span>
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-xl border px-3 py-1.5" style={{ borderColor: kitCount ? `${SAVED}66` : "rgba(255,255,255,.08)", background: kitCount ? `${SAVED}14` : "rgba(0,0,0,.25)" }} title={kitCount && !(spin && !spin.done) ? tx("Each kit saves one miss for a stake up to: {0}", [kits.map((k) => formatMoney(k)).join(", ")]) : tx("Land on the Defuse zone to earn a kit")}>
              <DefuseKit className={`h-6 w-6 ${kitCount ? "" : "opacity-40 grayscale"}`} blink={kitCount > 0} />
              <span className="text-xs font-black uppercase tracking-wide" style={{ color: kitCount ? SAVED : "rgba(255,255,255,.45)" }}>{tx("Defuse kit {0}", [kitCount])}</span>
              <span className="text-[10px] font-bold text-white/40">/ {UPGRADE_MAX_KITS}</span>
            </div>
            {kits.length > 0 && inputValue > 0 && !spin && <p className="mt-1 text-center text-[10px] font-bold" style={{ color: kitCovers ? SAVED : "rgba(255,255,255,.45)" }}>{kitCovers ? tx("If this upgrade misses, a kit keeps your items.") : tx("Your kits cover stakes up to {0} — this one is bigger.", [formatMoney(Math.max(...kits))])}</p>}
          </div>
        </div>

        {/* action row */}
        <div className="relative mx-auto mt-4 max-w-2xl">
          <AnimatePresence mode="wait">
            {spin?.done ? (
              <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
                {spin.outcome === "win" && <><div className="display text-3xl font-black" style={{ color: WIN }}>{tx("Upgrade won!")}</div><p className="text-sm text-white/55">{spin.target.weapon} | {spin.target.name}{spin.targetWear ? ` (${wearName[spin.targetWear]})` : ""} · {formatMoney(spin.targetValue ?? itemValue(spin.target.id))}{tx(" — added to your collection.")}</p></>}
                {spin.outcome === "boost" && !spin.saved && <><div className="display text-3xl font-black" style={{ color: BOOST }}>{tx("Boost!")}</div><p className="text-sm text-white/55">{tx("The items are gone, but your next upgrade gets ×")}{UPGRADE_BOOST_MULT}{tx(" chance (max ")}{MAX_UPGRADE_CHANCE}%).</p></>}
                {spin.outcome === "defuse" && <><div className="display text-3xl font-black" style={{ color: DEFUSE }}>{tx("Defuse kit!")}</div><p className="text-sm text-white/55">{spin.kitEarned ? tx("Your items are back and you earned a defuse kit: the next upgrade that misses won't cost you anything ({0} kits now).", [spin.kitsLeft]) : tx("Your items are back.")}</p></>}
                {spin.saved && <><div className="display text-3xl font-black" style={{ color: SAVED }}>{tx("Defuse kit used!")}</div><p className="text-sm text-white/55">{tx("The upgrade missed, but a defuse kit saved it: your items are back in your collection. Kits left: {0}.", [spin.kitsLeft])}</p></>}
                {spin.outcome === "lose" && !spin.saved && <><div className="display text-3xl font-black text-white/85">{tx("Not this time")}</div><p className="text-sm text-white/50">{tx("The needle stopped at ")}{spin.roll.toFixed(2)}{tx(" — outside every zone. The items used were lost.")}</p></>}
                {spin.boosted && <p className="mt-1 text-[11px] text-[#4e9dff]">{tx("This spin used your Boost.")}</p>}
                <p className="mx-auto mt-2 max-w-md rounded-lg bg-black/30 px-3 py-1.5 text-[11px] tabular-nums text-white/50">
                  {(() => { const z = upgradeZones(spin.chance); return <>{tx("Roll ")}<b className="text-white">{spin.roll.toFixed(2)}</b>{tx(" · win ")}{z.winFrom.toFixed(2)}{tx("–100 and 0–")}{z.winTo.toFixed(2)}{tx(" · boost ")}{z.boostFrom.toFixed(2)}–{z.boostTo.toFixed(2)}{tx(" · defuse ")}{z.defuseFrom}–{z.defuseTo}{tx(" · lose elsewhere")}</>; })()}
                </p>
                <button type="button" onClick={() => { setSpin(null); setStaked(null); }} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-black uppercase tracking-wide hover:border-white/40"><RotateCcw size={15} />{tx(" New upgrade")}</button>
              </motion.div>
            ) : (
              <motion.div key="controls" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="mr-1 text-[10px] font-black uppercase tracking-[.16em] text-white/35">{tx("Chance")}</span>
                  {chancePresets.map((c) => (
                    <button key={c} type="button" disabled={!targets.length || spinning} onClick={() => pickChance(c)} className="rounded-lg border border-white/10 bg-white/[.03] px-2.5 py-1.5 text-xs font-black tabular-nums transition hover:bg-white/[.08] disabled:opacity-30" style={{ color: chanceColor(c) }}>{c}%</button>
                  ))}
                  <span className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
                  <span className="mr-1 text-[10px] font-black uppercase tracking-[.16em] text-white/35">{tx("Multiplier")}</span>
                  {[1.5, 2, 5, 10, 50, 100].map((m) => (
                    <button key={m} type="button" disabled={!targets.length || spinning} onClick={() => pickMultiplier(m)} className="rounded-lg border border-white/10 bg-white/[.03] px-2.5 py-1.5 text-xs font-black text-white/80 transition hover:bg-white/[.08] disabled:opacity-30">×{m}</button>
                  ))}
                </div>
                {target && !spinning && (
                  <div className="mt-3 rounded-xl border border-white/[.07] bg-black/30 p-3" aria-label={tx("What can happen")}>
                    <div className="mb-2 flex items-center justify-between text-[10px] font-black uppercase tracking-[.16em] text-white/40"><span>{tx("What can happen")}</span><span>{tx("one roll · 0–100")}</span></div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4">
                      {[
                        { c: WIN, label: "Win", p: chance, note: `${formatMoney(target.value)} item` },
                        { c: BOOST, label: "Boost", p: UPGRADE_BOOST_ZONE, note: `next ×${UPGRADE_BOOST_MULT} chance` },
                        { c: DEFUSE, label: "Defuse kit", p: UPGRADE_DEFUSE_ZONE, note: "items back + extra life" },
                        { c: "#ff6b6b", label: "Lose", p: loseChance, note: kitCovers ? "a kit keeps your items" : "items are used" }
                      ].map((o) => (
                        <div key={o.label} className="rounded-lg bg-white/[.03] px-2 py-1.5" style={{ boxShadow: `inset 0 2px 0 ${o.c}` }}>
                          <div className="flex items-baseline justify-between gap-1"><span className="font-bold" style={{ color: o.c }}>{tx(o.label)}</span><span className="font-black tabular-nums">{o.p.toFixed(2)}%</span></div>
                          <div className="truncate text-[10px] text-white/45">{tx(o.note)}</div>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-white/45">{tx("You put in ")}<b className="text-white/80">{formatMoney(inputValue)}</b>{tx(". Average value back per spin ≈ ")}<b className="text-white/80">{formatMoney(Math.round(expectedBack))}</b> ({inputValue ? ((expectedBack / inputValue) * 100).toFixed(1) : "0"}{tx("%). A probability is not a promise: every roll is independent.")}</p>
                  </div>
                )}
                {notEnough && <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[#ffd23f]"><AlertTriangle size={13} />{tx(" No item in the catalogue gives at least a 1% chance for ")}{formatMoney(inputValue)}{tx(". Add more items.")}</p>}
                <button type="button" onClick={go} disabled={!target || spinning} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-4 text-base font-black uppercase tracking-[.08em] text-[#04150c] shadow-[0_14px_36px_-12px_rgba(63,209,140,.9)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none" style={{ background: `linear-gradient(180deg, #7af5b8, ${WIN} 55%, #23a86a)` }}>
                  <ChevronsUp size={20} />
                  {spinning ? tx("Rolling…") : target ? tx("Upgrade · {0}% chance", [chance.toFixed(2)]) : selected.length ? tx("Choose a target") : tx("Choose your items")}
                </button>
                {error && <p role="alert" className="mt-2 rounded-lg border border-red-400/25 bg-red-950/30 px-3 py-2 text-center text-sm text-red-200">{tx(error)}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ---------- lists ---------- */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[.07] bg-[#111c15] p-3 md:p-4" aria-labelledby="up-inv">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 id="up-inv" className="mr-auto text-sm font-black uppercase tracking-[.1em]">{tx("Your collection ")}<span className="font-semibold text-white/40">· {owned.length}</span></h2>
            <label className="relative w-full sm:w-44"><span className="sr-only">{tx("Search your items")}</span><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full py-1.5 pl-8 text-sm" placeholder={tx("Search…")} value={invQuery} onChange={(e) => setInvQuery(e.target.value)} /></label>
            <select aria-label={tx("Sort your items")} className="field py-1.5 text-sm" value={invSort} onChange={(e) => setInvSort(e.target.value as Sort)}><option value="high">{tx("Price ↓")}</option><option value="low">{tx("Price ↑")}</option></select>
          </div>
          <div className="grid max-h-[520px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 xl:grid-cols-5">
            {invList.map((i) => {
              const on = inputs.includes(i.uid);
              return <UpCard key={i.uid} skin={i.skin} value={i.value} wear={i.wear} selected={on} disabled={spinning || (!on && inputs.length >= MAX_UPGRADE_INPUTS)} onClick={() => toggle(i.uid)} />;
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-white/[.07] bg-[#111c15] p-3 md:p-4" aria-labelledby="up-target">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 id="up-target" className="mr-auto text-sm font-black uppercase tracking-[.1em]">{tx("Choose a target ")}{inputValue > 0 && <span className="font-semibold text-white/40">· {targets.length}</span>}</h2>
            <label className="relative w-full sm:w-44"><span className="sr-only">{tx("Search targets")}</span><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" /><input className="field w-full py-1.5 pl-8 text-sm" placeholder={tx("Search…")} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <select aria-label={tx("Filter targets by wear")} className="field py-1.5 text-sm" value={wearFilter} onChange={(e) => setWearFilter(e.target.value as Wear | "all")}><option value="all">{tx("Any wear")}</option>{WEARS.map((w) => <option key={w} value={w}>{tx(wearName[w])}</option>)}</select>
            <select aria-label={tx("Sort targets")} className="field py-1.5 text-sm" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="low">{tx("Price ↑")}</option><option value="high">{tx("Price ↓")}</option></select>
          </div>
          {inputValue === 0 ? (
            <div className="grid h-[200px] place-items-center rounded-xl border border-dashed border-white/10 text-center text-sm text-white/40">{tx("Select items from your collection to see what you can aim for.")}</div>
          ) : (
            <>
              <div className="no-scrollbar mb-3 flex gap-1 overflow-x-auto">
                {ranges.map((r) => <button key={r.id} type="button" onClick={() => setRange(r.id)} className={`shrink-0 rounded-lg px-3 py-1 text-xs font-black transition ${range === r.id ? "bg-[#3fd18c] text-[#04150c]" : "bg-white/[.04] text-white/55 hover:text-white"}`}>{tx(r.label)}</button>)}
              </div>
              <div className="grid max-h-[476px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 xl:grid-cols-5">
                {targetList.map((t) => {
                  const c = boost ? boostedChance(t.chance) : t.chance;
                  return <UpCard key={t.key} skin={t.skin} value={t.value} wear={t.wear} selected={targetId === t.key} disabled={spinning} onClick={() => pickTarget(t.key)} badge={`${c.toFixed(c < 10 ? 2 : 1)}%`} badgeColor={chanceColor(c)} />;
                })}
              </div>
              {targetList.length === 0 && <p className="py-6 text-center text-sm text-white/45">{tx("Nothing in this range for ")}{formatMoney(inputValue)}.</p>}
            </>
          )}
        </section>
      </div>

      <p className="flex items-start gap-1.5 text-xs text-white/45"><Info size={13} className="mt-0.5 shrink-0" />{tx("Win chance = your value ÷ target value × ")}{UPGRADE_EDGE}{tx(" (max ")}{MAX_UPGRADE_CHANCE}{tx("%). The green zone is centred at the top; the bonus zones sit in the losing part so they never lower your win chance: Boost (")}{UPGRADE_BOOST_ZONE}{tx("%, right after the green zone) and the striped Defuse zone at the bottom (")}{UPGRADE_DEFUSE_ZONE}{tx("%): landing there gives your items back and earns a defuse kit, an extra life (max ")}{UPGRADE_MAX_KITS}{tx("). When an upgrade misses or lands on Boost and you hold a kit, the kit is spent and your items come back. A kit only covers stakes up to the value it was earned with. On average you get back about 98% of what you put in, never more than 100%. Demo dollars only.")}</p>
    </div>
  );
}
