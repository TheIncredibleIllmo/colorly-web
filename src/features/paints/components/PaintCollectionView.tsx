'use client';

import { FunnelXIcon, LoaderCircleIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/config/routes';
import { type CollectionKind, usePaintCollection } from '../api/usePaintCollection';
import { MAX_SEARCH_LENGTH, PAINT_LIST_SKELETON_ROWS, SEARCH_DELAY_MS } from '../constants';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { activeFilterCount, NO_FILTERS, type PaintFilters, parseFilters, toSearchParams } from '../lib/paintFilters';
import { LoadError } from './LoadError';
import { marksOf, PaintDetailDialog } from './PaintDetailDialog';
import { PaintFilterBar } from './PaintFilterBar';
import { PaintRow } from './PaintRow';
import { PaintToggles } from './PaintToggles';
import { SearchField } from './SearchField';

const ROUTE: Record<CollectionKind, string> = { favorites: ROUTES.favorites, existences: ROUTES.existences };

/**
 * Favorites and Existences: the paints you saved, with Explore's search and filters (kept in the page URL). Existences
 * rows also show how many pots you own. See docs/mvp-mockup-spec.md, screens 6 and 11.
 */
export function PaintCollectionView({ kind }: { kind: CollectionKind }) {
  const t = useTranslations(kind);
  const tp = useTranslations('paints');
  const te = useTranslations('existences');
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const paints = usePaintCollection(kind, filters);
  const [openPaintId, setOpenPaintId] = useState<number>();

  const apply = (next: PaintFilters) => {
    const query = toSearchParams(next).toString();
    router.replace(query ? `${ROUTE[kind]}?${query}` : ROUTE[kind], { scroll: false });
  };

  const [search, setSearch] = useState(filters.q ?? '');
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
  const filtered = activeFilterCount(filters) > 0 || filters.brandId !== undefined;

  return (
    <section className="flex flex-col gap-4" data-testid={`${kind}-view`}>
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>

      <SearchField type="search" placeholder={tp('search')} maxLength={MAX_SEARCH_LENGTH} value={search} onChange={(event) => setSearch(event.target.value)} />
      <PaintFilterBar filters={filters} onChange={apply} showBrand collection={kind} />

      <div className="flex min-h-8 items-center justify-between">
        <span className="text-sm text-muted-foreground" aria-live="polite" data-testid="collection-count">
          {total !== undefined && tp('count', { count: total })}
        </span>
        {filtered && (
          <Button variant="ghost" size="sm" onClick={() => apply(NO_FILTERS)}>
            <FunnelXIcon data-icon="inline-start" />
            {tp('clearAll')}
          </Button>
        )}
      </div>

      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}

      {paints.isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: PAINT_LIST_SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-14" />)}
        </div>
      ) : items.length === 0 && !paints.isError ? (
        <p className="py-8 text-center text-muted-foreground" data-testid="collection-empty">{filtered ? t('emptyFiltered') : t('empty')}</p>
      ) : (
        <ul className={paints.isPlaceholderData ? 'opacity-60' : undefined}>
          {items.map((paint) => (
            <PaintRow
              key={paint.id}
              paint={paint}
              onOpen={setOpenPaintId}
              meta={
                kind === 'existences' && paint.quantity !== undefined ? (
                  <span className="text-sm text-muted-foreground tabular-nums" data-testid="pot-count">
                    {te('quantity', { count: paint.quantity })}
                  </span>
                ) : undefined
              }
              actions={<PaintToggles paintId={paint.id} isFavorite={paint.isFavorite} inExistences={paint.inExistences} />}
            />
          ))}
        </ul>
      )}

      {paints.hasNextPage && (
        <Button className="self-center" variant="outline" size="lg" disabled={paints.isFetchingNextPage} onClick={() => paints.fetchNextPage()}>
          {paints.isFetchingNextPage && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {tp('loadMore')}
        </Button>
      )}

      <PaintDetailDialog
        paintId={openPaintId}
        onClose={() => setOpenPaintId(undefined)}
        pots={kind === 'existences' ? items.find((paint) => paint.id === openPaintId)?.quantity : undefined}
        marks={marksOf(items.find((paint) => paint.id === openPaintId))}
      />
    </section>
  );
}
