import type { Instrumentation } from 'next';
import { assertNoTestSignInOnAzure } from '@/lib/server-guard';
import { reportServerError } from '@/lib/server-telemetry';

/** Runs once when the server starts. An error here stops it. */
export function register() {
  assertNoTestSignInOnAzure();
}

/** Every error a page, route or action throws on the server. */
export const onRequestError: Instrumentation.onRequestError = (error, request) => reportServerError(error, request);
