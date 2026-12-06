// Approximate market reference prices in USD — a fixed snapshot, NOT live and NOT an offer to buy or sell.
// Source: Skinport public items API (suggested price), 2026-12-05. Wear: Field-Tested where available,
// otherwise the closest listed wear. Inside SKINOVA these numbers only set demo values in Nova Coins.
export const PRICE_SNAPSHOT = { source: "Skinport public API (suggested price)", date: "2026-12-05", currency: "USD" } as const;

import { premiumPrices } from "@/lib/data/premium-items";
import { weaponPrices } from "@/lib/data/weapon-items";
import { wearData } from "@/lib/data/wear-prices";
import { expectedWearUsd } from "@/lib/wear";

const basePrices: Record<string, { price: number; wear: string }> = {
  "awp-dragon-lore": {
    "price": 6160.84,
    "wear": "Field-Tested"
  },
  "karambit-ruby": {
    "price": 5084.33,
    "wear": "Minimal Wear"
  },
  "m9-gamma-doppler": {
    "price": 1192.82,
    "wear": "Minimal Wear"
  },
  "sport-gloves-pandora": {
    "price": 2683.3,
    "wear": "Field-Tested"
  },
  "ak-vulcan": {
    "price": 143.16,
    "wear": "Field-Tested"
  },
  "awp-asiimov": {
    "price": 87.18,
    "wear": "Field-Tested"
  },
  "m4a4-how": {
    "price": 4400.33,
    "wear": "Field-Tested"
  },
  "m4a1s-printstream": {
    "price": 158.43,
    "wear": "Field-Tested"
  },
  "glock-fade": {
    "price": 2119.74,
    "wear": "Minimal Wear"
  },
  "usp-kill-confirmed": {
    "price": 55.34,
    "wear": "Field-Tested"
  },
  "deagle-blaze": {
    "price": 796.55,
    "wear": "Minimal Wear"
  },
  "knife-marble-fade": {
    "price": 1312.8,
    "wear": "Minimal Wear"
  },
  "gloves-crimson-kimono": {
    "price": 1375.5,
    "wear": "Field-Tested"
  },
  "galil-chatterbox": {
    "price": 165.21,
    "wear": "Field-Tested"
  },
  "famas-afterimage": {
    "price": 15.4,
    "wear": "Field-Tested"
  },
  "aug-akihabara": {
    "price": 421.11,
    "wear": "Field-Tested"
  },
  "sg-integrale": {
    "price": 5.48,
    "wear": "Field-Tested"
  },
  "ssg-dragonfire": {
    "price": 169.71,
    "wear": "Field-Tested"
  },
  "scar-cyrex": {
    "price": 20.95,
    "wear": "Field-Tested"
  },
  "g3-high-seas": {
    "price": 0.74,
    "wear": "Field-Tested"
  },
  "mp9-starlight": {
    "price": 48.06,
    "wear": "Field-Tested"
  },
  "mac10-neon": {
    "price": 94.95,
    "wear": "Field-Tested"
  },
  "p90-asiimov": {
    "price": 147.89,
    "wear": "Field-Tested"
  },
  "ump-primalsaber": {
    "price": 10.41,
    "wear": "Field-Tested"
  },
  "mp7-bloodsport": {
    "price": 24.74,
    "wear": "Field-Tested"
  },
  "mp5-phosphor": {
    "price": 4.21,
    "wear": "Field-Tested"
  },
  "bizon-highroller": {
    "price": 8.69,
    "wear": "Field-Tested"
  },
  "nova-antique": {
    "price": 9.61,
    "wear": "Field-Tested"
  },
  "xm-incinegator": {
    "price": 5.18,
    "wear": "Field-Tested"
  },
  "mag-justice": {
    "price": 4.85,
    "wear": "Field-Tested"
  },
  "sawedoff-apocalypto": {
    "price": 0.54,
    "wear": "Field-Tested"
  },
  "negev-mjolnir": {
    "price": 2146.09,
    "wear": "Field-Tested"
  },
  "m249-spectre": {
    "price": 0.56,
    "wear": "Field-Tested"
  },
  "five-seveN-monkey": {
    "price": 10.31,
    "wear": "Field-Tested"
  },
  "tec9-fuel": {
    "price": 9.47,
    "wear": "Field-Tested"
  },
  "p250-see": {
    "price": 81.86,
    "wear": "Field-Tested"
  },
  "cz-tacticat": {
    "price": 0.95,
    "wear": "Field-Tested"
  },
  "dual-berettas-heist": {
    "price": 0.46,
    "wear": "Field-Tested"
  },
  "r8-fade": {
    "price": 73.22,
    "wear": "Field-Tested"
  },
  "p2000-fire": {
    "price": 57.9,
    "wear": "Field-Tested"
  },
  "butterfly-doppler": {
    "price": 1564.43,
    "wear": "Minimal Wear"
  },
  "ursus-ultraviolet": {
    "price": 70.05,
    "wear": "Field-Tested"
  },
  "paracord-crimson": {
    "price": 72.76,
    "wear": "Field-Tested"
  },
  "zeus-olympus": {
    "price": 2.64,
    "wear": "Field-Tested"
  },
  "glock-ironwork": {
    "price": 0.64,
    "wear": "Field-Tested"
  },
  "mp9-modest-threat": {
    "price": 0.31,
    "wear": "Field-Tested"
  },
  "famas-survivor-z": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "bizon-harvester": {
    "price": 0.4,
    "wear": "Field-Tested"
  },
  "p2000-oceanic": {
    "price": 0.71,
    "wear": "Field-Tested"
  },
  "sawedoff-origami": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "ump-briefing": {
    "price": 0.4,
    "wear": "Field-Tested"
  },
  "five-seveN-scumbria": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "tec9-jambiya": {
    "price": 0.71,
    "wear": "Field-Tested"
  },
  "mp7-armor-core": {
    "price": 0.3,
    "wear": "Field-Tested"
  },
  "m249-system-lock": {
    "price": 0.63,
    "wear": "Field-Tested"
  },
  "xm1014-ziggy": {
    "price": 0.9,
    "wear": "Field-Tested"
  },
  "mac10-lapis-gator": {
    "price": 0.75,
    "wear": "Field-Tested"
  },
  "nova-ranger": {
    "price": 0.67,
    "wear": "Field-Tested"
  },
  "p250-iron-clad": {
    "price": 0.44,
    "wear": "Field-Tested"
  },
  "mp5-sd-condition-zero": {
    "price": 0.71,
    "wear": "Field-Tested"
  },
  "gold-karambit-tiger-tooth": {
    "price": 891.12,
    "wear": "Minimal Wear"
  },
  "gold-butterfly-fade": {
    "price": 2230.1,
    "wear": "Minimal Wear"
  },
  "gold-sport-gloves-hedge-maze": {
    "price": 3315.4,
    "wear": "Field-Tested"
  },
  "gold-specialist-gloves-crimson-kimono": {
    "price": 1375.5,
    "wear": "Field-Tested"
  },
  "p250-black-tan": {
    "price": 5.78,
    "wear": "Field-Tested"
  },
  "nova-quick-sand": {
    "price": 5.06,
    "wear": "Field-Tested"
  },
  "g3sg1-new-roots": {
    "price": 4.67,
    "wear": "Field-Tested"
  },
  "galil-ar-amber-fade": {
    "price": 4.49,
    "wear": "Field-Tested"
  },
  "usp-s-orange-anolis": {
    "price": 21.76,
    "wear": "Field-Tested"
  },
  "m4a4-red-ddpat": {
    "price": 27.13,
    "wear": "Field-Tested"
  },
  "mac-10-case-hardened": {
    "price": 20.41,
    "wear": "Field-Tested"
  },
  "ump-45-fade": {
    "price": 139.61,
    "wear": "Minimal Wear"
  },
  "ssg-08-death-strike": {
    "price": 164.41,
    "wear": "Field-Tested"
  },
  "ak-47-gold-arabesque": {
    "price": 994.53,
    "wear": "Field-Tested"
  },
  "karambit-fade": {
    "price": 1926.65,
    "wear": "Minimal Wear"
  },
  "bayonet-lore": {
    "price": 194.29,
    "wear": "Field-Tested"
  },
  "sport-gloves-vice": {
    "price": 336.71,
    "wear": "Field-Tested"
  },
  "usp-s-purple-ddpat": {
    "price": 2.09,
    "wear": "Field-Tested"
  },
  "mp9-music-box": {
    "price": 1.81,
    "wear": "Field-Tested"
  },
  "m249-humidor": {
    "price": 1.7,
    "wear": "Field-Tested"
  },
  "sg-553-desert-blossom": {
    "price": 1.74,
    "wear": "Field-Tested"
  },
  "xm1014-elegant-vines": {
    "price": 14.41,
    "wear": "Field-Tested"
  },
  "glock-18-pink-ddpat": {
    "price": 16.5,
    "wear": "Field-Tested"
  },
  "aug-sand-storm": {
    "price": 14.21,
    "wear": "Field-Tested"
  },
  "mp5-sd-oxide-oasis": {
    "price": 105.07,
    "wear": "Field-Tested"
  },
  "desert-eagle-fennec-fox": {
    "price": 140.05,
    "wear": "Field-Tested"
  },
  "awp-desert-hydra": {
    "price": 864.82,
    "wear": "Field-Tested"
  },
  "stiletto-knife-fade": {
    "price": 502.03,
    "wear": "Minimal Wear"
  },
  "talon-knife-marble-fade": {
    "price": 557.12,
    "wear": "Minimal Wear"
  },
  "ak-47-steel-delta": {
    "price": 1.49,
    "wear": "Field-Tested"
  },
  "awp-black-nile": {
    "price": 2.27,
    "wear": "Field-Tested"
  },
  "tec-9-mummy-s-rot": {
    "price": 0.81,
    "wear": "Field-Tested"
  },
  "mag-7-copper-coated": {
    "price": 0.78,
    "wear": "Field-Tested"
  },
  "glock-18-ramese-s-reach": {
    "price": 7.05,
    "wear": "Field-Tested"
  },
  "nova-sobek-s-bite": {
    "price": 4.7,
    "wear": "Field-Tested"
  },
  "p90-scarab-rush": {
    "price": 3.98,
    "wear": "Field-Tested"
  },
  "famas-waters-of-nephthys": {
    "price": 29.57,
    "wear": "Field-Tested"
  },
  "p250-apep-s-curse": {
    "price": 33.59,
    "wear": "Field-Tested"
  },
  "m4a4-eye-of-horus": {
    "price": 186.18,
    "wear": "Field-Tested"
  },
  "classic-knife-fade": {
    "price": 220.21,
    "wear": "Minimal Wear"
  },
  "hydra-gloves-emerald": {
    "price": 29.06,
    "wear": "Field-Tested"
  },
  "aug-plague": {
    "price": 0.65,
    "wear": "Field-Tested"
  },
  "dual-berettas-tread": {
    "price": 0.75,
    "wear": "Field-Tested"
  },
  "g3sg1-keeping-tabs": {
    "price": 0.57,
    "wear": "Field-Tested"
  },
  "mp7-guerrilla": {
    "price": 0.77,
    "wear": "Field-Tested"
  },
  "pp-bizon-lumen": {
    "price": 0.63,
    "wear": "Field-Tested"
  },
  "usp-s-black-lotus": {
    "price": 0.82,
    "wear": "Field-Tested"
  },
  "xm1014-watchdog": {
    "price": 1.52,
    "wear": "Field-Tested"
  },
  "mag-7-bi83-spectrum": {
    "price": 1.55,
    "wear": "Field-Tested"
  },
  "famas-zx-spectron": {
    "price": 2.77,
    "wear": "Field-Tested"
  },
  "five-seven-boost-protocol": {
    "price": 2.64,
    "wear": "Field-Tested"
  },
  "mp9-mount-fuji": {
    "price": 4.39,
    "wear": "Field-Tested"
  },
  "m4a4-spider-lily": {
    "price": 6.38,
    "wear": "Field-Tested"
  },
  "mac-10-toybox": {
    "price": 14.62,
    "wear": "Field-Tested"
  },
  "glock-18-snack-attack": {
    "price": 13.77,
    "wear": "Field-Tested"
  },
  "ssg-08-turbo-peek": {
    "price": 13.71,
    "wear": "Field-Tested"
  },
  "ak-47-leet-museo": {
    "price": 136.33,
    "wear": "Field-Tested"
  },
  "desert-eagle-ocean-drive": {
    "price": 53.68,
    "wear": "Field-Tested"
  },
  "butterfly-knife-lore": {
    "price": 540.91,
    "wear": "Field-Tested"
  },
  "bowie-knife-autotronic": {
    "price": 65.45,
    "wear": "Field-Tested"
  },
  "falchion-knife-freehand": {
    "price": 63.41,
    "wear": "Field-Tested"
  },
  "huntsman-knife-bright-water": {
    "price": 46.53,
    "wear": "Field-Tested"
  },
  "cz75-auto-vendetta": {
    "price": 0.77,
    "wear": "Field-Tested"
  },
  "p90-cocoa-rampage": {
    "price": 0.77,
    "wear": "Field-Tested"
  },
  "g3sg1-digital-mesh": {
    "price": 0.71,
    "wear": "Field-Tested"
  },
  "galil-ar-vandal": {
    "price": 0.79,
    "wear": "Field-Tested"
  },
  "p250-contaminant": {
    "price": 0.68,
    "wear": "Field-Tested"
  },
  "m249-deep-relief": {
    "price": 0.82,
    "wear": "Field-Tested"
  },
  "awp-exoskeleton": {
    "price": 4.26,
    "wear": "Field-Tested"
  },
  "dual-berettas-dezastre": {
    "price": 3.34,
    "wear": "Field-Tested"
  },
  "nova-clear-polymer": {
    "price": 2.63,
    "wear": "Field-Tested"
  },
  "ssg-08-parallax": {
    "price": 2.88,
    "wear": "Field-Tested"
  },
  "ump-45-gold-bismuth": {
    "price": 2.4,
    "wear": "Field-Tested"
  },
  "five-seven-fairy-tale": {
    "price": 17.93,
    "wear": "Field-Tested"
  },
  "m4a4-cyber-security": {
    "price": 15.03,
    "wear": "Field-Tested"
  },
  "usp-s-monster-mashup": {
    "price": 15.66,
    "wear": "Field-Tested"
  },
  "glock-18-neo-noir": {
    "price": 29.56,
    "wear": "Field-Tested"
  },
  "broken-fang-gloves-jade": {
    "price": 59.4,
    "wear": "Field-Tested"
  },
  "driver-gloves-snow-leopard": {
    "price": 213.44,
    "wear": "Field-Tested"
  },
  "moto-gloves-blood-pressure": {
    "price": 91.29,
    "wear": "Field-Tested"
  },
  "hand-wraps-caution": {
    "price": 93.68,
    "wear": "Field-Tested"
  },
  "specialist-gloves-marble-fade": {
    "price": 99.79,
    "wear": "Field-Tested"
  },
  "dual-berettas-hideout": {
    "price": 0.05,
    "wear": "Field-Tested"
  },
  "mac-10-light-box": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "nova-dark-sigil": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "ssg-08-dezastre": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "tec-9-slag": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "ump-45-motorized": {
    "price": 0.05,
    "wear": "Field-Tested"
  },
  "xm1014-irezumi": {
    "price": 0.05,
    "wear": "Field-Tested"
  },
  "glock-18-block-18": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "m4a4-etch-lord": {
    "price": 0.36,
    "wear": "Field-Tested"
  },
  "five-seven-hybrid": {
    "price": 0.36,
    "wear": "Field-Tested"
  },
  "mp7-just-smile": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "sawed-off-analog-input": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "m4a1-s-black-lotus": {
    "price": 3.36,
    "wear": "Field-Tested"
  },
  "usp-s-jawbreaker": {
    "price": 2.95,
    "wear": "Field-Tested"
  },
  "awp-chrome-cannon": {
    "price": 22.14,
    "wear": "Field-Tested"
  },
  "ak-47-inheritance": {
    "price": 29.95,
    "wear": "Field-Tested"
  },
  "kukri-knife-fade": {
    "price": 150.79,
    "wear": "Minimal Wear"
  },
  "kukri-knife-slaughter": {
    "price": 97.9,
    "wear": "Field-Tested"
  },
  "kukri-knife-blue-steel": {
    "price": 61.31,
    "wear": "Field-Tested"
  },
  "kukri-knife-case-hardened": {
    "price": 81.5,
    "wear": "Field-Tested"
  },
  "m4a4-choppa": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "mag-7-resupply": {
    "price": 0.11,
    "wear": "Field-Tested"
  },
  "ssg-08-memorial": {
    "price": 0.1,
    "wear": "Field-Tested"
  },
  "p2000-sure-grip": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "usp-s-pc-grn": {
    "price": 0.13,
    "wear": "Field-Tested"
  },
  "mp9-nexus": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "xm1014-mockingbird": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "desert-eagle-serpent-strike": {
    "price": 0.4,
    "wear": "Field-Tested"
  },
  "zeus-x27-tosai": {
    "price": 0.36,
    "wear": "Field-Tested"
  },
  "nova-rising-sun": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "galil-ar-control": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "p90-wave-breaker": {
    "price": 0.38,
    "wear": "Field-Tested"
  },
  "ak-47-searing-rage": {
    "price": 3.9,
    "wear": "Field-Tested"
  },
  "glock-18-shinobu": {
    "price": 3.99,
    "wear": "Field-Tested"
  },
  "ump-45-k-o-factory": {
    "price": 3.87,
    "wear": "Field-Tested"
  },
  "famas-bad-trip": {
    "price": 37.43,
    "wear": "Field-Tested"
  },
  "awp-printstream": {
    "price": 38.15,
    "wear": "Field-Tested"
  },
  "survival-knife-marble-fade": {
    "price": 141.18,
    "wear": "Minimal Wear"
  },
  "skeleton-knife-tiger-tooth": {
    "price": 312.6,
    "wear": "Minimal Wear"
  },
  "paracord-knife-damascus-steel": {
    "price": 47.58,
    "wear": "Field-Tested"
  },
  "zeus-x27-earth-mandala": {
    "price": 0.16,
    "wear": "Field-Tested"
  },
  "ak-47-elite-build": {
    "price": 1.69,
    "wear": "Field-Tested"
  },
  "zeus-x27-charged-up": {
    "price": 1.57,
    "wear": "Field-Tested"
  },
  "negev-power-loader": {
    "price": 1.31,
    "wear": "Field-Tested"
  },
  "awp-atheris": {
    "price": 4.01,
    "wear": "Field-Tested"
  },
  "desert-eagle-code-red": {
    "price": 35.68,
    "wear": "Field-Tested"
  },
  "moto-gloves-spearmint": {
    "price": 1561.82,
    "wear": "Field-Tested"
  },
  "driver-gloves-king-snake": {
    "price": 112.12,
    "wear": "Field-Tested"
  },
  "hand-wraps-cobalt-skulls": {
    "price": 156.26,
    "wear": "Field-Tested"
  },
  "bloodhound-gloves-charred": {
    "price": 186.07,
    "wear": "Field-Tested"
  },
  "flip-knife-lore": {
    "price": 138.63,
    "wear": "Field-Tested"
  },
  "gut-knife-autotronic": {
    "price": 90.11,
    "wear": "Field-Tested"
  },
  "navaja-knife-case-hardened": {
    "price": 62.52,
    "wear": "Field-Tested"
  },
  "shadow-daggers-crimson-web": {
    "price": 52.37,
    "wear": "Field-Tested"
  },
  "zeus-x27-dragon-snore": {
    "price": 8.01,
    "wear": "Field-Tested"
  },
  "sawed-off-the-kraken": {
    "price": 57.83,
    "wear": "Field-Tested"
  },
  "mag-7-cinquedea": {
    "price": 585.75,
    "wear": "Field-Tested"
  },
  "nova-hyper-beast": {
    "price": 8.97,
    "wear": "Field-Tested"
  },
  "m249-emerald-poison-dart": {
    "price": 1.12,
    "wear": "Field-Tested"
  },
  "mag-7-insomnia": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "mp9-featherweight": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "scar-20-fragments": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "p250-re-built": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "mp5-sd-liquidation": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "sg-553-cyberforce": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "tec-9-rebel": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "m4a1-s-emphorosaur-s": {
    "price": 0.42,
    "wear": "Field-Tested"
  },
  "glock-18-umbral-rabbit": {
    "price": 0.35,
    "wear": "Field-Tested"
  },
  "mac-10-sakkaku": {
    "price": 0.61,
    "wear": "Field-Tested"
  },
  "r8-revolver-banana-cannon": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "p90-neoqueen": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "awp-duality": {
    "price": 2.67,
    "wear": "Field-Tested"
  },
  "ump-45-wild-child": {
    "price": 2.81,
    "wear": "Field-Tested"
  },
  "p2000-wicked-sick": {
    "price": 2.69,
    "wear": "Field-Tested"
  },
  "m4a4-temukau": {
    "price": 25.01,
    "wear": "Field-Tested"
  },
  "ak-47-head-shot": {
    "price": 25.21,
    "wear": "Field-Tested"
  },
  "driver-gloves-imperial-plaid": {
    "price": 118.97,
    "wear": "Field-Tested"
  },
  "hand-wraps-arboreal": {
    "price": 34.37,
    "wear": "Field-Tested"
  },
  "hydra-gloves-case-hardened": {
    "price": 52.55,
    "wear": "Field-Tested"
  },
  "moto-gloves-polygon": {
    "price": 79.31,
    "wear": "Field-Tested"
  },
  "specialist-gloves-buckshot": {
    "price": 36.78,
    "wear": "Field-Tested"
  },
  "sport-gloves-amphibious": {
    "price": 224.55,
    "wear": "Field-Tested"
  },
  "famas-meow-36": {
    "price": 0.12,
    "wear": "Field-Tested"
  },
  "galil-ar-destroyer": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "m4a4-poly-mag": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "mac-10-monkeyflage": {
    "price": 0.1,
    "wear": "Field-Tested"
  },
  "negev-drop-me": {
    "price": 0.11,
    "wear": "Field-Tested"
  },
  "ump-45-roadblock": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "glock-18-winterized": {
    "price": 0.12,
    "wear": "Field-Tested"
  },
  "r8-revolver-crazy-8": {
    "price": 0.37,
    "wear": "Field-Tested"
  },
  "m249-downtown": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "sg-553-dragon-tech": {
    "price": 0.35,
    "wear": "Field-Tested"
  },
  "p90-vent-rush": {
    "price": 0.31,
    "wear": "Field-Tested"
  },
  "dual-berettas-flora-carnivora": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "ak-47-ice-coaled": {
    "price": 3.99,
    "wear": "Field-Tested"
  },
  "p250-visions": {
    "price": 2.99,
    "wear": "Field-Tested"
  },
  "sawed-off-kiss-love": {
    "price": 3.11,
    "wear": "Field-Tested"
  },
  "usp-s-printstream": {
    "price": 29.59,
    "wear": "Field-Tested"
  },
  "awp-chromatic-aberration": {
    "price": 26.19,
    "wear": "Field-Tested"
  },
  "driver-gloves-black-tie": {
    "price": 95.03,
    "wear": "Field-Tested"
  },
  "moto-gloves-3rd-commando-company": {
    "price": 32.4,
    "wear": "Field-Tested"
  },
  "specialist-gloves-field-agent": {
    "price": 91.51,
    "wear": "Field-Tested"
  },
  "sport-gloves-big-game": {
    "price": 103.24,
    "wear": "Field-Tested"
  },
  "five-seven-scrawl": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "mac-10-ensnared": {
    "price": 0.05,
    "wear": "Field-Tested"
  },
  "mag-7-foresight": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "mp5-sd-necro-jr": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "p2000-lifted-spirits": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "scar-20-poultrygeist": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "sawed-off-spirit-board": {
    "price": 0.06,
    "wear": "Field-Tested"
  },
  "pp-bizon-space-cat": {
    "price": 0.44,
    "wear": "Field-Tested"
  },
  "g3sg1-dream-glade": {
    "price": 0.45,
    "wear": "Field-Tested"
  },
  "m4a1-s-night-terror": {
    "price": 0.5,
    "wear": "Field-Tested"
  },
  "xm1014-zombie-offensive": {
    "price": 0.42,
    "wear": "Field-Tested"
  },
  "usp-s-ticket-to-hell": {
    "price": 0.45,
    "wear": "Field-Tested"
  },
  "dual-berettas-melondrama": {
    "price": 4.72,
    "wear": "Field-Tested"
  },
  "famas-rapid-eye-movement": {
    "price": 4.63,
    "wear": "Field-Tested"
  },
  "mp7-abyssal-apparition": {
    "price": 4.61,
    "wear": "Field-Tested"
  },
  "ak-47-nightwish": {
    "price": 47.49,
    "wear": "Field-Tested"
  },
  "bowie-knife-lore": {
    "price": 70.58,
    "wear": "Field-Tested"
  },
  "butterfly-knife-gamma-doppler": {
    "price": 1641.01,
    "wear": "Minimal Wear"
  },
  "shadow-daggers-black-laminate": {
    "price": 33.59,
    "wear": "Field-Tested"
  },
  "usp-s-27": {
    "price": 0.35,
    "wear": "Field-Tested"
  },
  "desert-eagle-calligraffiti": {
    "price": 0.35,
    "wear": "Field-Tested"
  },
  "mp5-sd-statics": {
    "price": 0.28,
    "wear": "Field-Tested"
  },
  "aug-luxe-trim": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "m249-hypnosis": {
    "price": 0.58,
    "wear": "Field-Tested"
  },
  "r8-revolver-tango": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "scar-20-trail-blazer": {
    "price": 0.42,
    "wear": "Field-Tested"
  },
  "m4a4-turbine": {
    "price": 1.01,
    "wear": "Field-Tested"
  },
  "dual-berettas-hydro-strike": {
    "price": 0.85,
    "wear": "Field-Tested"
  },
  "mac-10-saib-oni": {
    "price": 0.97,
    "wear": "Field-Tested"
  },
  "p90-randy-rush": {
    "price": 0.51,
    "wear": "Field-Tested"
  },
  "ssg-08-rapid-transit": {
    "price": 1.09,
    "wear": "Field-Tested"
  },
  "ak-47-the-outsiders": {
    "price": 5.34,
    "wear": "Field-Tested"
  },
  "p250-epicenter": {
    "price": 3.62,
    "wear": "Field-Tested"
  },
  "ump-45-neo-noir": {
    "price": 3.71,
    "wear": "Field-Tested"
  },
  "glock-18-gold-toof": {
    "price": 24.6,
    "wear": "Field-Tested"
  },
  "m4a1-s-vaporwave": {
    "price": 38.71,
    "wear": "Field-Tested"
  },
  "kukri-knife-night-stripe": {
    "price": 43.92,
    "wear": "Field-Tested"
  },
  "kukri-knife-scorched": {
    "price": 37.18,
    "wear": "Field-Tested"
  },
  "kukri-knife-stained": {
    "price": 51.97,
    "wear": "Field-Tested"
  },
  "pp-bizon-night-riot": {
    "price": 0.24,
    "wear": "Field-Tested"
  },
  "five-seven-flame-test": {
    "price": 0.21,
    "wear": "Field-Tested"
  },
  "mp9-black-sand": {
    "price": 0.19,
    "wear": "Field-Tested"
  },
  "p2000-urban-hazard": {
    "price": 0.21,
    "wear": "Field-Tested"
  },
  "r8-revolver-grip": {
    "price": 0.43,
    "wear": "Field-Tested"
  },
  "sg-553-aloha": {
    "price": 0.21,
    "wear": "Field-Tested"
  },
  "xm1014-oxide-blaze": {
    "price": 0.17,
    "wear": "Field-Tested"
  },
  "glock-18-moonrise": {
    "price": 0.82,
    "wear": "Field-Tested"
  },
  "negev-lionfish": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "nova-wild-six": {
    "price": 0.38,
    "wear": "Field-Tested"
  },
  "mag-7-swag-7": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "ump-45-arctic-wolf": {
    "price": 0.39,
    "wear": "Field-Tested"
  },
  "aug-stymphalian": {
    "price": 2.83,
    "wear": "Field-Tested"
  },
  "awp-mortis": {
    "price": 2.97,
    "wear": "Field-Tested"
  },
  "usp-s-cortex": {
    "price": 3.14,
    "wear": "Field-Tested"
  },
  "m4a4-neo-noir": {
    "price": 26.01,
    "wear": "Field-Tested"
  },
  "aug-tom-cat": {
    "price": 0.53,
    "wear": "Field-Tested"
  },
  "awp-capillary": {
    "price": 0.66,
    "wear": "Field-Tested"
  },
  "cz75-auto-distressed": {
    "price": 0.48,
    "wear": "Field-Tested"
  },
  "desert-eagle-blue-ply": {
    "price": 0.41,
    "wear": "Field-Tested"
  },
  "mp5-sd-desert-strike": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "negev-prototype": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "r8-revolver-bone-forged": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "p2000-acid-etched": {
    "price": 0.59,
    "wear": "Field-Tested"
  },
  "scar-20-enforcer": {
    "price": 0.53,
    "wear": "Field-Tested"
  },
  "sg-553-darkwing": {
    "price": 0.63,
    "wear": "Field-Tested"
  },
  "ssg-08-fever-dream": {
    "price": 0.82,
    "wear": "Field-Tested"
  },
  "ak-47-phantom-disruptor": {
    "price": 4.84,
    "wear": "Field-Tested"
  },
  "mac-10-disco-tech": {
    "price": 4.87,
    "wear": "Field-Tested"
  },
  "m4a1-s-player-two": {
    "price": 44.39,
    "wear": "Field-Tested"
  },
  "glock-18-bullet-queen": {
    "price": 45.26,
    "wear": "Field-Tested"
  },
  "navaja-knife-damascus-steel": {
    "price": 37.4,
    "wear": "Field-Tested"
  },
  "navaja-knife-tiger-tooth": {
    "price": 82.19,
    "wear": "Minimal Wear"
  },
  "stiletto-knife-marble-fade": {
    "price": 365.4,
    "wear": "Minimal Wear"
  },
  "talon-knife-damascus-steel": {
    "price": 238.54,
    "wear": "Field-Tested"
  },
  "talon-knife-tiger-tooth": {
    "price": 501.34,
    "wear": "Minimal Wear"
  },
  "ursus-knife-marble-fade": {
    "price": 149.78,
    "wear": "Minimal Wear"
  },
  "sg-553-heavy-metal": {
    "price": 0.5,
    "wear": "Field-Tested"
  },
  "glock-18-clear-polymer": {
    "price": 0.46,
    "wear": "Field-Tested"
  },
  "m249-o-s-i-p-r": {
    "price": 0.28,
    "wear": "Field-Tested"
  },
  "cz75-auto-circaetus": {
    "price": 0.31,
    "wear": "Field-Tested"
  },
  "ump-45-oscillator": {
    "price": 0.36,
    "wear": "Field-Tested"
  },
  "r8-revolver-junk-yard": {
    "price": 0.3,
    "wear": "Field-Tested"
  },
  "nova-windblown": {
    "price": 0.28,
    "wear": "Field-Tested"
  },
  "p250-cyber-shell": {
    "price": 0.35,
    "wear": "Field-Tested"
  },
  "negev-dev-texture": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "mac-10-button-masher": {
    "price": 0.36,
    "wear": "Field-Tested"
  },
  "desert-eagle-trigger-discipline": {
    "price": 0.66,
    "wear": "Field-Tested"
  },
  "ak-47-slate": {
    "price": 3.92,
    "wear": "Field-Tested"
  },
  "mp9-food-chain": {
    "price": 3.09,
    "wear": "Field-Tested"
  },
  "xm1014-xoxo": {
    "price": 3.3,
    "wear": "Field-Tested"
  },
  "galil-ar-chromatic-aberration": {
    "price": 3.35,
    "wear": "Field-Tested"
  },
  "usp-s-the-traitor": {
    "price": 27.71,
    "wear": "Field-Tested"
  },
  "m4a4-in-living-color": {
    "price": 26.33,
    "wear": "Field-Tested"
  },
  "negev-ultralight": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "p2000-gnarled": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "sg-553-ol-rusty": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "ssg-08-mainframe-001": {
    "price": 0.11,
    "wear": "Field-Tested"
  },
  "p250-cassette": {
    "price": 0.09,
    "wear": "Field-Tested"
  },
  "p90-freight": {
    "price": 0.08,
    "wear": "Field-Tested"
  },
  "pp-bizon-runic": {
    "price": 0.1,
    "wear": "Field-Tested"
  },
  "mag-7-monster-call": {
    "price": 0.38,
    "wear": "Field-Tested"
  },
  "tec-9-brother": {
    "price": 0.36,
    "wear": "Field-Tested"
  },
  "mac-10-allure": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "galil-ar-connexion": {
    "price": 0.34,
    "wear": "Field-Tested"
  },
  "mp5-sd-kitbash": {
    "price": 0.32,
    "wear": "Field-Tested"
  },
  "m4a4-tooth-fairy": {
    "price": 3.09,
    "wear": "Field-Tested"
  },
  "glock-18-vogue": {
    "price": 3.16,
    "wear": "Field-Tested"
  },
  "xm1014-entombed": {
    "price": 2.89,
    "wear": "Field-Tested"
  },
  "desert-eagle-printstream": {
    "price": 28.25,
    "wear": "Field-Tested"
  },
  "ak-47-legion-of-anubis": {
    "price": 27.27,
    "wear": "Field-Tested"
  },
  "nomad-knife-blue-steel": {
    "price": 115.72,
    "wear": "Field-Tested"
  },
  "nomad-knife-scorched": {
    "price": 66.5,
    "wear": "Field-Tested"
  },
  "paracord-knife-fade": {
    "price": 178.75,
    "wear": "Minimal Wear"
  },
  "skeleton-knife-blue-steel": {
    "price": 168.08,
    "wear": "Field-Tested"
  },
  "skeleton-knife-scorched": {
    "price": 105.46,
    "wear": "Field-Tested"
  },
  "survival-knife-fade": {
    "price": 161.21,
    "wear": "Minimal Wear"
  }
};

const snapshot: Record<string, { price: number; wear: string }> = { ...basePrices, ...premiumPrices, ...weaponPrices };
/**
 * Every reference price. `price` is what one random drop is worth on average: the mean over the wears the item
 * drops in, weighted by their odds (each wear has its own price in wear-prices.ts). `wear` is the single wear of
 * the original snapshot, used for items saved before wears existed.
 */
export const referencePrices: Record<string, { price: number; wear: string }> = Object.fromEntries(
  [...new Set([...Object.keys(snapshot), ...Object.keys(wearData)])].map((id) => {
    const ev = expectedWearUsd(id);
    return [id, { price: ev != null ? Math.round(ev * 100) / 100 : snapshot[id].price, wear: snapshot[id]?.wear ?? "Field-Tested" }];
  })
);
