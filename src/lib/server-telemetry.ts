const CLOUD_ROLE = 'colorly-web-server';
const TIMEOUT_MS = 3000;

function setting(connectionString: string, name: string): string | undefined {
  const pair = connectionString.split(';').find((part) => part.toLowerCase().startsWith(`${name.toLowerCase()}=`));
  return pair?.slice(name.length + 1).trim() || undefined;
}

/** The Application Insights record of one error on the web server. The query string is left out: it can hold what a person typed. */
export function errorEnvelope(key: string, error: Error & { digest?: string }, request: { path: string; method: string }, now: Date) {
  return {
    name: 'Microsoft.ApplicationInsights.Exception',
    time: now.toISOString(),
    iKey: key,
    tags: { 'ai.cloud.role': CLOUD_ROLE, 'ai.operation.name': `${request.method} ${request.path.split('?')[0]}` },
    data: {
      baseType: 'ExceptionData',
      baseData: {
        ver: 2,
        exceptions: [{ typeName: error.name, message: error.message, hasFullStack: Boolean(error.stack), stack: error.stack }],
        properties: error.digest ? { digest: error.digest } : {},
      },
    },
  };
}

/**
 * Sends a server error to Application Insights with one plain request, so the server needs no telemetry library. Off when
 * there is no connection string (a laptop, the browser tests). It never throws: reporting must not break the page.
 */
export async function reportServerError(error: unknown, request: { path: string; method: string }): Promise<void> {
  const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING;
  if (!connectionString) return;
  const key = setting(connectionString, 'InstrumentationKey');
  const endpoint = setting(connectionString, 'IngestionEndpoint');
  if (!key || !endpoint) return;
  try {
    await fetch(new URL('v2.1/track', endpoint), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([errorEnvelope(key, error instanceof Error ? error : new Error(String(error)), request, new Date())]),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // Nothing to do: the error itself is already in the server's own log.
  }
}
