# colorly-web documentation

Design docs for the web app. The API, database, infrastructure, DevOps and product-wide docs are in the [colorly-api docs](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/README.md).

## Where docs live

A document lives in the repo of the code it describes.

- **Here (`colorly-web/docs`):** the web app. Framework, UI and styling, components, state, forms, i18n, PWA, error handling, web testing, and the Figma mockup spec.
- **In `colorly-api/docs`:** the API, database, infrastructure, DevOps, observability, and decisions or workflows for the product as a whole (auth, MVP scope, one workflow per app section).
- **A change that touches both** gets one doc in each repo, each describing its own side and linking to the other.
- **Links across repos are full `https://github.com/TheIncredibleIllmo/...` addresses**, never `../../colorly-api/...`. A path out of the repo works on one laptop and is broken on GitHub. Links inside this repo stay relative.
- **Not sure?** Ask which repo you would open to change the thing the doc describes.

`npm run docs:check` fails on a broken relative link and on a relative link that leaves the repo. CI and the pre-commit hook run it.

## Index

| Doc | What it holds |
|---|---|
| [nextjs-framework.md](nextjs-framework.md) | Next.js 16, App Router, Content Security Policy |
| [folder-structure.md](folder-structure.md) | Feature folders, loading states, environment variables |
| [ui-styling-strategy.md](ui-styling-strategy.md) | shadcn/ui on Base UI, Tailwind CSS v4, the design tokens shared with Figma, light and dark themes |
| [mvp-mockup-spec.md](mvp-mockup-spec.md) | Every MVP screen, its states and components; the Figma handoff |
| [state-management-strategy.md](state-management-strategy.md) | TanStack Query for server state, Zustand for client state |
| [validation-strategy.md](validation-strategy.md) | Zod schemas and inferred types |
| [forms-strategy.md](forms-strategy.md) | React Hook Form |
| [error-handling-strategy.md](error-handling-strategy.md) | Toasts, error boundaries, what the user sees |
| [i18n/localization-strategy.md](i18n/localization-strategy.md) | English and Spanish with `next-intl` |
| [token-refresh-strategy.md](token-refresh-strategy.md) | `next-auth` and Entra External ID, refreshing the access token |
| [feature-flags-consumption.md](feature-flags-consumption.md) | Reading the API's evaluated feature flags |
| [camera-color-extraction.md](camera-color-extraction.md) | Measuring a color from the camera in the browser |
| [onboarding-strategy.md](onboarding-strategy.md) | The first-time app tour |
| [mobile-pwa-strategy.md](mobile-pwa-strategy.md) | Responsive installable web app (PWA) |
| [seo-metadata-strategy.md](seo-metadata-strategy.md) | SEO and metadata |
| [realtime-signalr.md](realtime-signalr.md) | SignalR for real-time updates (the recommendation is not to use it in the MVP) |
| [unit-testing-strategy.md](unit-testing-strategy.md) | Vitest and Testing Library |
| [testing-on-a-phone.md](testing-on-a-phone.md) | Trying the local app on a real phone: a Dev Tunnel with fixed https addresses, the Entra redirect URI, CORS, how to undo it |
| [e2e-testing.md](e2e-testing.md) | Where the Playwright browser tests live (the colorly-e2e repo) and what this app provides for them |
