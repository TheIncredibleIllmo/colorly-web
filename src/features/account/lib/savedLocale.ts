import { routing, type Locale } from '@/i18n/routing';

/** The saved language when it is one the app has and differs from the one showing; otherwise null (nothing to do). */
export function localeToApply(saved: string | undefined, current: string): Locale | null {
  const known = routing.locales.find((locale) => locale === saved);
  return known && known !== current ? known : null;
}
