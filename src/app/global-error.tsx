'use client';

import { useEffect } from 'react';
import { trackException } from '@/lib/telemetry';

/** Root-level fallback when the layout itself fails. Must provide its own html/body without relying on layout providers. */
export default function GlobalError({ error, retry, reset }: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    trackException(error instanceof Error ? error : new Error(String(error)));
  }, [error]);

  const recover = retry ?? reset;

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', colorScheme: 'light dark' }}>
        <main style={{ maxWidth: '28rem', margin: '4rem auto', padding: '1rem', textAlign: 'center' }} role="alert">
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>Something went wrong</h1>
          <p style={{ fontSize: '0.875rem', opacity: 0.75, marginBottom: '1.5rem' }}>
            An unexpected error happened. Try again or go back to Explore.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => recover?.()}
              style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer' }}
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- root layout and intl router are unavailable here */}
            <a
              href="/explore"
              style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem', textDecoration: 'underline' }}
            >
              Go to Explore
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
