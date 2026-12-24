'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { toast } from 'sonner';

/** One toast id for every failed read, so a screen that loads several things shows one red toast, not one each. */
export const READ_ERROR_TOAST_ID = 'read-error';

/** For a read no screen waits for (the saved language, a badge): it fails in silence. Set it as the query's `meta`. */
export const QUIET_READ = { quiet: true };

/**
 * A read that failed after its retries shows a red toast, in addition to the error the screen shows where the data should be.
 * Only when the person is missing something: not when the screen still shows the data it had, when nothing on screen uses
 * the read, or when the app is in the background. Mutations already toast their own failures.
 */
export function QueryErrorToast() {
  const t = useTranslations('common');
  const queryClient = useQueryClient();

  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return;
        const { query } = event;
        if (query.meta?.quiet || query.state.data !== undefined || query.getObserversCount() === 0) return;
        if (document.visibilityState === 'hidden') return;
        toast.error(t('loadError'), { id: READ_ERROR_TOAST_ID });
      }),
    [queryClient, t],
  );

  return null;
}
