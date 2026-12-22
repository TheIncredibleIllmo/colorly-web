---
trigger: glob
globs: **/src/**/*.ts, **/src/**/*.tsx
---

# TypeScript and React

Baseline: Next.js 16 (App Router, Cache Components on), React 19.2, TypeScript strict. Design: `docs/`.

- **No `any`**, no non-null `!` to silence a real maybe-null. API shapes come from `src/lib/api-types.ts` (generated, never edited by hand; `npm run api:types`), re-exported per feature in `features/<domain>/types.ts`.
- **Server Components by default.** Put `'use client'` on the leaf that needs state, effects, browser APIs or an interactive Base UI component, not on a page or layout.
- **Next.js 16:** `params` and `searchParams` are promises (`await params`); `PageProps<'/route'>` and `LayoutProps<'/route'>` are global types from `next typegen`. The request hook file is `src/proxy.ts`, not `middleware.ts`. With Cache Components, anything that reads the request (dynamic params, `useSearchParams`) sits inside a `<Suspense>` boundary, so the page shell stays static. Read `node_modules/next/dist/docs/` before using an API you are not sure of (see `AGENTS.md`).
- **React 19 lint rules are errors:** no `setState` directly in an effect (derive during render, or use `useSyncExternalStore` for browser state); effects only synchronise with something outside React.
- **Server state is TanStack Query**, never `useState` + `fetch` and never Zustand. Every call goes through `apiClient` (`src/lib/api-client.ts`) inside a hook in the feature's `api/` folder. Catalog reads keep the 60 s `staleTime`; lists use `placeholderData: keepPreviousData`.
- **UI is shadcn/ui on Base UI** (`src/components/ui/`, added with `npx shadcn@latest add <name>`; we own that code and may edit it, e.g. the `info`/`success`/`warning` badges), **Tailwind CSS v4** utilities and **Lucide** icons (`lucide-react`). Base UI APIs, not Radix: `render` instead of `asChild`, `onValueChange` with arrays on `ToggleGroup`, `items` on `Select`. Colors are the theme tokens (`bg-primary`, `text-muted-foreground`, `text-warning`), never hard-coded, except a paint's own color. Dark mode is the `.dark` class on `<html>`; never write a screen-specific dark style.
- **Text is never hard-coded**: `useTranslations` / `getTranslations` with a key that exists in both `messages/en.json` and `messages/es.json` (the `new-i18n-key` skill). Use ICU plurals for counts.
- Links and redirects use `@/i18n/navigation` (`Link`, `useRouter`, `redirect`), which adds the locale prefix; never `next/link` with a hand-built `/en/...`.
- **No magic numbers or strings.** A delay, a limit, a count, a storage key, an API path or a route is a named constant in `src/config/constants.ts` (app-wide), `src/config/routes.ts` (routes; build every link from `ROUTES`) or the feature's `constants.ts`, with a comment saying what it means. Debounce with `useDebouncedValue` (`features/paints/hooks/`), not a hand-written `setTimeout` in an effect.
- Never put a secret in a `NEXT_PUBLIC_*` variable.
