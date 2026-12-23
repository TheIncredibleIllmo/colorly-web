import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { CollectionPage } from '@/features/paints/api/usePaintCollection';
import { SHOPPING_LIST_QUERY_KEY } from '@/features/shopping-list/constants';
import { apiClient } from '@/lib/api-client';

/** PUT /users/me/inventory/{paintId}/low?isLow=: marks an owned paint as running low (which also adds it to the shopping list). */
export function useSetLowStock() {
  const queryClient = useQueryClient();
  const t = useTranslations('existences');
  return useMutation({
    mutationFn: async ({ paintId, isLow }: { paintId: number; isLow: boolean }) => {
      await apiClient.put(`/users/me/inventory/${paintId}/low`, null, { params: { isLow } });
    },
    onMutate: async ({ paintId, isLow }) => {
      await queryClient.cancelQueries({ queryKey: ['inventory'] });
      const before = queryClient.getQueriesData<InfiniteData<CollectionPage>>({ queryKey: ['inventory'] });
      queryClient.setQueriesData<InfiniteData<CollectionPage>>({ queryKey: ['inventory'] }, (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((row) => (row.id === paintId ? { ...row, isLow } : row)),
          })),
        });
      return { before };
    },
    onSuccess: (_data, { isLow }) => {
      if (isLow) toast.success(t('markedLowToast'));
    },
    onError: (_error, _variables, context) => {
      context?.before.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(t('lowError'));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['inventory'] }),
        queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_QUERY_KEY }),
      ]),
  });
}
