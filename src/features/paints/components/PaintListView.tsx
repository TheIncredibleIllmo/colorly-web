'use client';

import { ArrowLeftIcon, LoaderCircleIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { BackToTop } from '@/components/back-to-top';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { Link, useRouter } from '@/i18n/navigation';
import { useExploreBrands } from '../api/useExploreBrands';
import { useSearchPaints } from '../api/useSearchPaints';
import { PAINT_LIST_SKELETON_ROWS } from '../constants';
import { useSearchBox } from '../hooks/useSearchBox';
import { NO_FILTERS, type PaintFilters, parseFilters, sanitizeFilters, toSearchParams } from '../lib/paintFilters';
import { ActiveFiltersBar } from './ActiveFiltersBar';
import { LoadError } from './LoadError';
import { marksOf, PaintDetailDialog } from './PaintDetailDialog';
import { PaintFilterBar } from './PaintFilterBar';
import { PaintRow } from './PaintRow';
import { PaintToggles } from './PaintToggles';

/** Explore level 3: the filtered paint list. The filters are the page's query string, so Back and shared links work. */
export function PaintListView() {
  const t = useTranslations('paints');
  const router = useRouter();
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const searchParams = useSearchParams();
  const parsedFilters = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  // Signed-out visitors never send or display personal filters (owned/favorite) from shared links.
  const filters = useMemo(() => sanitizeFilters(parsedFilters, { signedIn }), [parsedFilters, signedIn]);
  // Without a search query, Explore defaults to alphabetical by Name (no "Catalog order").
  const apiFilters = useMemo(
    () => (!filters.q && filters.sort === 'default' ? { ...filters, sort: 'name' as const } : filters),
    [filters],
  );
  const brands = useExploreBrands();
  const brand = brands.data?.find((item) => item.id === filters.brandId);
  const paints = useSearchPaints(apiFilters);
  const [openPaintId, setOpenPaintId] = useState<number>();

  const apply = (next: PaintFilters) => {
    const query = toSearchParams(sanitizeFilters(next, { signedIn })).toString();
    router.replace(query ? `${ROUTES.explorePaints}?${query}` : ROUTES.explorePaints, { scroll: false });
  };

  // The search box answers at once; the list follows once typing pauses, and a late answer never rewrites the text.
  const [search, setSearch] = useSearchBox(filters.q, (q) => apply({ ...filters, q }));

  const items = paints.data?.pages.flatMap((page) => page.items) ?? [];
  const total = paints.data?.pages[0]?.total;
  const title = brand ? [brand.name, filters.category].filter(Boolean).join(' · ') : t('allPaints');
  const backHref = brand ? ROUTES.exploreBrand(brand.slug) : ROUTES.explore;

  return (
    <section className="flex flex-col gap-4">
      <Link href={backHref} className="inline-flex items-center gap-1.5 self-start font-heading text-lg font-semibold">
        <ArrowLeftIcon className="size-4" aria-hidden />
        {title}
      </Link>

      <PaintFilterBar filters={filters} onChange={apply} showBrand={!brand} signedIn={signedIn} search={{ value: search, onChange: setSearch }} />

      <ActiveFiltersBar
        filters={filters}
        total={total}
        onClear={() => apply({ ...NO_FILTERS, brandId: filters.brandId, category: filters.category })}
      />

      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}

      {paints.isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: PAINT_LIST_SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-24 rounded-xl" />)}
        </div>
      ) : items.length === 0 && !paints.isError ? (
        <p className="py-8 text-center text-muted-foreground">{t('noResults')}</p>
      ) : (
        <ul className={paints.isPlaceholderData ? 'opacity-60' : undefined}>
          {items.map((paint) => (
            <PaintRow
              key={paint.id}
              paint={paint}
              onOpen={setOpenPaintId}
              actions={<PaintToggles paintId={paint.id} isFavorite={paint.isFavorite ?? false} inExistences={paint.inExistences ?? false} />}
            />
          ))}
        </ul>
      )}

      {paints.hasNextPage && (
        <Button
          className="self-center"
          variant="outline"
          size="lg"
          disabled={paints.isFetchingNextPage}
          onClick={() => paints.fetchNextPage()}
        >
          {paints.isFetchingNextPage && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {t('loadMore')}
        </Button>
      )}

      <BackToTop />

      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} marks={marksOf(items.find((paint) => paint.id === openPaintId))} />
    </section>
  );
}
