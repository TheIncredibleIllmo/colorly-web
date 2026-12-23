import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';

/** Localized 404 page for unknown or missing routes under `[locale]`. Kept as a Server Component so every route stays light. */
export default function NotFound() {
  const t = useTranslations('errors');

  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center" data-testid="not-found">
      <p className="font-heading text-4xl font-semibold text-muted-foreground">404</p>
      <h1 className="font-heading text-xl font-semibold">{t('notFoundTitle')}</h1>
      <p className="text-sm text-muted-foreground">{t('notFoundDescription')}</p>
      <Link
        href={ROUTES.explore}
        className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        data-testid="not-found-explore"
      >
        {t('goToExplore')}
      </Link>
    </section>
  );
}
