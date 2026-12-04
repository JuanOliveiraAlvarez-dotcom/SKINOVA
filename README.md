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

- Case-first home: compact top bar, live event rotation, featured cases, weapon-type chips, budget / standard / premium sections and top demo drops
- Dedicated case page (`/case/[id]`) with art, price, per-rarity odds, every possible item and its chance
- Roulette that always stops on the awarded item; result screen with **Add to collection** or **Recycle** (fixed demo credit per rarity, not an item value) and no pressure to keep opening
- Free progression: daily check-in with streak, 5 daily missions, levels with coin and item rewards, collection sets, weekly event XP ×2 and a once-a-day free refill — all limits and renewal times are shown
- Collection (`/collection`): your items, sets to complete and the full 201-item catalogue with filters
- Ranking (`/ranking`): best drops today / this week / 30 days and recent openings. Simulated entries are always labelled **demo bot**
- Profile (`/profile`): level, balance, Nova Coin history, stats and reset
- Demo profile stored in `localStorage` only (`components/demo-store.tsx`)

## Data and odds

- `lib/data/catalog.ts` – hand-written items and standard cases.
- `lib/data/event-items.ts` – items generated from CSGO-API for event cases and weapon-class coverage.
- `lib/data/events.ts` – event definitions and event cases. Add an event there, then cases with its `eventId`.
- `lib/progression.ts` – levels, missions, check-in, refill, sets, recycle credit and weekly event rotation.
- `lib/demo-activity.ts` – deterministic, clearly labelled demo-bot activity for the feed and ranking.
- `lib/odds.ts` – published CS2 tier odds (79.92 / 15.98 / 3.20 / 0.64 / 0.26 %), the same for every case.
  A tier with no case items falls back to catalogue items of the case weapon types, then to the whole catalogue.
- `npx tsx scripts/check-catalogue.ts` checks ids, images, event links and that odds add up to 100 %.

## Next milestones

1. Persistent demo profiles and collections.
2. Admin-managed catalogue and drop tables.
3. Accessible opening animation and motion preferences.
4. Demo-only upgrade and multiplayer battle simulations.
5. Automated tests, deployment and performance review.
