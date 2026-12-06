import type { CaseItem, Skin } from "@/types/catalog";
import { extraCatalogueEntries, extraPools } from "@/lib/data/event-items";
import { eventCases } from "@/lib/data/events";
import { casePrices } from "@/lib/data/case-prices";
import { classicCases, classicItems } from "@/lib/data/classic-cases";
import { COMMUNITY_RETURN, communitySpecs } from "@/lib/data/community-cases";
import { referencePrices } from "@/lib/data/prices";
import { premiumItemEntries } from "@/lib/data/premium-items";
import { collectionSpecs } from "@/lib/data/collection-cases";
import { weaponItemEntries } from "@/lib/data/weapon-items";
import { highendItemEntries } from "@/lib/data/highend-items";
import { weaponCategory } from "@/lib/data/categories";

// Illustrative CS2-inspired catalogue. Demo items are not redeemable or transferable.
const catalogueEntries: Omit<Skin, "image">[] = [
  { id: "awp-dragon-lore", name: "Dragon Lore", weapon: "AWP", rarity: "Covert", tone: "gold", code: "AWP" },
  { id: "karambit-ruby", name: "Ruby", weapon: "Karambit", rarity: "Extraordinary", tone: "red", code: "★", goldTier: true },
  { id: "m9-gamma-doppler", name: "Gamma Doppler", weapon: "M9 Bayonet", rarity: "Extraordinary", tone: "lime", code: "M9", goldTier: true },
  { id: "sport-gloves-pandora", name: "Pandora's Box", weapon: "Sport Gloves", rarity: "Extraordinary", tone: "violet", code: "G", goldTier: true },
  { id: "ak-vulcan", name: "Vulcan", weapon: "AK-47", rarity: "Covert", tone: "blue", code: "AK" },
  { id: "awp-asiimov", name: "Asiimov", weapon: "AWP", rarity: "Covert", tone: "orange", code: "AWP" },
  { id: "m4a4-how", name: "Howl", weapon: "M4A4", rarity: "Contraband", tone: "red", code: "M4", caseEligible: false },
  { id: "m4a1s-printstream", name: "Printstream", weapon: "M4A1-S", rarity: "Covert", tone: "violet", code: "M4" },
  { id: "glock-fade", name: "Fade", weapon: "Glock-18", rarity: "Restricted", tone: "gold", code: "G18" },
  { id: "usp-kill-confirmed", name: "Kill Confirmed", weapon: "USP-S", rarity: "Covert", tone: "red", code: "USP" },
  { id: "deagle-blaze", name: "Blaze", weapon: "Desert Eagle", rarity: "Restricted", tone: "orange", code: "DE" },
  { id: "knife-marble-fade", name: "Marble Fade", weapon: "Butterfly Knife", rarity: "Extraordinary", tone: "orange", code: "BF", goldTier: true },
  { id: "gloves-crimson-kimono", name: "Crimson Kimono", weapon: "Specialist Gloves", rarity: "Extraordinary", tone: "red", code: "G", goldTier: true },
  { id: "galil-chatterbox", name: "Chatterbox", weapon: "Galil AR", rarity: "Covert", tone: "orange", code: "GAL" },
  { id: "famas-afterimage", name: "Afterimage", weapon: "FAMAS", rarity: "Classified", tone: "violet", code: "FAM" },
  { id: "aug-akihabara", name: "Akihabara Accept", weapon: "AUG", rarity: "Covert", tone: "blue", code: "AUG" },
  { id: "sg-integrale", name: "Integrale", weapon: "SG 553", rarity: "Classified", tone: "red", code: "SG" },
  { id: "ssg-dragonfire", name: "Dragonfire", weapon: "SSG 08", rarity: "Covert", tone: "orange", code: "SSG" },
  { id: "scar-cyrex", name: "Cyrex", weapon: "SCAR-20", rarity: "Classified", tone: "red", code: "SC" },
  { id: "g3-high-seas", name: "High Seas", weapon: "G3SG1", rarity: "Restricted", tone: "blue", code: "G3" },
  { id: "mp9-starlight", name: "Starlight Protector", weapon: "MP9", rarity: "Covert", tone: "violet", code: "MP9" },
  { id: "mac10-neon", name: "Neon Rider", weapon: "MAC-10", rarity: "Covert", tone: "violet", code: "MAC" },
  { id: "p90-asiimov", name: "Asiimov", weapon: "P90", rarity: "Covert", tone: "orange", code: "P90" },
  { id: "ump-primalsaber", name: "Primal Saber", weapon: "UMP-45", rarity: "Covert", tone: "red", code: "UMP" },
  { id: "mp7-bloodsport", name: "Bloodsport", weapon: "MP7", rarity: "Classified", tone: "red", code: "MP7" },
  { id: "mp5-phosphor", name: "Phosphor", weapon: "MP5-SD", rarity: "Classified", tone: "lime", code: "MP5" },
  { id: "bizon-highroller", name: "High Roller", weapon: "PP-Bizon", rarity: "Classified", tone: "red", code: "BIZ" },
  { id: "nova-antique", name: "Antique", weapon: "Nova", rarity: "Classified", tone: "gold", code: "NOVA" },
  { id: "xm-incinegator", name: "Incinegator", weapon: "XM1014", rarity: "Covert", tone: "orange", code: "XM" },
  { id: "mag-justice", name: "Justice", weapon: "MAG-7", rarity: "Covert", tone: "violet", code: "MAG" },
  { id: "sawedoff-apocalypto", name: "Apocalypto", weapon: "Sawed-Off", rarity: "Classified", tone: "violet", code: "SO" },
  { id: "negev-mjolnir", name: "Mjölnir", weapon: "Negev", rarity: "Covert", tone: "red", code: "NE" },
  { id: "m249-spectre", name: "Spectre", weapon: "M249", rarity: "Restricted", tone: "blue", code: "M249" },
  { id: "five-seveN-monkey", name: "Monkey Business", weapon: "Five-SeveN", rarity: "Classified", tone: "blue", code: "57" },
  { id: "tec9-fuel", name: "Fuel Injector", weapon: "Tec-9", rarity: "Classified", tone: "gold", code: "TEC" },
  { id: "p250-see", name: "See Ya Later", weapon: "P250", rarity: "Covert", tone: "lime", code: "P250" },
  { id: "cz-tacticat", name: "Tacticat", weapon: "CZ75-Auto", rarity: "Restricted", tone: "violet", code: "CZ" },
  { id: "dual-berettas-heist", name: "Heist", weapon: "Dual Berettas", rarity: "Restricted", tone: "gold", code: "DB" },
  { id: "r8-fade", name: "Fade", weapon: "R8 Revolver", rarity: "Covert", tone: "gold", code: "R8" },
  { id: "p2000-fire", name: "Fire Elemental", weapon: "P2000", rarity: "Covert", tone: "red", code: "P2" },
  { id: "butterfly-doppler", name: "Doppler", weapon: "Butterfly Knife", rarity: "Extraordinary", tone: "violet", code: "BF", goldTier: true },
  { id: "ursus-ultraviolet", name: "Ultraviolet", weapon: "Ursus Knife", rarity: "Extraordinary", tone: "violet", code: "U", goldTier: true },
  { id: "paracord-crimson", name: "Crimson Web", weapon: "Paracord Knife", rarity: "Extraordinary", tone: "red", code: "P", goldTier: true },
  { id: "zeus-olympus", name: "Olympus", weapon: "Zeus x27", rarity: "Classified", tone: "lime", code: "Z" },
  { id: "glock-ironwork", name: "Ironwork", weapon: "Glock-18", rarity: "Mil-Spec", tone: "blue", code: "G18" },
  { id: "mp9-modest-threat", name: "Modest Threat", weapon: "MP9", rarity: "Mil-Spec", tone: "blue", code: "MP9" },
  { id: "famas-survivor-z", name: "Survivor Z", weapon: "FAMAS", rarity: "Mil-Spec", tone: "blue", code: "FAM" },
  { id: "bizon-harvester", name: "Harvester", weapon: "PP-Bizon", rarity: "Mil-Spec", tone: "blue", code: "BIZ" },
  { id: "p2000-oceanic", name: "Oceanic", weapon: "P2000", rarity: "Mil-Spec", tone: "blue", code: "P2" },
  { id: "sawedoff-origami", name: "Origami", weapon: "Sawed-Off", rarity: "Mil-Spec", tone: "blue", code: "SO" },
  { id: "ump-briefing", name: "Briefing", weapon: "UMP-45", rarity: "Mil-Spec", tone: "blue", code: "UMP" },
  { id: "five-seveN-scumbria", name: "Scumbria", weapon: "Five-SeveN", rarity: "Mil-Spec", tone: "blue", code: "57" },
  { id: "tec9-jambiya", name: "Jambiya", weapon: "Tec-9", rarity: "Mil-Spec", tone: "blue", code: "TEC" },
  { id: "mp7-armor-core", name: "Armor Core", weapon: "MP7", rarity: "Mil-Spec", tone: "blue", code: "MP7" },
  { id: "m249-system-lock", name: "System Lock", weapon: "M249", rarity: "Mil-Spec", tone: "blue", code: "M249" },
  { id: "xm1014-ziggy", name: "Ziggy", weapon: "XM1014", rarity: "Mil-Spec", tone: "blue", code: "XM" },
  { id: "mac10-lapis-gator", name: "Lapis Gator", weapon: "MAC-10", rarity: "Mil-Spec", tone: "blue", code: "MAC" },
  { id: "nova-ranger", name: "Ranger", weapon: "Nova", rarity: "Mil-Spec", tone: "blue", code: "NOVA" },
  { id: "p250-iron-clad", name: "Iron Clad", weapon: "P250", rarity: "Mil-Spec", tone: "blue", code: "P250" },
  { id: "mp5-sd-condition-zero", name: "Condition Zero", weapon: "MP5-SD", rarity: "Mil-Spec", tone: "blue", code: "MP5" },
  { id: "gold-karambit-tiger-tooth", name: "Tiger Tooth", weapon: "Karambit", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true },
  { id: "gold-butterfly-fade", name: "Fade", weapon: "Butterfly Knife", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true },
  { id: "gold-sport-gloves-hedge-maze", name: "Hedge Maze", weapon: "Sport Gloves", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true },
  { id: "gold-specialist-gloves-crimson-kimono", name: "Crimson Kimono", weapon: "Specialist Gloves", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true }
];

// Item renders come from the community CSGO-API catalogue (https://github.com/ByMykel/CSGO-API).
// They were downloaded once and are served from /public/items so the demo never hotlinks Steam's CDN.
export const skins: Skin[] = [...catalogueEntries, ...extraCatalogueEntries, ...classicItems, ...premiumItemEntries, ...weaponItemEntries, ...highendItemEntries].map((entry) => ({ ...entry, image: `/items/${entry.id}.webp` }));

const ids = (...values: string[]) => values;

const standardCases: CaseItem[] = [
  { id: "starter-drop", image: "/cases/starter-drop.webp", name: "STARTER DROP", tag: "BUDGET", coinCost: 5, tone: "blue", icon: "", description: "A cheap first case covering every weapon class.", featuredSkinIds: [] },
  { id: "neon-strike", image: "/cases/neon-strike.webp", name: "NEON STRIKE", tag: "POPULAR", coinCost: 25, tone: "lime", icon: "✦", description: "Bright finishes. Bold energy.", featuredSkinIds: ids("m9-gamma-doppler", "mp5-phosphor", "p250-see", "ak-vulcan") },
  { id: "redline", image: "/cases/redline.webp", name: "REDLINE", tag: "COMMUNITY PICK", coinCost: 50, tone: "red", icon: "◈", description: "Red-hot rifles and ruthless finishes.", featuredSkinIds: ids("karambit-ruby", "awp-asiimov", "m4a4-how", "ump-primalsaber", "usp-kill-confirmed") },
  { id: "gold-rush", image: "/cases/gold-rush.webp", name: "GOLD RUSH", tag: "PREMIUM LOOK", coinCost: 100, tone: "gold", icon: "✧", description: "Iconic finishes, including rare knife and glove drops.", featuredSkinIds: ids("awp-dragon-lore", "deagle-blaze", "glock-fade", "r8-fade", "nova-antique", "gold-karambit-tiger-tooth", "gold-butterfly-fade", "gold-sport-gloves-hedge-maze", "gold-specialist-gloves-crimson-kimono") },
  { id: "phantom", image: "/cases/phantom.webp", name: "PHANTOM", tag: "RARE FINDS", coinCost: 250, tone: "violet", icon: "⬡", description: "Dark tones. Legendary style.", featuredSkinIds: ids("sport-gloves-pandora", "butterfly-doppler", "ursus-ultraviolet", "mp9-starlight") },
  { id: "rifle-lab", image: "/cases/rifle-lab.webp", name: "RIFLE LAB", tag: "RIFLE SPECIAL", coinCost: 500, tone: "blue", icon: "⌁", description: "A showcase of iconic assault rifles.", featuredSkinIds: ids("ak-vulcan", "m4a4-how", "m4a1s-printstream", "galil-chatterbox", "famas-afterimage", "aug-akihabara", "sg-integrale") },
  { id: "sniper-elite", image: "/cases/sniper-elite.webp", name: "SNIPER ELITE", tag: "PRECISION", coinCost: 1000, tone: "orange", icon: "⌖", description: "Long-range legends and precision finishes.", featuredSkinIds: ids("awp-dragon-lore", "awp-asiimov", "ssg-dragonfire", "scar-cyrex", "g3-high-seas") },
  { id: "sidearm-showdown", image: "/cases/sidearm-showdown.webp", name: "SIDEARM SHOWDOWN", tag: "PISTOL SPECIAL", coinCost: 2500, tone: "gold", icon: "⌁", description: "Small arms. Big personality.", featuredSkinIds: ids("glock-fade", "usp-kill-confirmed", "deagle-blaze", "five-seveN-monkey", "tec9-fuel", "p250-see", "cz-tacticat", "dual-berettas-heist", "r8-fade", "p2000-fire") },
  { id: "smg-rush", image: "/cases/smg-rush.webp", name: "SMG RUSH", tag: "FAST ACTION", coinCost: 5000, tone: "lime", icon: "≫", description: "Fast-firing favourites from every corner.", featuredSkinIds: ids("mp9-starlight", "mac10-neon", "p90-asiimov", "ump-primalsaber", "mp7-bloodsport", "mp5-phosphor", "bizon-highroller") },
  { id: "heavy-metal", image: "/cases/heavy-metal.webp", name: "HEAVY METAL", tag: "HEAVY CLASS", coinCost: 7500, tone: "red", icon: "✹", description: "Shotguns and machine-gun mayhem.", featuredSkinIds: ids("nova-antique", "xm-incinegator", "mag-justice", "sawedoff-apocalypto", "negev-mjolnir", "m249-spectre") },
  { id: "knife-dreams", image: "/cases/knife-dreams.webp", name: "KNIFE DREAMS", tag: "KNIFE EDITION", coinCost: 10000, tone: "violet", icon: "★", description: "A curated virtual knife showcase.", featuredSkinIds: ids("karambit-ruby", "m9-gamma-doppler", "butterfly-doppler", "ursus-ultraviolet", "paracord-crimson") },
  { id: "glove-game", image: "/cases/glove-game.webp", name: "GLOVE GAME", tag: "GLOVE EDITION", coinCost: 15000, tone: "blue", icon: "✧", description: "Standout glove designs for your showcase.", featuredSkinIds: ids("sport-gloves-pandora", "gloves-crimson-kimono") },
  { id: "all-access", image: "/cases/all-access.webp", name: "ALL ACCESS", tag: "FULL ARMOURY", coinCost: 25000, tone: "gold", icon: "✺", description: "A little bit of everything in one case.", featuredSkinIds: [] }
];

// The added weapon finishes join the themed case of their class (snipers go to SNIPER ELITE).
const snipers = new Set(["AWP", "SSG 08", "SCAR-20", "G3SG1"]);
const themed = (w: string) => snipers.has(w) ? "sniper-elite" : ({ Rifles: "rifle-lab", Pistols: "sidearm-showdown", SMGs: "smg-rush" } as Record<string, string>)[weaponCategory(w)];
const weaponPools: Record<string, string[]> = {};
for (const e of weaponItemEntries) { const c = themed(e.weapon); if (c) (weaponPools[c] ||= []).push(e.id); }

// Append generated items to the hand-written pools; ALL ACCESS contains the whole catalogue.
for (const item of standardCases) {
  item.featuredSkinIds = item.id === "all-access" ? skins.map((skin) => skin.id) : [...new Set([...item.featuredSkinIds, ...(extraPools[item.id] ?? []), ...(weaponPools[item.id] ?? [])])];
}

// Fictional demo-dollar prices come from lib/data/case-prices.ts (expected item value and target return); hand-written costs are only fallbacks.
const standardList: CaseItem[] = [...standardCases, ...classicCases, ...eventCases].map((c) => ({ ...c, coinCost: casePrices[c.id] ?? c.coinCost }));

// Community cases: fixed odds, price = expected item value / COMMUNITY_RETURN (rounded up to the cent).
const centsOf = (id: string) => Math.max(1, Math.round((referencePrices[id]?.price ?? 0) * 100));
export const communityCases: CaseItem[] = [...communitySpecs, ...collectionSpecs].map((spec) => {
  const ev = spec.odds.reduce((sum, [id, chance]) => sum + (chance / 100) * centsOf(id), 0);
  const cover = spec.cover ?? [...spec.odds].sort((a, b) => centsOf(b[0]) - centsOf(a[0]))[0][0];
  return {
    id: spec.id, name: spec.name, tag: spec.tag, tone: spec.tone, icon: spec.icon, description: spec.description,
    image: `/items/${cover}.webp`, imageFit: "contain" as const,
    coinCost: Math.ceil(ev / COMMUNITY_RETURN),
    featuredSkinIds: spec.odds.map(([id]) => id),
    community: spec.odds.map(([skinId, chance]) => ({ skinId, chance })),
    group: spec.group ?? "community"
  };
});

export const cases: CaseItem[] = [...standardList, ...communityCases].sort((a, b) => a.coinCost - b.coinCost);

export const demoDrops = [
  { user: "pixelghost", item: "AK-47 | Vulcan", tone: "blue", time: "just now" },
  { user: "n0va.exe", item: "AWP | Asiimov", tone: "orange", time: "12 sec ago" },
  { user: "clutchking", item: "Karambit | Ruby", tone: "red", time: "28 sec ago" },
  { user: "lunar", item: "M9 Bayonet | Gamma Doppler", tone: "lime", time: "41 sec ago" }
];
