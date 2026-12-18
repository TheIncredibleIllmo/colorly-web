import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { CollectionPage } from '@/features/paints/api/usePaintCollection';
import { apiClient } from '@/lib/api-client';

/** PUT /users/me/inventory/{paintId}?quantity=N: how many pots of a paint the person owns. The count changes at once. */
export function useSetQuantity() {
  const queryClient = useQueryClient();
  const t = useTranslations('paints');
  return useMutation({
    mutationFn: async ({ paintId, quantity }: { paintId: number; quantity: number }) => {
      await apiClient.put(`/users/me/inventory/${paintId}`, null, { params: { quantity } });
    },
    onMutate: async ({ paintId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: ['inventory'] });
      const before = queryClient.getQueriesData<InfiniteData<CollectionPage>>({ queryKey: ['inventory'] });
      queryClient.setQueriesData<InfiniteData<CollectionPage>>({ queryKey: ['inventory'] }, (data) =>
        data && { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.map((row) => (row.id === paintId ? { ...row, quantity } : row)) })) });
      return { before };
    },
    onError: (_error, _variables, context) => {
      context?.before.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(t('toggleError'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  });
}
