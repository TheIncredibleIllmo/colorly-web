'use client';

import { type RefObject, useEffect, useState } from 'react';
import { COVER_PREFETCH_ROOT_MARGIN } from '../constants';

/**
 * Latches true once `ref` is within `COVER_PREFETCH_ROOT_MARGIN` of the viewport so off-screen project cards wait to
 * fetch their cover photo. Returns true immediately when IntersectionObserver is unavailable.
 */
export function useNearViewport(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (near || typeof IntersectionObserver === 'undefined') return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: COVER_PREFETCH_ROOT_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near, ref]);

  return near;
}
