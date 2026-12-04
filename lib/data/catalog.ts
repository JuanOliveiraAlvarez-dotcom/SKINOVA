import type { CaseItem, Skin } from "@/types/catalog";

// Illustrative CS2-inspired catalogue. Demo items are not redeemable or transferable.
export const skins: Skin[] = [
  { id: "awp-dragon-lore", name: "Dragon Lore", weapon: "AWP", rarity: "Covert", tone: "gold", code: "AWP" },
  { id: "karambit-ruby", name: "Ruby", weapon: "Karambit", rarity: "Extraordinary", tone: "red", code: "★" },
  { id: "m9-gamma-doppler", name: "Gamma Doppler", weapon: "M9 Bayonet", rarity: "Covert", tone: "lime", code: "M9" },
  { id: "sport-gloves-pandora", name: "Pandora's Box", weapon: "Sport Gloves", rarity: "Extraordinary", tone: "violet", code: "G" },
  { id: "ak-vulcan", name: "Vulcan", weapon: "AK-47", rarity: "Covert", tone: "blue", code: "AK" },
  { id: "awp-asiimov", name: "Asiimov", weapon: "AWP", rarity: "Covert", tone: "orange", code: "AWP" },
  { id: "m4a4-how", name: "Howl", weapon: "M4A4", rarity: "Contraband", tone: "red", code: "M4" },
  { id: "m4a1s-printstream", name: "Printstream", weapon: "M4A1-S", rarity: "Covert", tone: "violet", code: "M4" },
  { id: "glock-fade", name: "Fade", weapon: "Glock-18", rarity: "Restricted", tone: "gold", code: "G18" },
  { id: "usp-kill-confirmed", name: "Kill Confirmed", weapon: "USP-S", rarity: "Covert", tone: "red", code: "USP" },
  { id: "deagle-blaze", name: "Blaze", weapon: "Desert Eagle", rarity: "Restricted", tone: "orange", code: "DE" },
  { id: "knife-marble-fade", name: "Marble Fade", weapon: "Butterfly Knife", rarity: "Covert", tone: "orange", code: "BF" },
  { id: "gloves-crimson-kimono", name: "Crimson Kimono", weapon: "Specialist Gloves", rarity: "Extraordinary", tone: "red", code: "G" },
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
  { id: "butterfly-doppler", name: "Doppler", weapon: "Butterfly Knife", rarity: "Covert", tone: "violet", code: "BF" },
  { id: "ursus-ultraviolet", name: "Ultraviolet", weapon: "Ursus Knife", rarity: "Covert", tone: "violet", code: "U" },
  { id: "paracord-crimson", name: "Crimson Web", weapon: "Paracord Knife", rarity: "Covert", tone: "red", code: "P" },
  { id: "zeus-olympus", name: "Olympus", weapon: "Zeus x27", rarity: "Classified", tone: "lime", code: "Z" },
  { id: "gold-karambit-tiger-tooth", name: "Tiger Tooth", weapon: "Karambit", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true },
  { id: "gold-butterfly-fade", name: "Fade", weapon: "Butterfly Knife", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true },
  { id: "gold-sport-gloves-hedge-maze", name: "Hedge Maze", weapon: "Sport Gloves", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true },
  { id: "gold-specialist-gloves-crimson-kimono", name: "Crimson Kimono", weapon: "Specialist Gloves", rarity: "★ Extraordinary", tone: "gold", code: "★", goldTier: true }
];

const ids = (...values: string[]) => values;

export const cases: CaseItem[] = [
  { id: "neon-strike", name: "NEON STRIKE", tag: "POPULAR", credits: 250, tone: "lime", icon: "✦", description: "Bright finishes. Bold energy.", featuredSkinIds: ids("m9-gamma-doppler", "mp5-phosphor", "p250-see", "ak-vulcan") },
  { id: "redline", name: "REDLINE", tag: "COMMUNITY PICK", credits: 350, tone: "red", icon: "◈", description: "Red-hot rifles and ruthless finishes.", featuredSkinIds: ids("karambit-ruby", "awp-asiimov", "m4a4-how", "ump-primalsaber", "usp-kill-confirmed") },
  { id: "gold-rush", name: "GOLD RUSH", tag: "PREMIUM LOOK", credits: 500, tone: "gold", icon: "✧", description: "Iconic finishes, including rare knife and glove drops.", featuredSkinIds: ids("awp-dragon-lore", "deagle-blaze", "glock-fade", "r8-fade", "nova-antique", "gold-karambit-tiger-tooth", "gold-butterfly-fade", "gold-sport-gloves-hedge-maze", "gold-specialist-gloves-crimson-kimono") },
  { id: "phantom", name: "PHANTOM", tag: "RARE FINDS", credits: 650, tone: "violet", icon: "⬡", description: "Dark tones. Legendary style.", featuredSkinIds: ids("sport-gloves-pandora", "butterfly-doppler", "ursus-ultraviolet", "mp9-starlight") },
  { id: "rifle-lab", name: "RIFLE LAB", tag: "RIFLE SPECIAL", credits: 300, tone: "blue", icon: "⌁", description: "A showcase of iconic assault rifles.", featuredSkinIds: ids("ak-vulcan", "m4a4-how", "m4a1s-printstream", "galil-chatterbox", "famas-afterimage", "aug-akihabara", "sg-integrale") },
  { id: "sniper-elite", name: "SNIPER ELITE", tag: "PRECISION", credits: 450, tone: "orange", icon: "⌖", description: "Long-range legends and precision finishes.", featuredSkinIds: ids("awp-dragon-lore", "awp-asiimov", "ssg-dragonfire", "scar-cyrex", "g3-high-seas") },
  { id: "sidearm-showdown", name: "SIDEARM SHOWDOWN", tag: "PISTOL SPECIAL", credits: 275, tone: "gold", icon: "⌁", description: "Small arms. Big personality.", featuredSkinIds: ids("glock-fade", "usp-kill-confirmed", "deagle-blaze", "five-seveN-monkey", "tec9-fuel", "p250-see", "cz-tacticat", "dual-berettas-heist", "r8-fade", "p2000-fire") },
  { id: "smg-rush", name: "SMG RUSH", tag: "FAST ACTION", credits: 225, tone: "lime", icon: "≫", description: "Fast-firing favourites from every corner.", featuredSkinIds: ids("mp9-starlight", "mac10-neon", "p90-asiimov", "ump-primalsaber", "mp7-bloodsport", "mp5-phosphor", "bizon-highroller") },
  { id: "heavy-metal", name: "HEAVY METAL", tag: "HEAVY CLASS", credits: 325, tone: "red", icon: "✹", description: "Shotguns and machine-gun mayhem.", featuredSkinIds: ids("nova-antique", "xm-incinegator", "mag-justice", "sawedoff-apocalypto", "negev-mjolnir", "m249-spectre") },
  { id: "knife-dreams", name: "KNIFE DREAMS", tag: "KNIFE EDITION", credits: 900, tone: "violet", icon: "★", description: "A curated virtual knife showcase.", featuredSkinIds: ids("karambit-ruby", "m9-gamma-doppler", "butterfly-doppler", "ursus-ultraviolet", "paracord-crimson") },
  { id: "glove-game", name: "GLOVE GAME", tag: "GLOVE EDITION", credits: 800, tone: "blue", icon: "✧", description: "Standout glove designs for your showcase.", featuredSkinIds: ids("sport-gloves-pandora", "gloves-crimson-kimono") },
  { id: "all-access", name: "ALL ACCESS", tag: "FULL ARMOURY", credits: 1000, tone: "gold", icon: "✺", description: "A little bit of everything in one case.", featuredSkinIds: skins.map((skin) => skin.id) }
];

export const demoDrops = [
  { user: "pixelghost", item: "AK-47 | Vulcan", tone: "blue", time: "just now" },
  { user: "n0va.exe", item: "AWP | Asiimov", tone: "orange", time: "12 sec ago" },
  { user: "clutchking", item: "Karambit | Ruby", tone: "red", time: "28 sec ago" },
  { user: "lunar", item: "M9 Bayonet | Gamma Doppler", tone: "lime", time: "41 sec ago" }
];
