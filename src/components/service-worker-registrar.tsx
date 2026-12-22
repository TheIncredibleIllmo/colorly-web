'use client';

import { useEffect } from 'react';

/** Registers the PWA service worker once the window loads. Safe no-op in browsers or tests without SW support. */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Ignore registration failures in unsupported contexts (e.g. private browsing or local HTTP without localhost).
    });
  }, []);

  return null;
}
