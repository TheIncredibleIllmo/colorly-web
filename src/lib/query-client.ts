import { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { CATALOG_STALE_TIME_MS, QUERY_RETRIES, TIMEOUT_RETRIES } from '@/config/constants';

/**
 * Whether a failed read is worth asking again without the person noticing. A lost connection and a server error usually pass;
 * an answer such as 404 will not change. A timeout already took long, so it gets one more try.
 */
export function shouldRetryRead(failures: number, error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return failures < TIMEOUT_RETRIES;
  const status = error.response?.status;
  return (status === undefined || status >= 500) && failures < QUERY_RETRIES;
}

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: CATALOG_STALE_TIME_MS,
        retry: shouldRetryRead,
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
