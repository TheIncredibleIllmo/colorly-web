'use client';

import { CloudOffIcon } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import { Link } from '@/i18n/navigation';
import { type OfflineLists, readOfflineLists } from '../lib/offlineLists';

const LISTS = ['shoppingList', 'existences', 'favorites'] as const;

// Read once per visit: nothing changes these lists while the person is offline.
let cached: { lists: OfflineLists | null } | undefined;
const subscribe = () => () => {
  cached = undefined;
};
const read = () => (cached ??= { lists: readOfflineLists() }).lists;
const onServer = () => undefined;

/** What a phone without a connection shows: the lists saved on it (OfflineSync), to read only. */
export function OfflineView() {
  const t = useTranslations('offline');
  const locale = useLocale();
  const format = useFormatter();
  const lists = useSyncExternalStore(subscribe, read, onServer);

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4" data-testid="offline-view">
      <div className="flex flex-col items-center gap-2 text-center">
        <CloudOffIcon className="size-8 text-muted-foreground" aria-hidden />
        <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">
          {lists ? t('savedAt', { date: format.dateTime(lists.savedAt, { dateStyle: 'medium', timeStyle: 'short' }) }) : lists === null ? t('nothing') : ' '}
        </p>
        <Button variant="outline" size="lg" nativeButton={false} render={<Link href={ROUTES.explore} />}>
          {t('tryAgain')}
        </Button>
      </div>

      {lists &&
        LISTS.map((key, index) => (
          <details key={key} open={index === 0} className="rounded-lg border" data-testid={`offline-${key}`}>
            <summary className="cursor-pointer p-3 font-medium">{t(`lists.${key}`, { count: lists[key].length })}</summary>
            <ul className="divide-y border-t">
              {lists[key].map((paint) => (
                <li key={paint.id} className="flex items-center gap-3 p-3">
                  <Swatch hex={paint.hexCode} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{paintName(paint, locale)}</span>
                    <span className="block truncate text-sm text-muted-foreground">{paintSubtitle(paint)}</span>
                  </span>
                  {paint.quantity !== undefined && <span className="text-sm text-muted-foreground tabular-nums">× {paint.quantity}</span>}
                </li>
              ))}
            </ul>
          </details>
        ))}
    </section>
  );
}
