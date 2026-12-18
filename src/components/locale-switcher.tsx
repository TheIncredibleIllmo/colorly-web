'use client';

import { useLocale, useTranslations } from 'next-intl';
import { SelectButton } from 'primereact/selectbutton';
import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';

/** EN | ES. Keeps the page and its filters; next-intl remembers the choice in the NEXT_LOCALE cookie. */
export function LocaleSwitcher() {
  const t = useTranslations('nav');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  return (
    <SelectButton
      aria-label={t('language')}
      value={locale}
      unselectable={false}
      options={routing.locales.map((value) => ({ label: value.toUpperCase(), value }))}
      onChange={(event) => {
        const query = searchParams.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { locale: event.value as Locale });
      }}
      pt={{ button: { className: 'py-1 px-2 text-sm' } }}
    />
  );
}
