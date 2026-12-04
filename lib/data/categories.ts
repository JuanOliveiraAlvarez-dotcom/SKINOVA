import type { SkinCategory } from "@/types/catalog";

export const skinCategories: SkinCategory[] = ["Rifles", "Pistols", "SMGs", "Shotguns", "Machine guns", "Knives", "Gloves", "Zeus x27"];

const byWeapon: Record<string, SkinCategory> = {
  "AK-47": "Rifles", M4A4: "Rifles", "M4A1-S": "Rifles", "Galil AR": "Rifles", FAMAS: "Rifles", AUG: "Rifles", "SG 553": "Rifles",
  AWP: "Rifles", "SSG 08": "Rifles", "SCAR-20": "Rifles", G3SG1: "Rifles",
  "Glock-18": "Pistols", "USP-S": "Pistols", P2000: "Pistols", P250: "Pistols", "Five-SeveN": "Pistols", "Tec-9": "Pistols",
  "CZ75-Auto": "Pistols", "Desert Eagle": "Pistols", "Dual Berettas": "Pistols", "R8 Revolver": "Pistols",
  MP9: "SMGs", "MAC-10": "SMGs", MP7: "SMGs", "MP5-SD": "SMGs", "UMP-45": "SMGs", P90: "SMGs", "PP-Bizon": "SMGs",
  Nova: "Shotguns", XM1014: "Shotguns", "MAG-7": "Shotguns", "Sawed-Off": "Shotguns",
  Negev: "Machine guns", M249: "Machine guns",
  "Zeus x27": "Zeus x27"
};

export function weaponCategory(weapon: string): SkinCategory {
  if (byWeapon[weapon]) return byWeapon[weapon];
  if (/gloves|hand wraps/i.test(weapon)) return "Gloves";
  if (/knife|bayonet|karambit|daggers/i.test(weapon)) return "Knives";
  return "Rifles";
}
