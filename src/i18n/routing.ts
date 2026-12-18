import { defineRouting } from 'next-intl/routing';

// URL-prefixed locales: /en/... and /es/... See docs/frontend/i18n/localization-strategy.md.
export const routing = defineRouting({
  locales: ['en', 'es'],
  defaultLocale: 'en',
});

export type Locale = (typeof routing.locales)[number];
