import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { AppHeader } from '@/components/app-header';
import { Providers } from '@/components/providers';
import { THEME_LINK_ID, themeBootScript, themeHref } from '@/components/theme';
import { routing } from '@/i18n/routing';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Colorly',
  description: 'Find, match and mix miniature paints across brands.',
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale}>
      <head>
        <link id={THEME_LINK_ID} rel="stylesheet" href={themeHref('light')} suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <Providers>
            <AppHeader />
            <main className="app-main p-3">{children}</main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
