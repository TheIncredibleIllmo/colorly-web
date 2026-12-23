import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { OfflineView } from '@/features/offline/components/OfflineView';

export const metadata: Metadata = { robots: { index: false } };

// The one page the service worker keeps (public/sw.js), shown when there is no connection. See docs/mobile-pwa-strategy.md.
export default async function OfflinePage({ params }: PageProps<'/[locale]/offline'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OfflineView />;
}
