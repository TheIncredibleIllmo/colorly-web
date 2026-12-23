import { useMutation } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';

export type PotsOwned = Schemas['PotsOwnedDto'];

/** POST /users/me/inventory/{paintId}/adjust?delta=: adds or removes pots in one call (used by rapid scan and Undo). */
export function useAdjustInventory() {
  return useMutation({
    mutationFn: async ({ paintId, delta }: { paintId: number; delta: number }) =>
      (await apiClient.post<PotsOwned>(`/users/me/inventory/${paintId}/adjust`, null, { params: { delta } })).data,
  });
}
