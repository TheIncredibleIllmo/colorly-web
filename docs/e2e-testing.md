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

The `phone` project starts Chromium with `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream` (no permission prompt) and `--use-file-for-fake-video-capture=e2e/fixtures/camera.y4m`, and grants the camera permission. The browser then serves that video file as the rear camera: a flat color (`CAMERA_RGB` in `e2e/support/camera.ts`), so a capture always reads the same color. The Match test seeds a paint in exactly that color and expects a "Camera Target" paint at the top of the matches with a confidence of at least 90%.

To use another color run `node e2e/support/make-camera-video.mjs R G B` and change `CAMERA_RGB` and `CAMERA_HEX` to match.

This proves that the page asks for the camera, shows the stream, reads the guide box and sends the right color. It does not prove that real phone cameras behave (auto white balance, glare, a rear camera choice): test those by hand on a device. A desktop run checks that Match shows the hand-off and never asks for the camera.

## Rules

- Find things by role, label or `data-testid`, never by CSS class.
- Wait for the API's answer (`page.waitForResponse`) before leaving a page that just saved something, or the browser cancels the call.
- No fixed sleeps. Assertions retry on their own.
- English locale (`/en/...`) unless the test is about Spanish.
- Next keeps the screens you came from alive but hidden, so a `data-testid` can match twice: in a test, look only at the visible one (`[data-testid="x"]:visible`).
- A second person in a test gets their own browser context (`browser.newContext()` and `signIn`), never a cleared cookie in the same one: a request still in flight can write the old cookie back.
- Workers are set to 2 in `playwright.config.ts`. The dev server compiles each page on first visit, and with more workers the sign-out and camera tests become flaky. Against a built app (`npm run build && npm start`) more workers are fine.
- Not covered locally: changing a person's role (the API also writes it to Entra) and the real Microsoft sign-in page.
