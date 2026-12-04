# Frontend architecture

- `app/`: Next.js routes, layouts, global styles and route states.
- `components/`: reusable visual components shared by routes.
- `lib/data/`: catalogue and demo content; no UI markup.
- `types/`: shared TypeScript domain models.
- `docs/`: product scope, roadmap and implementation notes.

## Catalogue conventions
Every skin and case has a stable string ID. Case contents refer to skin IDs rather than duplicating skin data. Catalogue entries are fictional demo data and have no monetary or transferable value.

## Next architecture steps
1. Extract case cards and collection panels.
2. Move simulator state into a dedicated hook.
3. Add unit tests for credit checks and drop selection.
4. Introduce persistence only for free-play demo profiles.
