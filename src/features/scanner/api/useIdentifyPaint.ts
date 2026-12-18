import { useMutation } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';

/** POST /paints/identify: one photo of the pot's label; the API reads the text and returns the paints that code could be. */
export function useIdentifyPaint() {
  return useMutation({
    mutationFn: async (image: File) => {
      const form = new FormData();
      form.append('image', image);
      return (await apiClient.post<Schemas['PaintIdentifyResponse']>('/paints/identify', form)).data;
    },
  });
}
