# SKINOVA

**Open. Collect. Compete.** — a free CS2 collection simulator.

SKINOVA is an independent fan-made demo. It uses fictional credits and simulated collection drops only.

## Safety and scope

- No deposits, cash wagers, paid credits, withdrawals, transfers or cash-equivalent prizes.
- Catalogue entries use CS2 item names as illustrative references. Item cards show the public CS2 item renders listed by the community [CSGO-API](https://github.com/ByMykel/CSGO-API) catalogue, stored locally in `public/items/`. Case covers in `public/cases/` are original SKINOVA illustrations, not official case art.
- Every image has descriptive alt text and a text fallback if it fails to load.
- No Steam trading or inventory integration.
- No affiliation with Valve.

## Stack

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- Framer Motion
- Lucide icons

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Current MVP

- 20 cases from 5 to 25,000 free Nova Coins, including 7 event cases (Major, map, operation and season themes)
- 201 catalogue items across rifles, pistols, SMGs, shotguns, machine guns, knives, gloves and Zeus x27
- Case details with every possible item, its rarity, its exact drop chance and the case price before opening
- Roulette opening that always stops on the awarded item, with rarity colours and a special gold reveal
- Case filters (search, item type, event, price, sort) and catalogue filters (search, type, weapon, rarity, event)
- Session-only collection that receives every drop automatically; free demo-wallet refill
- Demo leaderboard and coming-soon Battles section

## Data and odds

- `lib/data/catalog.ts` – hand-written items and standard cases.
- `lib/data/event-items.ts` – items generated from CSGO-API for event cases and weapon-class coverage.
- `lib/data/events.ts` – event definitions and event cases. Add an event there, then cases with its `eventId`.
- `lib/odds.ts` – published CS2 tier odds (79.92 / 15.98 / 3.20 / 0.64 / 0.26 %), the same for every case.
  A tier with no case items falls back to catalogue items of the case weapon types, then to the whole catalogue.
- `npx tsx scripts/check-catalogue.ts` checks ids, images, event links and that odds add up to 100 %.

## Next milestones

1. Persistent demo profiles and collections.
2. Admin-managed catalogue and drop tables.
3. Accessible opening animation and motion preferences.
4. Demo-only upgrade and multiplayer battle simulations.
5. Automated tests, deployment and performance review.
