import { defineConfig, devices } from '@playwright/test';
import { CAMERA_VIDEO } from './e2e/support/camera';

// Browser tests against the real web app and the real API. See docs/e2e-testing.md.
// The API (the AppHost in ../colorly-api) must be running with E2E__SigningKey set to the same value as E2E_SIGNING_KEY here.
const signingKey = process.env.E2E_SIGNING_KEY;
if (!signingKey) throw new Error('Set E2E_SIGNING_KEY (at least 32 characters) to the same value as the API\'s E2E__SigningKey. See docs/e2e-testing.md.');

const WEB_PORT = 3000; // the API's CORS allows http://localhost:3000
const baseURL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: './e2e',
  expect: { timeout: 10_000 }, // the dev server compiles a page the first time it is opened
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The dev server compiles each page on first visit, so many workers at once make sign-out and the camera flaky: two is steady.
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'phone',
      // A fake camera: Chromium serves a flat-color video file instead of a real device, and says yes to the permission.
      use: {
        ...devices['Pixel 7'],
        permissions: ['camera'],
        launchOptions: {
          args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${CAMERA_VIDEO}`],
        },
      },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${WEB_PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      E2E_SIGNING_KEY: signingKey,
      AUTH_SECRET: process.env.AUTH_SECRET ?? 'e2e-only-auth-secret-not-used-anywhere-else',
      AUTH_URL: baseURL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:15180',
    },
  },
});
