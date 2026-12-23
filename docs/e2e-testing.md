# Browser tests (Playwright)

The browser tests live in their own repo, [colorly-e2e](https://github.com/TheIncredibleIllmo/colorly-e2e), with their own pipeline (`colorly-e2e-ci`). How to run them, how they sign in without Microsoft and how the fake camera works: [colorly-e2e's docs](https://github.com/TheIncredibleIllmo/colorly-e2e/blob/main/docs/running-the-tests.md). The overall plan is in [testing-strategy.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/testing/testing-strategy.md).

The suite runs in this repo's CD pipeline **before** anything is deployed: it starts the API and this web app on the build agent and deploys only if every journey passes. Pull request checks stay lint, types, unit tests and a build.

## What this app provides for them

- **Test sign-in.** With `E2E_SIGNING_KEY` set (at least 32 characters, the same value as the API's `E2E__SigningKey`), `src/lib/auth.ts` swaps Entra for a "credentials" provider (id `e2e`) and mints the access token itself, with the claims an Entra token has (`oid`, `scp`, `roles`). The app refuses to start if both this key and `ENTRA_CLIENT_ID` are set. Never set it in a deployed environment; the API ignores such tokens outside Development anyway.
- **Test ids.** The tests find things by `data-testid`. Renaming or removing one breaks a test in colorly-e2e: change the test in the same breath (web pull request first, then the tests' pull request), or keep the old id until the tests move.
- **Local run.** colorly-e2e can start this app's dev server itself (`COLORLY_WEB_DIR`), or use one already running on port 3000 that was started with the same `E2E_SIGNING_KEY`.
