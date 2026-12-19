import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { PAGE_SIZE } from '../constants';
import { type PaintFilters, toApiParams } from '../lib/paintFilters';
import type { PaintListPage } from '../types';

/**
 * GET /paints, 20 at a time, with "load more". While the filters change the previous rows stay on screen instead of a
 * skeleton (docs/workflows/explore.md, "The app avoids waiting").
 */
export function useSearchPaints(filters: PaintFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['paints', 'list', filters] as const,
    queryFn: async ({ pageParam, signal }) =>
      (await apiClient.get<PaintListPage>('/paints', { params: toApiParams(filters, pageParam), signal })).data,
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.length * PAGE_SIZE;
      return loaded < lastPage.total ? loaded : undefined;
    },
    placeholderData: keepPreviousData,
    enabled,
  });
}
