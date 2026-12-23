import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';
import { PAGE_SIZE } from '../constants';
import { type PaintFilters, sanitizeFilters, toApiParams } from '../lib/paintFilters';
import type { PaintRowData } from '../types';

export type CollectionKind = 'favorites' | 'existences';

/** A row of Favorites or Existences, in the shape the shared paint row needs. `quantity` and `isLow` only for Existences. */
export type CollectionRow = PaintRowData & { isFavorite: boolean; inExistences: boolean; quantity?: number; isLow?: boolean };
export type CollectionPage = { items: CollectionRow[]; total: number };

const PATHS: Record<CollectionKind, string> = { favorites: '/users/me/favorite-paints', existences: '/users/me/inventory' };
/** The query key's first part, so a toggle can refresh the right lists (usePaintToggles). */
export const COLLECTION_KEYS: Record<CollectionKind, string> = { favorites: 'favorites', existences: 'inventory' };

/** GET /users/me/favorite-paints or /users/me/inventory with Explore's filters, 20 at a time. */
export function usePaintCollection(kind: CollectionKind, filters: PaintFilters, enabled = true) {
  const effective = sanitizeFilters(filters, { signedIn: true, collection: kind });
  return useInfiniteQuery({
    queryKey: [COLLECTION_KEYS[kind], effective] as const,
    queryFn: async ({ pageParam, signal }): Promise<CollectionPage> => {
      const params = toApiParams(effective, pageParam);
      if (kind === 'favorites') {
        const { data } = await apiClient.get<Schemas['PaginatedPaints']>(PATHS.favorites, { params, signal });
        return { total: data.total, items: data.items.map((paint) => ({ ...paint, isFavorite: true, inExistences: paint.inExistences ?? false })) };
      }
      const { data } = await apiClient.get<Schemas['PaginatedInventory']>(PATHS.existences, { params, signal });
      return {
        total: data.total,
        items: data.items.map(({ paintId, ...item }) => ({ ...item, id: paintId, inExistences: true })),
      };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.length * PAGE_SIZE;
      return loaded < lastPage.total ? loaded : undefined;
    },
    placeholderData: keepPreviousData,
    enabled,
  });
}
