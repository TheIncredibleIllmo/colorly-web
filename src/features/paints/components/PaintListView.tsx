'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ArrowLeftIcon, FunnelXIcon, LoaderCircleIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { Link, useRouter } from '@/i18n/navigation';
import { useExploreBrands } from '../api/useExploreBrands';
import { useSearchPaints } from '../api/useSearchPaints';
import { MAX_SEARCH_LENGTH, PAINT_LIST_SKELETON_ROWS, SEARCH_DELAY_MS } from '../constants';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { activeFilterCount, NO_FILTERS, type PaintFilters, parseFilters, toSearchParams } from '../lib/paintFilters';
import { LoadError } from './LoadError';
import { marksOf, PaintDetailDialog } from './PaintDetailDialog';
import { PaintFilterBar } from './PaintFilterBar';
import { PaintRow } from './PaintRow';
import { PaintToggles } from './PaintToggles';
import { SearchField } from './SearchField';

/** Explore level 3: the filtered paint list. The filters are the page's query string, so Back and shared links work. */
export function PaintListView() {
  const t = useTranslations('paints');
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const brands = useExploreBrands();
  const brand = brands.data?.find((item) => item.id === filters.brandId);
  const paints = useSearchPaints(filters);
  const [openPaintId, setOpenPaintId] = useState<number>();

  const apply = (next: PaintFilters) => {
    const query = toSearchParams(next).toString();
    router.replace(query ? `${ROUTES.explorePaints}?${query}` : ROUTES.explorePaints, { scroll: false });
  };

  // The search box answers at once; the list follows once typing pauses.
  const [search, setSearch] = useState(filters.q ?? '');
  // When the URL's search changes from elsewhere (Clear all, Back), the box follows it.
  const [urlSearch, setUrlSearch] = useState(filters.q);
  if (filters.q !== urlSearch) {
    setUrlSearch(filters.q);
    if ((search.trim() || undefined) !== filters.q) setSearch(filters.q ?? '');
  }
  const typed = useDebouncedValue(search.trim() || undefined, SEARCH_DELAY_MS);
  useEffect(() => {
    if (typed !== filters.q) apply({ ...filters, q: typed });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the typing pauses, not when the URL changes
  }, [typed]);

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

      <SearchField
        type="search"
        placeholder={t('search')}
        maxLength={MAX_SEARCH_LENGTH}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <PaintFilterBar filters={filters} onChange={apply} showBrand={!brand} />

      <div className="flex min-h-8 items-center justify-between">
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {total !== undefined && t('count', { count: total })}
        </span>
        {activeFilterCount(filters) > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => apply({ ...NO_FILTERS, brandId: filters.brandId, category: filters.category })}
          >
            <FunnelXIcon data-icon="inline-start" />
            {t('clearAll')}
          </Button>
        )}
      </div>

      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}

      {paints.isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: PAINT_LIST_SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-14" />)}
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

      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} marks={marksOf(items.find((paint) => paint.id === openPaintId))} />
    </section>
  );
}
