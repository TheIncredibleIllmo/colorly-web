'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { initTelemetry, trackPageView } from '@/lib/telemetry';

/**
 * Loads the runtime Application Insights config once and records Next.js App Router navigations.
 * Renders nothing and is a complete no-op when telemetry is not configured.
 */
export function TelemetryProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ready = useRef(false);
  const currentUri = searchParams.size > 0 ? `${pathname}?${searchParams.toString()}` : pathname;
  const latestUri = useRef(currentUri);

  useEffect(() => {
    latestUri.current = currentUri;
    if (ready.current) trackPageView(currentUri);
  }, [currentUri]);

  useEffect(() => {
    let active = true;
    fetch('/api/config/telemetry')
      .then((res) => (res.ok ? (res.json() as Promise<{ connectionString?: string | null; version?: string }>) : null))
      .then((config) => {
        if (!active || !config?.connectionString) return;
        const ai = initTelemetry(config.connectionString, { version: config.version });
        if (ai) {
          ready.current = true;
          trackPageView(latestUri.current);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return null;
}
