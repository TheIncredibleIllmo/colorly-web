---
name: new-feature
description: Scaffold a feature folder (or a new endpoint in one) in colorlyb-web, with its TanStack Query hook, types from the generated API types, a component, messages in both languages and co-located Vitest tests. Use when adding a screen or calling a new API route.
---

# New feature

Read `docs/folder-structure.md`, `.claude/rules/` and the matching workflow in `../colorlyb-api/docs/workflows/` (the API repo, checked out next to this one) first. `src/features/paints/` is the model to copy.

1. **Types.** If the API changed, regenerate `src/lib/api-types.ts` (`npm run api:types` with the AppHost running). Re-export the schemas the feature uses from `src/features/<domain>/types.ts`.
2. **Hook.** `src/features/<domain>/api/use<Thing>.ts`: `useQuery` / `useInfiniteQuery` / `useMutation` over `apiClient` (paths relative to `/api/v1`), a stable `queryKey` starting with the domain, `signal` passed to the request. Mutations that toggle something update the cached page with `setQueryData` instead of refetching.
3. **Form input** (if any): a Zod schema in `schemas/`, the type inferred from it (`z.infer`), React Hook Form with `zodResolver` (see `forms-strategy.md`).
4. **Component(s)** in `components/`, `'use client'` only where needed, shadcn/ui components from `src/components/ui/` (add a missing one with `npx shadcn@latest add`), Tailwind utilities, Lucide icons, text through `useTranslations`.
5. **Route.** A thin `page.tsx` under `src/app/[locale]/(public|authenticated)/...` that renders the view; wrap it in `<Suspense>` when the view reads the URL.
6. **Messages.** Add every new key to both `messages/en.json` and `messages/es.json` (the `new-i18n-key` skill).
7. **Tests**, co-located: the hook with a mocked `apiClient`, pure helpers, and each component with logic (`renderWithIntl`).
8. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`, then use the `nextjs-boundary-reviewer` agent.
