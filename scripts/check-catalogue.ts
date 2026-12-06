// Sanity checks for catalogue data: run with `npx tsx scripts/check-catalogue.ts`.
import fs from "node:fs";
import { cases, skins } from "../lib/data/catalog";
import { weaponCategory, skinCategories } from "../lib/data/categories";
import { events } from "../lib/data/events";
import { caseOdds, casePools, categoryProfiles } from "../lib/odds";
import { referencePrices } from "../lib/data/prices";
import { CASE_MARGIN, caseBaseValue } from "../lib/economy";

const errors: string[] = [];
const ids = new Set<string>();
for (const s of skins) {
  if (ids.has(s.id)) errors.push(`duplicate item id ${s.id}`);
  ids.add(s.id);
  if (!fs.existsSync(`public${s.image}`)) errors.push(`missing image ${s.image}`);
}
const caseIds = new Set<string>();
for (const c of cases) {
  if (caseIds.has(c.id)) errors.push(`duplicate case id ${c.id}`);
  caseIds.add(c.id);
  if (!fs.existsSync(`public${c.image}`)) errors.push(`missing case art ${c.image}`);
  for (const id of c.featuredSkinIds) if (!ids.has(id)) errors.push(`${c.id} references unknown item ${id}`);
  if (c.eventId && !events.some((e) => e.id === c.eventId)) errors.push(`${c.id} unknown event ${c.eventId}`);
  const o = caseOdds(c);
  const total = o.pools.reduce((sum, p) => sum + p.chance, 0) + o.cash.reduce((sum, x) => sum + x.chance, 0);
  if (Math.abs(total - 100) > 1e-6) errors.push(`${c.id} odds sum to ${total}`);
}
for (const cat of skinCategories) {
  const n = skins.filter((s) => weaponCategory(s.weapon) === cat).length;
  console.log(cat.padEnd(14), n);
  if (n === 0) errors.push(`no items in ${cat}`);
}
const unknownWeapons = [...new Set(skins.map((s) => s.weapon))].filter((w) => weaponCategory(w) === "Rifles" && !/AK|M4|Galil|FAMAS|AUG|SG|AWP|SSG|SCAR|G3/.test(w));
if (unknownWeapons.length) errors.push(`weapons defaulting to Rifles: ${unknownWeapons.join(", ")}`);
for (const c of cases) console.log(`${String(c.coinCost).padStart(6)}  ${c.id.padEnd(18)} ${casePools(c).map((p) => `${p.tier}:${p.fromCatalogue ? "cat" : p.items.length}`).join(" ")}`);
console.log(`${skins.length} items, ${cases.length} cases, ${events.length} events`);
for (const s of skins) if (!referencePrices[s.id]) errors.push(`${s.id} has no reference price`);
// Prices are whole demo cents, so allow one cent of rounding.
for (const c of cases) if (c.coinCost < caseBaseValue(c) * CASE_MARGIN - 1) errors.push(`${c.id} costs less than its expected value × margin — rerun scripts/price-cases.ts`);
// Balance: every case returns its category target (± 1 point), always below 100 % — also in battles (items only).
console.log("category  case               price    return  items-only  tilt   Mil/Res/Cla/Cov/Gold  |  cash");
for (const c of cases) {
  const o = caseOdds(c);
  const target = categoryProfiles[o.category].target;
  console.log(`${o.category.padEnd(9)} ${c.id.padEnd(18)} ${String(c.coinCost).padStart(6)}  ${(o.returnRate * 100).toFixed(1).padStart(5)}%  ${(o.itemOnlyRate * 100).toFixed(1).padStart(6)}%   ${o.tilt.toFixed(2)}   ${o.pools.map((p) => p.chance.toFixed(3)).join("/")}  |  ${o.cash.map((x) => x.chance).join("/")}`);
  if (o.returnRate >= 1 || o.itemOnlyRate >= 1) errors.push(`${c.id} returns 100 % or more`);
  if (Math.abs(o.returnRate - target) > 0.01) errors.push(`${c.id} return ${(o.returnRate * 100).toFixed(2)} % is off its ${o.category} target`);
  if (o.pools.some((p) => p.chance <= 0)) errors.push(`${c.id} has a rarity with no chance`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("catalogue OK");
