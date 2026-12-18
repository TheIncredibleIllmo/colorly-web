import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import type { PaintListPage } from '../types';

type Flags = { isFavorite?: boolean; inExistences?: boolean };
type ListData = InfiniteData<PaintListPage>;

/**
 * The heart and the box on a paint row. Both flip at once and flip back with an error toast when the API says no
 * (docs/mvp-mockup-spec.md, screen 1). The cached Explore pages are patched in place; Favorites and Existences lists
 * are refetched once the call settles, so they never show a paint the user just removed.
 */
export function usePaintToggles() {
  const queryClient = useQueryClient();
  const t = useTranslations('paints');

  const patchLists = (paintId: number, flags: Flags) =>
    queryClient.setQueriesData<ListData>({ queryKey: ['paints', 'list'] }, (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.map((item) => (item.id === paintId ? { ...item, ...flags } : item)),
        })),
      });

  const useToggle = (path: string, flag: keyof Flags, refresh: string) =>
    useMutation({
      mutationFn: async ({ paintId, value }: { paintId: number; value: boolean }) => {
        const url = `/users/me/${path}/${paintId}`;
        await (value ? apiClient.put(url) : apiClient.delete(url));
      },
      onMutate: async ({ paintId, value }) => {
        await queryClient.cancelQueries({ queryKey: ['paints', 'list'] });
        const before = queryClient.getQueriesData<ListData>({ queryKey: ['paints', 'list'] });
        patchLists(paintId, { [flag]: value });
        return { before };
      },
      onError: (_error, _variables, context) => {
        context?.before.forEach(([key, data]) => queryClient.setQueryData(key, data));
        toast.error(t('toggleError'));
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: [refresh] }),
    });

  return { favorite: useToggle('favorite-paints', 'isFavorite', 'favorites'), existence: useToggle('inventory', 'inExistences', 'inventory') };
}
