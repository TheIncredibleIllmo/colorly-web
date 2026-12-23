import { useQueries, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { PaintDetail } from '../types';

/** GET /paints/{id}: the detail with its bottles and the closest paints in other brands. Only while a paint is open. */
export function usePaintDetail(paintId: number | undefined) {
  return useQuery({
    queryKey: ['paints', 'detail', paintId] as const,
    queryFn: async ({ signal }) => (await apiClient.get<PaintDetail>(`/paints/${paintId}`, { signal })).data,
    enabled: paintId !== undefined,
  });
}

/** Loads several paint details in parallel (used when `/recipes/new` is opened with a prefilled mix). */
export function usePaintDetails(paintIds: readonly number[]) {
  return useQueries({
    queries: paintIds.map((paintId) => ({
      queryKey: ['paints', 'detail', paintId] as const,
      queryFn: async ({ signal }: { signal: AbortSignal }) => (await apiClient.get<PaintDetail>(`/paints/${paintId}`, { signal })).data,
    })),
  });
}
