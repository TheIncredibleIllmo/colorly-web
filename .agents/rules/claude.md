---
trigger: always_on
---

# colorly-web

Colorly web app. Design docs for the web app are in [docs/](../../docs/README.md); the API, database and infrastructure docs are in the [colorly-api docs](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/README.md).

Baseline: Next.js 16 / React 19.2 / TypeScript strict, Node 24. The `.agents/rules/` (mirrored from `.claude/rules/`) files hold the idiom detail; read `AGENTS.md` (Next.js 16 differs from older versions).

**Current state:** Explore is built (brands, a brand's categories, the filtered paint list with "load more", the paint detail with its bottles, other barcodes, similar paints in other brands, shadow/highlight harmonies, and a link to Mix), in English and Spanish, with the light and dark themes. Also built: sign-in (`next-auth`), the favorite and Existences toggles, Favorites and Existences (with the pot count), Match (signed-in only: Measure color on a phone, Scan pot, a hand-off on a desktop), Recipes (list, detail, create and edit with React Hook Form + Zod, delete, convert to another brand, recipe pictures), painting Projects (1 to 6 ordered paints or a recipe per step, under the Recipes | Projects | Mix switch), Mix paints (`/recipes/mix`, Combine paints and Reach a color, under the same switch) and Playwright tests (in the colorly-e2e repo). Admin (Paints with their bottles, barcodes and other barcodes, Users, Brands, Import, Activity and the search index) is built too. Account (photo, language, erase the account) is built too. Also built: the shopping list (a switch at the top of Existences), mixes from paints you own on Match, counting many pots with the scanner, and reading your lists without a connection (`/offline`). The first-visit onboarding tour is built (device-scoped, replayable from the account menu), so everything in the MVP spec is built. The Admin lists show retired brands and earlier imports, and the language chosen is saved to the account and applied when signing in on another device.

## Commands

```bash
npm install
npm run dev            # http://localhost:3000; needs the API (the AppHost in ../colorly-api) at NEXT_PUBLIC_API_URL
npm run lint
npm run typecheck      # next typegen + tsc
npm test               # Vitest
npm run build
npm run api:types      # regenerate src/lib/api-types.ts from the running API's /openapi/v1.json
```

## Decisions

| Area | Use | Details (in `docs/`) |
|---|---|---|
| Framework | Next.js App Router, Server Components by default, Cache Components on | `nextjs-framework.md` |
| Layout | `app/` is routing only; logic in `src/features/<domain>/`; co-located tests | `folder-structure.md` |
| UI | shadcn/ui on Base UI, Tailwind CSS v4, Lucide icons, Geist; light/dark via the `.dark` class | `ui-styling-strategy.md` |
| State | TanStack Query (over Axios) for server state, Zustand for client state | `state-management-strategy.md` |
| API types | Generated from the API's OpenAPI document with `openapi-typescript` | [API repo: openapi-tooling.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/api/openapi-tooling.md) |
| Forms and validation | React Hook Form + Zod; types inferred from schemas | `forms-strategy.md`, `validation-strategy.md` |
| Languages | `en` and `es` with `next-intl`, URL-prefixed; add every key to both | `i18n/localization-strategy.md` |
| Tests | Vitest and Testing Library; browser tests in the [colorly-e2e](https://github.com/TheIncredibleIllmo/colorly-e2e) repo | `unit-testing-strategy.md` |
| CI/CD | Azure Pipelines (`azure-pipelines/ci.yml`) | [API repo: ci-cd-strategy.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/devops/ci-cd-strategy.md) |

## Rules

- Prefix names with `colorly-`.
- Docs live with the code they describe: web app docs in `docs/` here, API, database, infrastructure and product-wide docs in `colorly-api/docs`. Link to the other repo by its full GitHub address, never a `../` path. `npm run docs:check` checks it (CI and the pre-commit hook run it); see [docs/README.md](../../docs/README.md#where-docs-live).
- Work on a feature branch and open a pull request. Never commit or push to `main`.
- No magic numbers or strings: name them in `src/config/constants.ts`, `src/config/routes.ts` or the feature's `constants.ts`.
- No `any`. Put `"use client"` only where state, effects or browser APIs are needed.
- Never expose server secrets through `NEXT_PUBLIC_*` variables.
- Every text in both `messages/en.json` and `messages/es.json`; every hook, helper and component with logic gets a co-located test.
- A commit runs the docs link check, lint, the type check and the unit tests (`.claude/hooks/pre-commit-checks.sh` via `.agents/hooks.json`).
