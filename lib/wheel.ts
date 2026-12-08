// Prize wheels. Spins are earned (Target rush, battle pass, admin) — they can never be bought.
// Every segment's probability is fixed and shown before spinning; the wheel's slices are drawn exactly
// proportional to those probabilities. The prize is decided before the animation starts.
import { cases, skins } from "@/lib/data/catalog";
import { tierOf, type Tier } from "@/lib/odds";

export type WheelKind = "basic" | "gold";

export type WheelPrize =
  | { kind: "coins"; amount: number; chance: number; color: string }
  | { kind: "item"; tier: Tier; chance: number; color: string }
  | { kind: "case"; band: [number, number]; chance: number; color: string }
  | { kind: "spin"; wheel: WheelKind; count: number; chance: number; color: string };

/** What a spin actually paid. */
export type WheelWin =
  | { kind: "coins"; amount: number }
  | { kind: "item"; skinId: string; tier: Tier }
  | { kind: "case"; caseId: string }
  | { kind: "spin"; wheel: WheelKind; count: number };

/** Chances in %, each wheel adds up to 100. */
export const wheels: Record<WheelKind, { name: string; prizes: WheelPrize[] }> = {
  basic: {
    name: "Prize wheel",
    prizes: [
      { kind: "coins", amount: 500, chance: 24, color: "#3a4157" },
      { kind: "item", tier: "Restricted", chance: 17, color: "#8847ff" },
      { kind: "coins", amount: 1500, chance: 16, color: "#4b5472" },
      { kind: "case", band: [0, 0.35], chance: 12, color: "#2f7a5a" },
      { kind: "item", tier: "Classified", chance: 10, color: "#d32ce6" },
      { kind: "coins", amount: 5000, chance: 8, color: "#c27a12" },
      { kind: "spin", wheel: "gold", count: 1, chance: 4, color: "#b8892a" },
      { kind: "item", tier: "Covert", chance: 8.7, color: "#eb4b4b" },
      { kind: "item", tier: "Gold", chance: 0.3, color: "#f6d477" }
    ]
  },
  gold: {
    name: "Gold wheel",
    prizes: [
      { kind: "item", tier: "Classified", chance: 24, color: "#d32ce6" },
      { kind: "coins", amount: 10000, chance: 20, color: "#c27a12" },
      { kind: "case", band: [0.55, 0.95], chance: 18, color: "#2f7a5a" },
      { kind: "item", tier: "Covert", chance: 22, color: "#eb4b4b" },
      { kind: "coins", amount: 30000, chance: 10, color: "#e0a024" },
      { kind: "spin", wheel: "basic", count: 3, chance: 4, color: "#4b5472" },
      { kind: "item", tier: "Gold", chance: 2, color: "#f6d477" }
    ]
  }
};

const byPrice = [...cases].sort((a, b) => a.coinCost - b.coinCost);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Picks a segment by its probability and turns it into a concrete prize. */
export function spin(kind: WheelKind): { index: number; win: WheelWin } {
  const prizes = wheels[kind].prizes;
  let roll = Math.random() * 100;
  let index = prizes.length - 1;
  for (let i = 0; i < prizes.length; i++) {
    if (roll < prizes[i].chance) { index = i; break; }
    roll -= prizes[i].chance;
  }
  const p = prizes[index];
  if (p.kind === "coins") return { index, win: { kind: "coins", amount: p.amount } };
  if (p.kind === "spin") return { index, win: { kind: "spin", wheel: p.wheel, count: p.count } };
  if (p.kind === "case") {
    const lo = Math.floor(byPrice.length * p.band[0]);
    const hi = Math.max(lo + 1, Math.floor(byPrice.length * p.band[1]));
    return { index, win: { kind: "case", caseId: pick(byPrice.slice(lo, hi)).id } };
  }
  return { index, win: { kind: "item", skinId: pick(skins.filter((s) => tierOf(s) === p.tier)).id, tier: p.tier } };
}

/** Start and end angle (degrees, clockwise from the top) of each segment. */
export function segments(kind: WheelKind) {
  let a = 0;
  return wheels[kind].prizes.map((p) => { const start = a; a += (p.chance / 100) * 360; return { start, end: a, prize: p }; });
}
