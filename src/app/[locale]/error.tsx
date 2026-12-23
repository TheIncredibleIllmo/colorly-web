'use client';

import { TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { trackException } from '@/lib/telemetry';

/** Segment error boundary for routes under `[locale]`: reports the error and lets the visitor retry or return to Explore. */
export default function LocaleError({ error, retry, reset }: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  const t = useTranslations('errors');

  useEffect(() => {
    trackException(error instanceof Error ? error : new Error(String(error)));
  }, [error]);

  const recover = retry ?? reset;

  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center" role="alert" data-testid="locale-error">
      <TriangleAlertIcon className="size-10 text-destructive" aria-hidden />
      <h1 className="font-heading text-xl font-semibold">{t('title')}</h1>
      <p className="text-sm text-muted-foreground">{t('description')}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" onClick={() => recover?.()} data-testid="error-retry">
          {t('tryAgain')}
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href={ROUTES.explore} />} data-testid="error-explore">
          {t('goToExplore')}
        </Button>
      </div>
    </section>
  );
}
