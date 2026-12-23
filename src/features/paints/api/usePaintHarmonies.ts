import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Harmony } from '../types';

/** GET /paints/{id}/harmonies: only runs when opened; never sends owned=true when signed out. */
export function usePaintHarmonies(paintId: number | undefined, { enabled, owned }: { enabled: boolean; owned: boolean }) {
  return useQuery({
    queryKey: ['paints', 'harmonies', paintId, owned] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<Harmony[]>(`/paints/${paintId}/harmonies`, {
        params: owned ? { owned: true } : undefined,
        signal,
      })).data,
    enabled: enabled && paintId !== undefined,
  });
}
