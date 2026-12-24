import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import type { PaintFilters } from '../lib/paintFilters';
import { COLLECTION_KEYS } from './usePaintCollection';

type Flags = { isFavorite?: boolean; inExistences?: boolean };
/** Any of the paint lists: Explore's, Favorites' or Existences'. Every row has its paint's `id`. */
type ListData = InfiniteData<{ items: { id: number }[] }>;

/** The query keys of every list that can show a paint's heart and box. */
const LIST_KEYS = [['paints', 'list'], [COLLECTION_KEYS.favorites], [COLLECTION_KEYS.existences]] as const;

/**
 * The heart and the box on a paint row. Both flip at once and flip back with an error toast when the API says no
 * (docs/mvp-mockup-spec.md, screen 1). The flag is patched in place in every cached list, Explore, Favorites and
 * Existences alike, so the same paint never shows two different states; once the call settles Favorites, Existences
 * and any Explore list filtered by ownership or favorites are refetched so membership stays accurate.
 */
export function usePaintToggles() {
  const queryClient = useQueryClient();
  const t = useTranslations('paints');

  const patchLists = (paintId: number, flags: Flags) => {
    for (const queryKey of LIST_KEYS)
      queryClient.setQueriesData<ListData>({ queryKey }, (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((item) => (item.id === paintId ? { ...item, ...flags } : item)),
          })),
        });
  };

  const useToggle = (path: string, flag: keyof Flags) =>
    useMutation({
      mutationFn: async ({ paintId, value }: { paintId: number; value: boolean }) => {
        const url = `/users/me/${path}/${paintId}`;
        await (value ? apiClient.put(url) : apiClient.delete(url));
      },
      onMutate: async ({ paintId, value }) => {
        await Promise.all(LIST_KEYS.map((queryKey) => queryClient.cancelQueries({ queryKey })));
        const before = LIST_KEYS.flatMap((queryKey) => queryClient.getQueriesData<ListData>({ queryKey }));
        patchLists(paintId, { [flag]: value });
        return { before };
      },
      onError: (_error, _variables, context) => {
        context?.before.forEach(([key, data]) => queryClient.setQueryData(key, data));
        toast.error(t('toggleError'));
      },
      onSettled: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: [COLLECTION_KEYS.favorites] }),
          queryClient.invalidateQueries({ queryKey: [COLLECTION_KEYS.existences] }),
          queryClient.invalidateQueries({ queryKey: ['paints', 'detail'] }),
          queryClient.invalidateQueries({ queryKey: ['paints', 'harmonies'] }),
          queryClient.invalidateQueries({ queryKey: ['paints', 'mix'] }),
          queryClient.invalidateQueries({ queryKey: ['match', 'color'] }),
          queryClient.invalidateQueries({
            queryKey: ['paints', 'list'],
            predicate: (query) => {
              const filters = query.queryKey[2] as PaintFilters | undefined;
              return flag === 'isFavorite' ? Boolean(filters?.favorite) : filters?.owned !== undefined;
            },
          }),
        ]),
    });

  return { favorite: useToggle('favorite-paints', 'isFavorite'), existence: useToggle('inventory', 'inExistences') };
}
