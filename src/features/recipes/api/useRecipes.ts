import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';
import { RECIPE_PAGE_SIZE } from '../constants';

export type RecipeSummary = Schemas['RecipeSummaryDto'];
export type Recipe = Schemas['RecipeDto'];
export type ConvertedRecipe = Schemas['ConvertedRecipeDto'];
export type RecipeRequest = Schemas['CreateRecipeCommand'];

/** GET /recipes: the caller's own recipes, newest first, 20 at a time. */
export function useRecipes() {
  return useInfiniteQuery({
    queryKey: ['recipes', 'list'] as const,
    queryFn: async ({ pageParam, signal }) =>
      (await apiClient.get<Schemas['PaginatedRecipes']>('/recipes', { params: { skip: pageParam, take: RECIPE_PAGE_SIZE }, signal })).data,
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (pages.length * RECIPE_PAGE_SIZE < last.total ? pages.length * RECIPE_PAGE_SIZE : undefined),
  });
}

/** GET /recipes/{id}. Another user's recipe is a 404, same as one that does not exist. */
export function useRecipe(id: number) {
  return useQuery({
    queryKey: ['recipes', 'detail', id] as const,
    queryFn: async ({ signal }) => (await apiClient.get<Recipe>(`/recipes/${id}`, { signal })).data,
    retry: false,
  });
}

/** POST /recipes, or PUT /recipes/{id} when an id is given. Returns the saved recipe's id. */
export function useSaveRecipe(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: RecipeRequest) => {
      if (id === undefined) return (await apiClient.post<Recipe>('/recipes', request)).data.id;
      await apiClient.put(`/recipes/${id}`, request);
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  });
}

/** DELETE /recipes/{id}. */
export function useDeleteRecipe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => { await apiClient.delete(`/recipes/${id}`); },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  });
}

/** GET /recipes/{id}/convert?targetBrandId=: each ingredient's closest paint in that brand. */
export function useConvertRecipe() {
  return useMutation({
    mutationFn: async ({ id, targetBrandId }: { id: number; targetBrandId: number }) =>
      (await apiClient.get<ConvertedRecipe>(`/recipes/${id}/convert`, { params: { targetBrandId } })).data,
  });
}

/** GET /feature-flags: whether brand conversion is on. */
export function useFeatureFlags() {
  return useQuery({
    queryKey: ['feature-flags'] as const,
    queryFn: async () => (await apiClient.get<Record<string, boolean>>('/feature-flags')).data,
    staleTime: Infinity,
  });
}
