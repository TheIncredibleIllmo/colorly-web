import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { AppHeader } from '@/components/app-header';
import { Providers } from '@/components/providers';
import { themeBootScript } from '@/components/theme';
import { routing } from '@/i18n/routing';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Colorly',
  description: 'Find, match and mix miniature paints across brands.',
};

// Geist, self-hosted by next/font (no request to Google from the browser). See docs/frontend/ui-styling-strategy.md.
const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    // The boot script may add the dark class before React hydrates, hence suppressHydrationWarning.
    <html lang={locale} className={geist.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <Providers>
            <AppHeader />
            <main className="mx-auto w-full max-w-5xl p-4">{children}</main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
