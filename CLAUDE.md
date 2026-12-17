# colorly-web

Colorly web app. Design docs live in the sibling repo: [colorly-api/docs](../colorly-api/docs/README.md).

Baseline: Next.js 16 / React 19.2 / TypeScript strict.

**Current state:** folder structure only. There is no `package.json` yet, so there are no build or test commands.

## Decisions

| Area | Use | Details (in `../colorly-api/docs/frontend/`) |
|---|---|---|
| Framework | Next.js App Router, Server Components by default | `nextjs-framework.md` |
| Layout | `app/` is routing only; logic in `src/features/<domain>/`; co-located tests | `folder-structure.md` |
| UI | PrimeReact v9 + PrimeFlex, not shadcn/ui | `ui-styling-strategy.md` |
| State | TanStack Query for server state, Zustand for client state | `state-management-strategy.md` |
| Forms and validation | React Hook Form + Zod; types inferred from schemas | `forms-strategy.md`, `validation-strategy.md` |
| Languages | `en` and `es`; add every key to both | `i18n/localization-strategy.md` |
| Tests | Vitest and Testing Library; Playwright in `e2e/` | `unit-testing-strategy.md` |
| CI/CD | Azure Pipelines | `../devops/ci-cd-strategy.md` |

## Rules

- Prefix names with `colorly-`.
- Work on a feature branch and open a pull request. Never commit or push to `main`.
- No `any`. Put `"use client"` only where state, effects or browser APIs are needed.
- Never expose server secrets through `NEXT_PUBLIC_*` variables.
