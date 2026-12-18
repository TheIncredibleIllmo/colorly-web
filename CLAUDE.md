# colorly-web

Colorly web app. Design docs live in the sibling repo: [colorly-api/docs](../colorly-api/docs/README.md).

Baseline: Next.js 16 / React 19.2 / TypeScript strict, Node 24. The `.claude/rules/` files hold the idiom detail; read `AGENTS.md` (Next.js 16 differs from older versions).

**Current state:** Explore is built (brands, a brand's categories, the filtered paint list with "load more", the paint detail with its bottles and similar paints in other brands), in English and Spanish, with the light and dark themes. Not built yet: sign-in (`next-auth`), the favorite and Existences toggles, Match, Existences, Favorites, Recipes, Admin, Playwright tests.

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

| Area | Use | Details (in `../colorly-api/docs/frontend/`) |
|---|---|---|
| Framework | Next.js App Router, Server Components by default, Cache Components on | `nextjs-framework.md` |
| Layout | `app/` is routing only; logic in `src/features/<domain>/`; co-located tests | `folder-structure.md` |
| UI | shadcn/ui on Base UI, Tailwind CSS v4, Lucide icons, Geist; light/dark via the `.dark` class | `ui-styling-strategy.md` |
| shadcn tooling | The official shadcn MCP server (`.mcp.json`: search, view and add registry items) and the official `shadcn` skill (`.claude/skills/shadcn`, pinned in `skills-lock.json`; update with `npx skills update`) | `ui-styling-strategy.md` |
| State | TanStack Query (over Axios) for server state, Zustand for client state | `state-management-strategy.md` |
| API types | Generated from the API's OpenAPI document with `openapi-typescript` | `../api/openapi-tooling.md` |
| Forms and validation | React Hook Form + Zod; types inferred from schemas | `forms-strategy.md`, `validation-strategy.md` |
| Languages | `en` and `es` with `next-intl`, URL-prefixed; add every key to both | `i18n/localization-strategy.md` |
| Tests | Vitest and Testing Library; Playwright in `e2e/` | `unit-testing-strategy.md` |
| CI/CD | Azure Pipelines (`azure-pipelines/ci.yml`) | `../devops/ci-cd-strategy.md` |

## Rules

- Prefix names with `colorly-`.
- Work on a feature branch and open a pull request. Never commit or push to `main`.
- No `any`. Put `"use client"` only where state, effects or browser APIs are needed.
- Never expose server secrets through `NEXT_PUBLIC_*` variables.
- Every text in both `messages/en.json` and `messages/es.json`; every hook, helper and component with logic gets a co-located test.
- A commit runs lint, the type check and the unit tests (`.claude/hooks/pre-commit-checks.sh`).
