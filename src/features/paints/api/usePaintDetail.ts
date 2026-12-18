import { useQuery } from '@tanstack/react-query';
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
