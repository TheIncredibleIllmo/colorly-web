import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ExploreBrand } from '../types';

export const exploreBrandsKey = ['explore', 'brands'] as const;

/** GET /explore/brands: every brand with its paint and category counts (Explore level 1). */
export function useExploreBrands() {
  return useQuery({
    queryKey: exploreBrandsKey,
    queryFn: async ({ signal }) => (await apiClient.get<ExploreBrand[]>('/explore/brands', { signal })).data,
  });
}
