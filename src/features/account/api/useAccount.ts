import { useMutation } from '@tanstack/react-query';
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
