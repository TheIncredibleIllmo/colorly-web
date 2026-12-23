import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiClient } from '@/lib/api-client';
import type { PaintMatch } from '@/features/paints/types';
import type { Rgb } from '../lib/extractColor';

/** Query key root for camera match results so own/favorite toggles can refresh the active list. */
export const MATCH_COLOR_QUERY_KEY = ['match', 'color'] as const;

/**
 * POST /paints/match-color: the closest paints to a measured color, best first.
 * Stores the latest result in the query cache so toggling favorite/Existences refreshes the marks in place.
 */
export function useMatchColor() {
  const queryClient = useQueryClient();
  const [lastColor, setLastColor] = useState<Rgb>();

  const mutation = useMutation({
    mutationFn: async (color: Rgb) => {
      const data = (await apiClient.post<PaintMatch[]>('/paints/match-color', color)).data;
      queryClient.setQueryData([...MATCH_COLOR_QUERY_KEY, color], data);
      setLastColor(color);
      return data;
    },
  });

  const query = useQuery({
    queryKey: [...MATCH_COLOR_QUERY_KEY, lastColor],
    queryFn: async ({ signal }) => (await apiClient.post<PaintMatch[]>('/paints/match-color', lastColor, { signal })).data,
    enabled: lastColor !== undefined,
    // Only refetches when explicitly invalidated (e.g., after an own or favorite toggle).
    staleTime: Infinity,
  });

  return {
    ...mutation,
    data: query.data ?? mutation.data,
  };
}
