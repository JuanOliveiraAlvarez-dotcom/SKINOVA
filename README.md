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

- Responsive landing page
- Featured demo cases
- Session-only fictional credit balance
- Simulated case opening
- Illustrative CS2 collection catalogue
- Demo leaderboard and coming-soon Battles section

## Next milestones

1. Persistent demo profiles and collections.
2. Admin-managed catalogue and drop tables.
3. Accessible opening animation and motion preferences.
4. Demo-only upgrade and multiplayer battle simulations.
5. Automated tests, deployment and performance review.
