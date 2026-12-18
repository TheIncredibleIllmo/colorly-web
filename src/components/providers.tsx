'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { PrimeReactProvider } from 'primereact/api';
import type { ReactNode } from 'react';
import { getQueryClient } from '@/lib/query-client';

/** App-wide client providers: server state (TanStack Query) and PrimeReact's context (theme switching). */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <PrimeReactProvider>
      <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
    </PrimeReactProvider>
  );
}
