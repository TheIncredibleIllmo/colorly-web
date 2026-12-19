'use client';

import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { usePathname } from '@/i18n/navigation';
import { localizedHref } from '@/i18n/localizedHref';
import { routing, type Locale } from '@/i18n/routing';
import { saveLocale } from '@/features/account/api/useAccount';
import { LOCALE_SAVE_WAIT_MS } from '@/features/account/constants';

/** EN | ES. Keeps the page and its filters; next-intl remembers the choice in the NEXT_LOCALE cookie. Opens the page with a full load. */
export function LocaleSwitcher() {
  const t = useTranslations('nav');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const signedIn = useSession().status === 'authenticated';

  return (
    <ToggleGroup
      aria-label={t('language')}
      variant="outline"
      size="sm"
      spacing={0}
      value={[locale]}
      onValueChange={(value) => {
        const next = value[0] as Locale | undefined;
        if (!next || next === locale) return; // pressing the current language keeps it
        const href = localizedHref(pathname, searchParams.toString(), next);
        // Remembered for the next device. A page load cancels a request still in flight, so it waits for the save (not for long).
        const saved = signedIn ? Promise.race([saveLocale(next), new Promise((resolve) => setTimeout(resolve, LOCALE_SAVE_WAIT_MS))]) : Promise.resolve();
        void saved.then(() => window.location.replace(href)); // a page load, see localizedHref
      }}
    >
      {routing.locales.map((value) => (
        <ToggleGroupItem key={value} value={value}>
          {value.toUpperCase()}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
