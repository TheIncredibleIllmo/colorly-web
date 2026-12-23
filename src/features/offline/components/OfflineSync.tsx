'use client';

import { isAxiosError } from 'axios';
import { getSession, useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { useMe } from '@/features/account/api/useAccount';
import { apiClient } from '@/lib/api-client';
import { OFFLINE_REFRESH_MS, OFFLINE_SAVE_DELAY_MS, SAVE_OFFLINE_PAGES } from '../constants';
import { clearOfflineLists, fetchOfflineLists, readOfflineLists, saveOfflineLists } from '../lib/offlineLists';

/** The addresses that change one of the saved lists. */
const LISTS = /\/(?:inventory|shopping-list|favorite-paints|favorite)(?:\/|$)/;

/**
 * Keeps a copy of the signed-in person's Existences, shopping list and favorites on this device, to read without a
 * connection (the /offline page). It is saved when the app opens and shortly after each change, and removed when the
 * sign-in ends or another person signs in. See docs/mobile-pwa-strategy.md.
 */
export function OfflineSync() {
  const { data: session, status } = useSession();
  const signedIn = status === 'authenticated' && !session?.error;
  const userId = useMe({ enabled: signedIn }).data?.id;

  // Without a connection the session cannot be read and looks signed out too, so ask again before removing anything.
  useEffect(() => {
    if (status === 'loading' || signedIn) return;
    if (!readOfflineLists()) return;
    if (session?.error) return clearOfflineLists();
    let current = true;
    fetch('/api/auth/session')
      .then(async (response) => {
        const answer = response.ok ? ((await response.json()) as { user?: unknown } | null) : undefined;
        if (current && answer !== undefined && !answer?.user) clearOfflineLists();
      })
      .catch(() => {}); // Offline: this is when the lists are needed.
    return () => {
      current = false;
    };
  }, [status, signedIn, session?.error]);

  useEffect(() => {
    if (!signedIn || !userId) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const save = async () => {
      if (!navigator.onLine) return;
      try {
        const lists = await fetchOfflineLists(userId, abort.signal);
        // Signed out while it was reading, here or in another tab: keep nothing.
        const now = await getSession();
        if (!abort.signal.aborted && now?.user) saveOfflineLists(lists);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) clearOfflineLists();
      }
    };

    const saved = readOfflineLists();
    if (saved && saved.userId !== userId) clearOfflineLists();
    if (!saved || saved.userId !== userId || Date.now() - saved.savedAt > OFFLINE_REFRESH_MS) void save();

    navigator.serviceWorker?.ready.then((registration) => registration.active?.postMessage(SAVE_OFFLINE_PAGES)).catch(() => {});

    const watcher = apiClient.interceptors.response.use((response) => {
      if (response.config.method !== 'get' && LISTS.test(response.config.url ?? '')) {
        clearTimeout(timer);
        timer = setTimeout(save, OFFLINE_SAVE_DELAY_MS);
      }
      return response;
    });
    return () => {
      abort.abort();
      clearTimeout(timer);
      apiClient.interceptors.response.eject(watcher);
    };
  }, [signedIn, userId]);

  return null;
}
