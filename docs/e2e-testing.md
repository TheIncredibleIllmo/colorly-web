# Browser tests (Playwright)

The tests in `e2e/` drive a real browser against the real web app and the real API. They cover journeys: sign in, put a paint in Favorites, count the pots in Existences, and so on. Anything that fits in one component stays a Vitest test ([unit-testing-strategy.md](unit-testing-strategy.md)). The overall plan is in [testing-strategy.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/testing/testing-strategy.md).

## Run them

1. Start the API with the test key (in `colorly-api`): `E2E__SigningKey=<at least 32 characters> dotnet run --project Colorly.AppHost`.
2. In this repo, with the same value: `E2E_SIGNING_KEY=<same value> npm run e2e`. Playwright starts the web app on port 3000 by itself (or reuses one already running, which must have been started with the same `E2E_SIGNING_KEY`).

`npm run e2e:ui` opens Playwright's UI. A failed test keeps a screenshot and a trace in `test-results/` (`npx playwright show-trace <file>`). The HTML report is in `playwright-report/`.

Every test runs twice: the `desktop` project and the `phone` project (a Pixel 7 screen).

## Signing in without Microsoft

Entra's sign-in page asks for a real account and a code, and Microsoft may block automated sign-in, so a browser test cannot use it. Instead both sides have a test mode, switched on by the **same secret key**:

- **API** (`E2E:SigningKey`, Development only): accepts tokens signed with the key. See [authentication-strategy.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/auth/authentication-strategy.md#signing-in-from-browser-tests-playwright).
- **Web** (`E2E_SIGNING_KEY`): `src/lib/auth.ts` swaps Entra for a "credentials" provider and mints the access token itself (the claims an Entra token has: `oid`, `scp`, `roles`). The app refuses to start if both this key and `ENTRA_CLIENT_ID` are set.

A test calls `signInAs()` (`e2e/fixtures.ts`), which posts to that provider and keeps the session cookie in the browser. Each test gets a brand-new user, so tests never share favorites or Existences. `signInAs({ role: 'Admin' })` makes an Admin.

What this does not test: the Microsoft-hosted page itself and the redirect to it. Check those by hand when the tenant branding or the app registration changes.

## Test data

Paints are created once per worker through the API as an Admin (`seedPaints` in `e2e/support/api.ts`), with names and a brand category unique to the run, so repeated runs on the same database never collide. Tests list that category instead of searching, because the search is typo tolerant and would match more than one paint. The paints stay in the local database.

## The camera

The `phone` project starts Chromium with `--use-fake-device-for-media-stream` and `--use-fake-ui-for-media-stream`, and grants the camera permission. The browser then serves a generated test picture (a green frame with a moving pattern) as the camera, with no prompt and no hardware. That proves the page asks for the camera, shows the stream and captures a frame. It does not prove that real phone cameras behave: test those by hand on a device.

## Rules

- Find things by role, label or `data-testid`, never by CSS class.
- Wait for the API's answer (`page.waitForResponse`) before leaving a page that just saved something, or the browser cancels the call.
- No fixed sleeps. Assertions retry on their own.
- English locale (`/en/...`) unless the test is about Spanish.
