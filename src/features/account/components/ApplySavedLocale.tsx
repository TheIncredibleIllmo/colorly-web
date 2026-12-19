'use client';

import { useSession } from 'next-auth/react';
import { useLocale } from 'next-intl';
import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';
import { localizedHref } from '@/i18n/localizedHref';
import { LOCALE_APPLIED_KEY } from '../constants';
import { useMe } from '../api/useAccount';
import { localeToApply } from '../lib/savedLocale';

/**
 * Opens the app in the language saved on the account: once per browser tab after signing in, so signing in on another
 * device shows the same language. Choosing a language afterwards is respected (the switcher saves it).
 */
export function ApplySavedLocale() {
  const status = useSession().status;
  const signedIn = status === 'authenticated';
  const me = useMe({ enabled: signedIn });
  const locale = useLocale();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'unauthenticated') sessionStorage.removeItem(LOCALE_APPLIED_KEY); // the next sign-in applies its own
  }, [status]);

  useEffect(() => {
    if (!signedIn || !me.data || sessionStorage.getItem(LOCALE_APPLIED_KEY)) return;
    sessionStorage.setItem(LOCALE_APPLIED_KEY, '1');
    const next = localeToApply(me.data.preferredLocale, locale);
    if (next) window.location.replace(localizedHref(pathname, window.location.search, next)); // a page load, see localizedHref
  }, [signedIn, me.data, locale, pathname]);

  return null;
}
