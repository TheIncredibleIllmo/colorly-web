'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Skeleton } from 'primereact/skeleton';
import { useEffect, useMemo, useState } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { useExploreBrands } from '../api/useExploreBrands';
import { useSearchPaints } from '../api/useSearchPaints';
import { activeFilterCount, MAX_SEARCH_LENGTH, NO_FILTERS, type PaintFilters, parseFilters, toSearchParams } from '../lib/paintFilters';
import { LoadError } from './LoadError';
import { PaintDetailDialog } from './PaintDetailDialog';
import { PaintFilterBar } from './PaintFilterBar';
import { PaintRow } from './PaintRow';

const SEARCH_DELAY_MS = 300;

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
    router.replace(query ? `/explore/paints?${query}` : '/explore/paints', { scroll: false });
  };

  // The search box answers at once; the list follows once typing pauses.
  const [search, setSearch] = useState(filters.q ?? '');
  // When the URL's search changes from elsewhere (Clear all, Back), the box follows it.
  const [urlSearch, setUrlSearch] = useState(filters.q);
  if (filters.q !== urlSearch) {
    setUrlSearch(filters.q);
    if ((search.trim() || undefined) !== filters.q) setSearch(filters.q ?? '');
  }
  useEffect(() => {
    const q = search.trim() || undefined;
    if (q === filters.q) return;
    const timer = setTimeout(() => apply({ ...filters, q }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on typing only
  }, [search]);

  const items = paints.data?.pages.flatMap((page) => page.items) ?? [];
  const total = paints.data?.pages[0]?.total;
  const title = brand ? [brand.name, filters.category].filter(Boolean).join(' · ') : t('allPaints');
  const backHref = brand ? `/explore/${brand.slug}` : '/explore';

  return (
    <section className="flex flex-column gap-3">
      <Link href={backHref} className="no-underline">
        <i className="pi pi-arrow-left mr-1" aria-hidden />
        {title}
      </Link>

      <span className="p-input-icon-left w-full">
        <i className="pi pi-search" />
        <InputText
          className="w-full"
          type="search"
          placeholder={t('search')}
          aria-label={t('search')}
          maxLength={MAX_SEARCH_LENGTH}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </span>

      <PaintFilterBar filters={filters} onChange={apply} showBrand={!brand} />

      <div className="flex align-items-center justify-content-between">
        <span className="text-color-secondary" aria-live="polite">
          {total !== undefined && t('count', { count: total })}
        </span>
        {activeFilterCount(filters) > 0 && (
          <Button
            label={t('clearAll')}
            icon="pi pi-filter-slash"
            text
            size="small"
            onClick={() => apply({ ...NO_FILTERS, brandId: filters.brandId, category: filters.category })}
          />
        )}
      </div>

      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}

      {paints.isPending ? (
        <div className="flex flex-column gap-2">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} height="3.5rem" />)}
        </div>
      ) : items.length === 0 && !paints.isError ? (
        <p className="text-center text-color-secondary">{t('noResults')}</p>
      ) : (
        <ul className="list-none m-0 p-0" style={{ opacity: paints.isPlaceholderData ? 0.6 : 1 }}>
          {items.map((paint) => <PaintRow key={paint.id} paint={paint} onOpen={setOpenPaintId} />)}
        </ul>
      )}

      {paints.hasNextPage && (
        <Button
          className="align-self-center"
          label={t('loadMore')}
          outlined
          loading={paints.isFetchingNextPage}
          onClick={() => paints.fetchNextPage()}
        />
      )}

      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} />
    </section>
  );
}
