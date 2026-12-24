import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { AppHeader } from '@/components/app-header';
import { BottomNav } from '@/components/bottom-nav';
import { Providers } from '@/components/providers';
import { PwaSplash, pwaSplashBootScript } from '@/components/pwa-splash';
import { themeBootScript } from '@/components/theme';
import { THEME_COLORS } from '@/config/constants';
import { routing } from '@/i18n/routing';
import { SPLASH_SCREENS } from '@/config/splash';
import '../globals.css';

export const viewport: Viewport = {
  // The light theme's background. The theme boot script and the theme toggle change it for the dark one.
  themeColor: THEME_COLORS.light,
  // Lets iOS Safari and the standalone PWA populate env(safe-area-inset-*) so the bottom tab bar and header clear system chrome.
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://dev.colorly.dev'),
  title: 'Colorly',
  description: 'Find, match and mix miniature paints across brands.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/icons/apple-touch-icon-180.png', sizes: '180x180', type: 'image/png' }],
    other: [{ rel: 'mask-icon', url: '/icons/safari-pinned-tab.svg', color: '#0A0A0A' }],
  },
  // Next renders `capable` below as the newer `mobile-web-app-capable` only, and iOS shows a launch screen
  // (apple-touch-startup-image) only when the Apple-prefixed tag is there.
  other: { 'apple-mobile-web-app-capable': 'yes' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Colorly',
    startupImage: SPLASH_SCREENS.map(({ url, media }) => ({ url, media })),
  },
  openGraph: {
    title: 'Colorly',
    description: 'Find, match and mix miniature paints across brands.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Colorly' }],
  },
  // iOS Safari turns digit runs (a code like 70.951, "728 paints") into phone links before React hydrates, which is a hydration mismatch.
  formatDetection: { telephone: false, email: false, address: false },
};

// Geist, self-hosted by next/font (no request to Google from the browser). See docs/ui-styling-strategy.md.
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
        <script dangerouslySetInnerHTML={{ __html: pwaSplashBootScript }} />
      </head>
      <body>
        <PwaSplash />
        <NextIntlClientProvider>
          <Providers>
            {/* The bars read the URL, so they stream in after the static page shell. */}
            <Suspense>
              <AppHeader />
            </Suspense>
            <main className="mx-auto w-full max-w-5xl p-4 pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+1.5rem)] md:pb-4">{children}</main>
            <Suspense>
              <BottomNav />
            </Suspense>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
