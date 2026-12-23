import { type InfiniteData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { SHOPPING_LIST_EXPORT_PAGE_SIZE, SHOPPING_LIST_PAGE_SIZE, SHOPPING_LIST_QUERY_KEY } from '../constants';
import type { BoughtResult, PaginatedShoppingList, RecipePaintsAdded, ShoppingListItem } from '../types';

type ShoppingListPages = InfiniteData<PaginatedShoppingList>;

/** GET /users/me/shopping-list, paged. */
export function useShoppingList() {
  return useInfiniteQuery({
    queryKey: SHOPPING_LIST_QUERY_KEY,
    queryFn: async ({ pageParam, signal }) =>
      (await apiClient.get<PaginatedShoppingList>('/users/me/shopping-list', {
        params: { skip: pageParam, take: SHOPPING_LIST_PAGE_SIZE },
        signal,
      })).data,
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
      return loaded < lastPage.total ? loaded : undefined;
    },
  });
}

/** Fetches every page of GET /users/me/shopping-list so Copy/Share never misses unloaded rows. */
export async function fetchAllShoppingListItems(signal?: AbortSignal): Promise<ShoppingListItem[]> {
  const all: ShoppingListItem[] = [];
  let skip = 0;
  while (true) {
    const { data } = await apiClient.get<PaginatedShoppingList>('/users/me/shopping-list', {
      params: { skip, take: SHOPPING_LIST_EXPORT_PAGE_SIZE },
      signal,
    });
    all.push(...data.items);
    if (data.items.length === 0 || all.length >= data.total) break;
    skip += data.items.length;
  }
  return all;
}

/** PUT /users/me/shopping-list/{paintId}: add a paint from its detail dialog. */
export function useAddToShoppingList() {
  const queryClient = useQueryClient();
  const t = useTranslations('shoppingList');
  return useMutation({
    mutationFn: async (paintId: number) => {
      await apiClient.put(`/users/me/shopping-list/${paintId}`);
    },
    onSuccess: () => {
      toast.success(t('addedToList'));
    },
    onError: (error) => {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      toast.error(status === 409 ? t('limitReached') : t('addError'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_QUERY_KEY }),
  });
}

/** PUT /users/me/shopping-list/{paintId}?quantity=N: optimistic pot count change on the list. */
export function useSetShoppingQuantity() {
  const queryClient = useQueryClient();
  const t = useTranslations('shoppingList');
  return useMutation({
    mutationFn: async ({ paintId, quantity }: { paintId: number; quantity: number }) => {
      await apiClient.put(`/users/me/shopping-list/${paintId}`, null, { params: { quantity } });
    },
    onMutate: async ({ paintId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: SHOPPING_LIST_QUERY_KEY });
      const before = queryClient.getQueryData<ShoppingListPages>(SHOPPING_LIST_QUERY_KEY);
      queryClient.setQueryData<ShoppingListPages>(SHOPPING_LIST_QUERY_KEY, (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((item) => (item.paintId === paintId ? { ...item, quantity } : item)),
          })),
        });
      return { before };
    },
    onError: (_error, _variables, context) => {
      if (context?.before) queryClient.setQueryData(SHOPPING_LIST_QUERY_KEY, context.before);
      toast.error(t('quantityError'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_QUERY_KEY }),
  });
}

/** Removes one paint from every cached shopping-list page and lowers the total. */
function removeFromPages(data: ShoppingListPages | undefined, paintId: number): ShoppingListPages | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      total: Math.max(0, page.total - 1),
      items: page.items.filter((item) => item.paintId !== paintId),
    })),
  };
}

/** POST /users/me/shopping-list/{paintId}/bought: removes the row and adds its pots to Existences. */
export function useBuyShoppingItem() {
  const queryClient = useQueryClient();
  const t = useTranslations('shoppingList');
  return useMutation({
    mutationFn: async (paintId: number) =>
      (await apiClient.post<BoughtResult>(`/users/me/shopping-list/${paintId}/bought`)).data,
    onMutate: async (paintId) => {
      await queryClient.cancelQueries({ queryKey: SHOPPING_LIST_QUERY_KEY });
      const before = queryClient.getQueryData<ShoppingListPages>(SHOPPING_LIST_QUERY_KEY);
      queryClient.setQueryData<ShoppingListPages>(SHOPPING_LIST_QUERY_KEY, (data) => removeFromPages(data, paintId));
      return { before };
    },
    onSuccess: (data) => {
      toast.success(t('boughtToast', { count: data.potsOwned }));
    },
    onError: (error, _paintId, context) => {
      if (context?.before) queryClient.setQueryData(SHOPPING_LIST_QUERY_KEY, context.before);
      const status = isAxiosError(error) ? error.response?.status : undefined;
      toast.error(status === 409 ? t('existencesFull') : t('boughtError'));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['inventory'] }),
        queryClient.invalidateQueries({ queryKey: ['paints', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['paints', 'detail'] }),
        queryClient.invalidateQueries({ queryKey: ['recipes', 'detail'] }),
      ]),
  });
}

/** DELETE /users/me/shopping-list/{paintId}: takes a paint off the list. */
export function useRemoveShoppingItem() {
  const queryClient = useQueryClient();
  const t = useTranslations('shoppingList');
  return useMutation({
    mutationFn: async (paintId: number) => {
      await apiClient.delete(`/users/me/shopping-list/${paintId}`);
    },
    onMutate: async (paintId) => {
      await queryClient.cancelQueries({ queryKey: SHOPPING_LIST_QUERY_KEY });
      const before = queryClient.getQueryData<ShoppingListPages>(SHOPPING_LIST_QUERY_KEY);
      queryClient.setQueryData<ShoppingListPages>(SHOPPING_LIST_QUERY_KEY, (data) => removeFromPages(data, paintId));
      return { before };
    },
    onError: (_error, _paintId, context) => {
      if (context?.before) queryClient.setQueryData(SHOPPING_LIST_QUERY_KEY, context.before);
      toast.error(t('removeError'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_QUERY_KEY }),
  });
}

/** POST /users/me/shopping-list/from-recipes: adds unowned paints from one recipe or all recipes. */
export function useAddFromRecipes() {
  const queryClient = useQueryClient();
  const t = useTranslations('shoppingList');
  return useMutation({
    mutationFn: async (recipeId?: number) =>
      (await apiClient.post<RecipePaintsAdded>(
        '/users/me/shopping-list/from-recipes',
        null,
        recipeId !== undefined ? { params: { recipeId } } : undefined,
      )).data,
    onSuccess: (data) => {
      if (data.limitReached) toast.warning(t('fromRecipesLimitReached', { count: data.added }));
      else if (data.added === 0) toast.info(t('fromRecipesNone'));
      else toast.success(t('fromRecipesAdded', { count: data.added }));
    },
    onError: () => {
      toast.error(t('fromRecipesError'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHOPPING_LIST_QUERY_KEY }),
  });
}
