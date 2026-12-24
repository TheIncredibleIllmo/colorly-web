'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import { type ReactNode, Suspense } from 'react';
import { QueryErrorToast } from '@/components/query-error-toast';
import { ServiceWorkerRegistrar } from '@/components/service-worker-registrar';
import { TelemetryProvider } from '@/components/telemetry-provider';
import { Toaster } from '@/components/ui/sonner';
import { ApplySavedLocale } from '@/features/account/components/ApplySavedLocale';
import { OfflineSync } from '@/features/offline/components/OfflineSync';
import { SessionToken } from '@/features/auth/components/SessionToken';
import { OnboardingProvider } from '@/features/onboarding/components/OnboardingProvider';
import { TOAST_DURATION_MS } from '@/config/constants';
import { getQueryClient } from '@/lib/query-client';

/** App-wide client providers: the session, server state (TanStack Query) and toasts. The theme needs none: it is a class on <html>. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <SessionToken />
      <QueryClientProvider client={getQueryClient()}>
        {/* Reads the URL, so it waits behind Suspense and the page stays static. */}
        <Suspense>
          <ApplySavedLocale />
          <TelemetryProvider />
        </Suspense>
        <QueryErrorToast />
        <ServiceWorkerRegistrar />
        <OfflineSync />
        <OnboardingProvider>{children}</OnboardingProvider>
        <Toaster position="bottom-center" richColors duration={TOAST_DURATION_MS} closeButton />
      </QueryClientProvider>
    </SessionProvider>
  );
}
