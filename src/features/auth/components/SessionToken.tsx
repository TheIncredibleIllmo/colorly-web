'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { rememberSession } from '@/lib/access-token';

/** Tells the API client who is signed in each time the session changes, a sign-out in another tab included. */
export function SessionToken() {
  const { data, status } = useSession();
  useEffect(() => {
    if (status !== 'loading') rememberSession(data);
  }, [data, status]);
  return null;
}
