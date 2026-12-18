import { queryOptions, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ExploreBrandPage } from '../types';

export const exploreBrandOptions = (brandId: number) =>
  queryOptions({
    queryKey: ['explore', 'brand', brandId] as const,
    queryFn: async ({ signal }) => (await apiClient.get<ExploreBrandPage>(`/explore/brands/${brandId}`, { signal })).data,
  });

/** GET /explore/brands/{id}: a brand and its categories (Explore level 2). Waits until the id is known. */
export function useExploreBrand(brandId: number | undefined) {
  return useQuery({ ...exploreBrandOptions(brandId ?? 0), enabled: brandId !== undefined });
}
