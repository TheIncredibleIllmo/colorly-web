'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { getQueryClient } from '@/lib/query-client';

/** App-wide client providers: the session, server state (TanStack Query) and toasts. The theme needs none: it is a class on <html>. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <QueryClientProvider client={getQueryClient()}>
        {children}
        <Toaster position="bottom-center" />
      </QueryClientProvider>
    </SessionProvider>
  );
}
