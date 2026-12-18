import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { PaintMatch } from '@/features/paints/types';
import type { Rgb } from '../lib/extractColor';

/** POST /paints/match-color: the closest paints to a measured color, best first. */
export function useMatchColor() {
  return useMutation({
    mutationFn: async (color: Rgb) => (await apiClient.post<PaintMatch[]>('/paints/match-color', color)).data,
  });
}
