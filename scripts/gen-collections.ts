// Generates lib/data/collection-cases.ts: themed knife, glove and premium cases with fixed odds.
// Run: npx tsx --tsconfig tsconfig.json scripts/gen-collections.ts
//
// Each case = a themed set of knives/gloves (the "gold" share) plus four fillers. Inside the gold share an
// item's chance falls with its price (weight ∝ price^-0.8), so the dearest knife is the rarest. Fillers are
// the catalogue items closest to set fractions of the average gold value, so a miss still returns something.
// The price is derived from the odds in catalog.ts (expected value ÷ 95%), like the community cases.
import fs from "node:fs";
import { skins } from "../lib/data/catalog";
import { referencePrices } from "../lib/data/prices";
import type { Skin, SkinTone } from "../types/catalog";

type Group = "knife" | "glove" | "premium";
type Def = { id: string; name: string; tag: string; tone: SkinTone; icon: string; group: Group; description: string; gold: number; pick: (s: Skin) => boolean; max?: number };

const price = (s: Skin) => referencePrices[s.id]?.price ?? 0;
const isGlove = (s: Skin) => /Gloves|Wraps/.test(s.weapon);
const isKnife = (s: Skin) => !!s.goldTier && !isGlove(s);
const w = (name: string) => (s: Skin) => s.weapon === name;
const finish = (...names: string[]) => (s: Skin) => isKnife(s) && names.includes(s.name);
const camo = ["Safari Mesh", "Scorched", "Boreal Forest", "Urban Masked", "Forest DDPAT", "Night Stripe", "Rust Coat", "Stained"];

const defs: Def[] = [
  // ---- knife cases
  { id: "budget-blades", name: "BUDGET BLADES", tag: "KNIFE 10%", tone: "lime", icon: "✂", group: "knife", gold: 10, description: "The cheapest knives in the catalogue — a real shot at a blade for little.", pick: (s) => isKnife(s) && price(s) < 70 },
  { id: "camo-cutters", name: "CAMO CUTTERS", tag: "CAMO", tone: "lime", icon: "◬", group: "knife", gold: 9, description: "Safari Mesh, Scorched, Boreal Forest and other field finishes on every knife.", pick: (s) => isKnife(s) && camo.includes(s.name) },
  { id: "karambit-club", name: "KARAMBIT CLUB", tag: "KARAMBIT", tone: "red", icon: "☾", group: "knife", gold: 7, description: "Every Karambit in SKINOVA, from Safari Mesh to Ruby.", pick: w("Karambit") },
  { id: "m9-arsenal", name: "M9 ARSENAL", tag: "M9 BAYONET", tone: "blue", icon: "⚔", group: "knife", gold: 8, description: "M9 Bayonets only — Doppler, Fade, Tiger Tooth, Lore and more.", pick: w("M9 Bayonet") },
  { id: "butterfly-effect", name: "BUTTERFLY EFFECT", tag: "BUTTERFLY", tone: "violet", icon: "❦", group: "knife", gold: 7, description: "Every Butterfly Knife finish in the catalogue.", pick: w("Butterfly Knife") },
  { id: "bayonet-line", name: "BAYONET LINE", tag: "BAYONET", tone: "orange", icon: "†", group: "knife", gold: 9, description: "Classic Bayonets from Safari Mesh up to Gamma Doppler.", pick: w("Bayonet") },
  { id: "flip-side", name: "FLIP SIDE", tag: "FLIP KNIFE", tone: "blue", icon: "⟲", group: "knife", gold: 10, description: "Flip Knives only, from field camo to Gamma Doppler.", pick: w("Flip Knife") },
  { id: "talon-strike", name: "TALON STRIKE", tag: "TALON", tone: "gold", icon: "✶", group: "knife", gold: 8, description: "Talon Knives — Doppler, Marble Fade, Tiger Tooth and more.", pick: w("Talon Knife") },
  { id: "doppler-lab", name: "DOPPLER LAB", tag: "DOPPLER", tone: "violet", icon: "◉", group: "knife", gold: 9, description: "Doppler and Gamma Doppler finishes across every knife type.", pick: finish("Doppler", "Gamma Doppler") },
  { id: "fade-room", name: "FADE ROOM", tag: "FADE", tone: "orange", icon: "◐", group: "knife", gold: 9, description: "Fade knives only: pink, purple and gold gradients.", pick: finish("Fade") },
  { id: "tiger-den", name: "TIGER DEN", tag: "TIGER TOOTH", tone: "gold", icon: "≋", group: "knife", gold: 9, description: "Tiger Tooth on every blade that has it.", pick: finish("Tiger Tooth") },
  { id: "marble-hall", name: "MARBLE HALL", tag: "MARBLE FADE", tone: "red", icon: "◈", group: "knife", gold: 8, description: "Marble Fade knives, from Gut Knife to Karambit.", pick: finish("Marble Fade") },
  { id: "lore-keeper", name: "LORE KEEPER", tag: "LORE", tone: "gold", icon: "♜", group: "knife", gold: 9, description: "The Lore finish on every knife that carries it.", pick: finish("Lore") },
  { id: "crimson-night", name: "CRIMSON NIGHT", tag: "RED KNIVES", tone: "red", icon: "✚", group: "knife", gold: 9, description: "Crimson Web, Slaughter and Autotronic: the red knife finishes.", pick: finish("Crimson Web", "Slaughter", "Autotronic") },
  { id: "steel-classics", name: "STEEL CLASSICS", tag: "STEEL", tone: "blue", icon: "⚒", group: "knife", gold: 9, description: "Blue Steel, Case Hardened, Damascus Steel and other metal finishes.", pick: finish("Blue Steel", "Case Hardened", "Damascus Steel", "Black Laminate", "Bright Water", "Ultraviolet") },
  { id: "new-blades", name: "NEW BLADES", tag: "MODERN", tone: "lime", icon: "⟡", group: "knife", gold: 9, description: "Classic, Nomad, Skeleton, Survival, Paracord and Kukri knives.", pick: (s) => ["Classic Knife", "Nomad Knife", "Skeleton Knife", "Survival Knife", "Paracord Knife", "Kukri Knife"].includes(s.weapon) },
  // ---- glove cases
  { id: "sport-pack", name: "SPORT PACK", tag: "SPORT GLOVES", tone: "violet", icon: "✋", group: "glove", gold: 9, description: "Sport Gloves only — Omega, Nocts, Vice, Superconductor, Pandora's Box…", pick: w("Sport Gloves") },
  { id: "driver-seat", name: "DRIVER SEAT", tag: "DRIVER GLOVES", tone: "red", icon: "⊛", group: "glove", gold: 10, description: "Driver Gloves from Overtake to Crimson Weave.", pick: w("Driver Gloves") },
  { id: "moto-garage", name: "MOTO GARAGE", tag: "MOTO GLOVES", tone: "lime", icon: "⚙", group: "glove", gold: 10, description: "Moto Gloves — POW!, Polygon, Spearmint, Cool Mint and more.", pick: w("Moto Gloves") },
  { id: "specialist-ops", name: "SPECIALIST OPS", tag: "SPECIALIST", tone: "orange", icon: "◎", group: "glove", gold: 10, description: "Specialist Gloves from Buckshot to Emerald Web.", pick: w("Specialist Gloves") },
  { id: "wrapped-up", name: "WRAPPED UP", tag: "HAND WRAPS", tone: "blue", icon: "▤", group: "glove", gold: 10, description: "Hand Wraps only: Duct Tape, Overprint, Slaughter, Leather…", pick: w("Hand Wraps") },
  { id: "cheap-gloves", name: "CHEAP GLOVES", tag: "GLOVES 12%", tone: "lime", icon: "✌", group: "glove", gold: 12, description: "The most affordable gloves: Hydra, Broken Fang, Overtake, POW! and more.", pick: (s) => isGlove(s) && !!s.goldTier && price(s) < 60 },
  { id: "glove-vault", name: "GLOVE VAULT", tag: "TOP GLOVES", tone: "gold", icon: "♔", group: "glove", gold: 10, description: "Only gloves above $500 — Pandora's Box, Superconductor, Cool Mint, Emerald Web…", pick: (s) => isGlove(s) && !!s.goldTier && price(s) >= 500 },
  // ---- premium cases
  { id: "diamond", name: "DIAMOND", tag: "HIGH ROLLER", tone: "blue", icon: "◆", group: "premium", gold: 14, description: "Knives and gloves worth $900 or more, with Covert rifles as fillers.", pick: (s) => !!s.goldTier && price(s) >= 900 },
  { id: "obsidian", name: "OBSIDIAN", tag: "DARK LUXE", tone: "violet", icon: "⬢", group: "premium", gold: 12, description: "Dark, rare finishes: Doppler, Gamma Doppler, Ultraviolet and Black Laminate above $300.", pick: (s) => isKnife(s) && ["Doppler", "Gamma Doppler", "Ultraviolet", "Black Laminate", "Night"].includes(s.name) && price(s) >= 300 },
  { id: "golden-hour", name: "GOLDEN HOUR", tag: "FADE & LORE", tone: "gold", icon: "☀", group: "premium", gold: 13, description: "Fade and Lore knives above $250 — the warm, golden finishes.", pick: (s) => isKnife(s) && ["Fade", "Lore", "Tiger Tooth"].includes(s.name) && price(s) >= 250 },
  { id: "emerald-crown", name: "EMERALD CROWN", tag: "GREEN", tone: "lime", icon: "♕", group: "premium", gold: 13, description: "Green treasures: Gamma Doppler knives and Emerald gloves.", pick: (s) => !!s.goldTier && (/Gamma Doppler|Emerald|Spearmint|Cool Mint/.test(s.name)) && price(s) >= 100 },
  { id: "black-card", name: "BLACK CARD", tag: "TOP 8", tone: "gold", icon: "♠", group: "premium", gold: 16, description: "The eight most valuable knives and gloves in SKINOVA. Expensive, and honest about it.", pick: (s) => !!s.goldTier, max: 8 }
];

const nonGold = skins.filter((s) => !s.goldTier && price(s) > 0.05);
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
const out = defs.map((d) => {
  let golds = skins.filter((s) => s.goldTier && d.pick(s) && price(s) > 0).sort((a, b) => price(b) - price(a));
  if (d.max) golds = golds.slice(0, d.max);
  // At most 10 knives/gloves per case, spread evenly over the price range (always keeps the top item).
  if (golds.length > 10) golds = Array.from({ length: 10 }, (_, i) => golds[Math.round((i * (golds.length - 1)) / 9)]);
  if (golds.length < 2) throw new Error(`${d.id}: only ${golds.length} items`);
  const G = d.gold / 100;
  const weights = golds.map((s) => price(s) ** -0.8);
  const wsum = weights.reduce((a, b) => a + b, 0);
  const goldOdds = golds.map((s, i) => [s.id, round((G * 100 * weights[i]) / wsum, 3)] as [string, number]);
  const goldEv = golds.reduce((a, s, i) => a + (weights[i] / wsum) * price(s), 0); // average gold value
  // Fillers worth set fractions of the average gold item; shares 40/30/20/10 of the remaining chance.
  const targets = [0.03, 0.07, 0.13, 0.25].map((f) => f * goldEv);
  const used = new Set<string>();
  const fillers = targets.map((t) => {
    const best = nonGold.filter((s) => !used.has(s.weapon)).sort((a, b) => Math.abs(Math.log(price(a) / t)) - Math.abs(Math.log(price(b) / t)))[0];
    used.add(best.weapon);
    return best;
  });
  const shares = [0.4, 0.3, 0.2, 0.1];
  const fillOdds = fillers.map((s, i) => [s.id, round((1 - G) * 100 * shares[i], 3)] as [string, number]);
  const odds = [...fillOdds, ...goldOdds];
  const total = odds.reduce((a, [, c]) => a + c, 0);
  odds[0][1] = round(odds[0][1] + (100 - total), 3); // exact 100
  return { id: d.id, name: d.name, tag: d.tag, tone: d.tone, icon: d.icon, group: d.group, description: d.description, cover: golds[0].id, odds };
});

const body = out.map((c) => `  {
    id: ${JSON.stringify(c.id)}, name: ${JSON.stringify(c.name)}, tag: ${JSON.stringify(c.tag)}, tone: ${JSON.stringify(c.tone)}, icon: ${JSON.stringify(c.icon)}, group: ${JSON.stringify(c.group)},
    description: ${JSON.stringify(c.description)},
    cover: ${JSON.stringify(c.cover)},
    odds: [${c.odds.map(([id, ch]) => `[${JSON.stringify(id)}, ${ch}]`).join(", ")}]
  }`).join(",\n");
fs.writeFileSync("lib/data/collection-cases.ts", `import type { CommunitySpec } from "@/lib/data/community-cases";

// Generated by scripts/gen-collections.ts — themed knife, glove and premium cases with fixed odds.
// The knife/glove share is split so the dearest item is the rarest; prices come from the odds (≈95% return).
export const collectionSpecs: CommunitySpec[] = [
${body}
];
`);
for (const c of out) {
  const ev = c.odds.reduce((a, [id, ch]) => a + (ch / 100) * (referencePrices[id]?.price ?? 0), 0);
  console.log(c.id.padEnd(18), `$${(ev / 0.95).toFixed(2)}`.padStart(10), `${c.odds.length} items`);
}
