/**
 * The test sign-in lets anyone be anyone, Admin included, so it must never run on Azure. App Service sets WEBSITE_SITE_NAME
 * itself. Called when the server starts (src/instrumentation.ts) and again where sign-in is set up.
 */
export function assertNoTestSignInOnAzure(env: Record<string, string | undefined> = process.env): void {
  if (env.E2E_SIGNING_KEY && env.WEBSITE_SITE_NAME) {
    throw new Error('E2E_SIGNING_KEY is set on an Azure host. The test sign-in is for a laptop or a build agent only: remove the setting.');
  }
}
