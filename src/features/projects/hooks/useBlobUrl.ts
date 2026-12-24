'use client';

import { useEffect, useState } from 'react';

/**
 * Turns a cached Blob into an object URL owned by the calling component, revoking it on unmount or when the blob
 * changes. Keeping URL lifetime per component guarantees two views showing the same cached blob never revoke each other's URL.
 */
export function useBlobUrl(blob: Blob | undefined): string | null {
  const [entry, setEntry] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the object URL is a browser resource tied to this component's lifetime
    setEntry({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  return blob && entry?.blob === blob ? entry.url : null;
}
