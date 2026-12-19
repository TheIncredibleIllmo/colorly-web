import { useMutation } from '@tanstack/react-query';
import { apiClient, type Schemas } from '@/lib/api-client';
import { shrinkPhoto } from '../lib/shrinkPhoto';

/**
 * POST /paints/identify: one photo of the pot's label; the API reads the text and returns the paints that code could be.
 * The photo is made small first (the API takes at most 1 MB and a phone photo is several).
 */
export function useIdentifyPaint() {
  return useMutation({
    mutationFn: async (image: File) => {
      const form = new FormData();
      form.append('image', await shrinkPhoto(image));
      return (await apiClient.post<Schemas['PaintIdentifyResponse']>('/paints/identify', form)).data;
    },
  });
}
