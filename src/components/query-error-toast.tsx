'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { toast } from 'sonner';

/** One toast id for every failed read, so a screen that loads several things shows one red toast, not one each. */
export const READ_ERROR_TOAST_ID = 'read-error';

/**
 * A read from the API that failed (a timeout included) shows a red toast, in addition to the error the screen shows where the
 * data should be. Mutations already toast their own failures.
 */
export function QueryErrorToast() {
  const t = useTranslations('common');
  const queryClient = useQueryClient();

  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type === 'updated' && event.action.type === 'error') toast.error(t('loadError'), { id: READ_ERROR_TOAST_ID });
      }),
    [queryClient, t],
  );

  return null;
}
