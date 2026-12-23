import { useMutation } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';
import type { Rgb } from '../lib/extractColor';

export type MixSuggestions = Schemas['MixSuggestionsDto'];
export type SuggestedMix = Schemas['SuggestedMixDto'];

/** POST /paints/suggest-mixes: rate-limited, triggered only when the user presses the button. */
export function useSuggestMixes() {
  return useMutation({
    mutationFn: async (color: Rgb) => (await apiClient.post<MixSuggestions>('/paints/suggest-mixes', color)).data,
  });
}
