import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';
import { MATCH_COLOR_QUERY_KEY } from './useMatchColor';

export type ColorMatches = Schemas['ColorMatchesDto'];

/** The most colors one call takes (the API refuses more). */
export const MATCH_COLORS_MAX = 12;

/**
 * POST /paints/match-colors: the closest paints to each color of a palette, in the order sent. The last answer stays on
 * screen while the next one loads. Debounce the colors before passing them: a dragged marker changes them on every frame.
 */
export function useMatchColors(colors: readonly string[], { ownedOnly = false, take = 3 }: { ownedOnly?: boolean; take?: number } = {}) {
  return useQuery({
    // Under the same root as one color's matches, so a favorite or Existences toggle refreshes the marks here too.
    queryKey: [...MATCH_COLOR_QUERY_KEY, 'palette', { colors, ownedOnly, take }],
    queryFn: async ({ signal }) =>
      (await apiClient.post<ColorMatches[]>('/paints/match-colors', { colors, ownedOnly, take }, { signal })).data,
    enabled: colors.length > 0,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
}
