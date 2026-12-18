'use client';

import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { saveLocale } from '@/features/account/api/useAccount';

/** EN | ES. Keeps the page and its filters; next-intl remembers the choice in the NEXT_LOCALE cookie. */
export function LocaleSwitcher() {
  const t = useTranslations('nav');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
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
        if (signedIn) void saveLocale(next); // remembered for the next device
        const query = searchParams.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { locale: next });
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
