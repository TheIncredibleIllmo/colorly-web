import { useMutation, useQuery } from '@tanstack/react-query';
import { QUIET_READ } from '@/components/query-error-toast';
import { apiClient, type Schemas } from '@/lib/api-client';

/** POST /users/me/avatar: the API resizes it and answers with the new addresses. */
export function useUploadAvatar() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await apiClient.post<Schemas['AvatarUrlsDto']>('/users/me/avatar', form)).data;
    },
  });
}

/** DELETE /users/me: erases the account and everything in it. Cannot be undone. */
export function useDeleteAccount() {
  return useMutation({ mutationFn: async () => { await apiClient.delete('/users/me'); } });
}

/** GET /users/me: the username, the saved language and the photo addresses. Every page asks for it, so it fails in silence. */
export function useMe({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: ['me'] as const,
    meta: QUIET_READ,
    queryFn: async ({ signal }) => (await apiClient.get<Schemas['MeDto']>('/users/me', { signal })).data,
  });
}

/** PATCH /users/me/locale: remembers the language. A failure is not worth interrupting anyone for. */
export async function saveLocale(locale: string): Promise<void> {
  try {
    await apiClient.patch('/users/me/locale', { locale });
  } catch {
    // The URL already switched the language; the saved preference will catch up the next time.
  }
}
