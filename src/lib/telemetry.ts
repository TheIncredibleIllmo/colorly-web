'use client';

import { ApplicationInsights, DistributedTracingModes, type ITelemetryItem } from '@microsoft/applicationinsights-web';

const CLOUD_ROLE = 'colorly-web';

let client: ApplicationInsights | null = null;

function hostOf(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).host;
  } catch {
    return undefined;
  }
}

/**
 * Starts browser telemetry against Azure Application Insights once per tab.
 * Leaves telemetry completely off when no connection string is configured (local dev, tests, E2E).
 */
export function initTelemetry(
  connectionString: string | null | undefined,
  options?: { version?: string; apiUrl?: string },
): ApplicationInsights | null {
  if (client) return client;
  const trimmed = connectionString?.trim();
  if (!trimmed) return null;

  const apiHost = hostOf(options?.apiUrl ?? process.env.NEXT_PUBLIC_API_URL);
  const instance = new ApplicationInsights({
    config: {
      connectionString: trimmed,
      enableAutoRouteTracking: true,
      enableCorsCorrelation: true,
      distributedTracingMode: DistributedTracingModes.W3C,
      ...(apiHost ? { correlationHeaderDomains: [apiHost] } : {}),
      enableUnhandledPromiseRejectionTracking: true,
      disableFetchTracking: false,
    },
  });

  instance.addTelemetryInitializer((item: ITelemetryItem) => {
    item.tags = item.tags ?? {};
    item.tags['ai.cloud.role'] = CLOUD_ROLE;
    if (options?.version) item.tags['ai.application.ver'] = options.version;
  });

  instance.loadAppInsights();
  client = instance;
  return client;
}

export function trackPageView(uri: string) {
  client?.trackPageView({ uri });
}

export function trackException(error: Error) {
  client?.trackException({ exception: error });
}

/** Test-only reset so unit tests can re-initialize the singleton cleanly. */
export function resetTelemetryForTest() {
  client = null;
}
