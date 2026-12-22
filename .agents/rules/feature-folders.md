---
trigger: glob
globs: **/src/app/**, **/src/features/**, **/src/components/**, **/messages/**
---

# Feature folders

Design: `docs/folder-structure.md`.

- **`src/app/[locale]/`** is routing only: a page reads its params, calls `setRequestLocale(locale)` when it awaits them, and renders a view from `features/`. No business logic, no data fetching hooks. Public routes are under `(public)/`, signed-in ones under `(authenticated)/`.
- **`src/features/<domain>/`** holds a product domain: `api/` (TanStack Query hooks, one per endpoint), `components/`, `lib/` (pure helpers, such as the URL filters), `schemas/` (Zod, where there are forms), `store/` (Zustand, only for real client-only state), `types.ts`. A feature does not import another feature; what two features need moves to `src/components/` (UI) or `src/lib/` (SDK setup), only once two need it.
- **`src/components/`** is app-wide UI only (header, providers, theme and locale switches). **`src/lib/`** is one file per SDK (API client, query client, generated API types). **`src/utils/`** is pure functions with no imports from `lib/`.
- **Constants:** app-wide defaults in `src/config/constants.ts`, routes in `src/config/routes.ts`, a feature's own in `src/features/<domain>/constants.ts`. A feature-local non-network hook lives in the feature's `hooks/` folder.
- **Tests sit next to the code** (`PaintRow.tsx` and `PaintRow.test.tsx`), Vitest and Testing Library; render with `renderWithIntl` from `src/test/render.tsx`. Every hook, helper and component with logic gets one. `messages/messages.test.ts` fails when a key is in one language only.
- No top-level `hooks/` folder, no `app/api/` BFF: the browser calls the .NET API directly.
