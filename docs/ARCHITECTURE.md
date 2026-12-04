# Frontend architecture

- `app/`: Next.js routes, layouts, global styles and route states.
- `components/`: reusable visual components shared by routes.
- `lib/data/`: catalogue and demo content; no UI markup.
- `types/`: shared TypeScript domain models.
- `docs/`: product scope, roadmap and implementation notes.

## Catalogue conventions
Every skin and case has a stable string ID. Case contents refer to skin IDs rather than duplicating skin data. Catalogue entries are fictional demo data and have no monetary or transferable value.

## Simulator modules
- `components/case-card.tsx`, `case-view.tsx`, `roulette.tsx`, `catalogue-browser.tsx`, `skin-art.tsx`, `price.tsx` ($ reference and item tiles), `demo-store.tsx` (local profile: open, sell, upgrade, contracts, battles, achievements).
- `lib/economy.ts`, `lib/trade.ts`, `lib/achievements.ts`: pure economy and game rules; the store applies their results.
- `lib/odds.ts`: case pools, per-item chances and the drop roll. The roulette places the rolled item at a fixed index and stops inside that card.
- `lib/data/events.ts`: limited-time event model (`major`, `map`, `operation`, `season`).

## Next architecture steps
1. Move simulator state into a dedicated hook.
2. Add unit tests for credit checks and drop selection.
3. Introduce persistence only for free-play demo profiles.
