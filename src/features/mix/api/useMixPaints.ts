import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import { apiClient, type Schemas } from '@/lib/api-client';
import { MIN_MIX_PAINTS, MIX_DEBOUNCE_MS, MIX_QUERY_KEY } from '../constants';

export type MixPart = Schemas['MixPartInput'];
export type MixResult = Schemas['MixResultDto'];

function serializeParts(paints: readonly MixPart[]): string {
  return paints.map((paint) => `${paint.paintId}:${paint.parts}`).join(',');
}

function parseParts(serialized: string): MixPart[] {
  if (!serialized) return [];
  return serialized.split(',').map((entry) => {
    const [paintId, parts] = entry.split(':');
    return { paintId: Number(paintId), parts: Number(parts) };
  });
}

/**
 * POST /paints/mix: computes the estimated color and closest catalog paints for 2 to 6 paints.
 * Debounced so tapping the parts stepper does not flood the API, and keeps the last result visible while updating.
 */
export function useMixPaints(paints: readonly MixPart[]) {
  const serialized = serializeParts(paints);
  const debouncedSerialized = useDebouncedValue(serialized, MIX_DEBOUNCE_MS);
  const debouncedPaints = useMemo(() => parseParts(debouncedSerialized), [debouncedSerialized]);
  const enabled = paints.length >= MIN_MIX_PAINTS && debouncedPaints.length >= MIN_MIX_PAINTS;

  return useQuery({
    queryKey: [...MIX_QUERY_KEY, debouncedPaints],
    queryFn: async ({ signal }) =>
      (await apiClient.post<MixResult>('/paints/mix', { paints: debouncedPaints }, { signal })).data,
    enabled,
    placeholderData: keepPreviousData,
  });
}
