import { QueryClient } from '@tanstack/react-query';
import { CATALOG_STALE_TIME_MS, QUERY_RETRIES } from '@/config/constants';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: CATALOG_STALE_TIME_MS,
        retry: QUERY_RETRIES,
        refetchOnWindowFocus: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** A new client for each server render; one client for the whole session in the browser. */
export function getQueryClient() {
  if (typeof window === 'undefined') return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
