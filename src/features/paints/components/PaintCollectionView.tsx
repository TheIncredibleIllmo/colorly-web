'use client';

import { DropletIcon, LoaderCircleIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { BackToTop } from '@/components/back-to-top';
import { ExistencesSwitch } from '@/components/existences-switch';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Toggle } from '@/components/ui/toggle';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ROUTES } from '@/config/routes';
import { useSetLowStock } from '@/features/inventory/api/useSetLowStock';
import { useRouter } from '@/i18n/navigation';
import { useExploreBrands } from '../api/useExploreBrands';
import { type CollectionKind, usePaintCollection } from '../api/usePaintCollection';
import { MAX_SEARCH_LENGTH, PAINT_LIST_SKELETON_ROWS } from '../constants';
import { useSearchBox } from '../hooks/useSearchBox';
import { paintName } from '../lib/display';
import { activeFilterCount, NO_FILTERS, type PaintFilters, parseFilters, sanitizeFilters, toSearchParams } from '../lib/paintFilters';
import { ActiveFiltersBar } from './ActiveFiltersBar';
import { LoadError } from './LoadError';
import { marksOf, PaintDetailDialog } from './PaintDetailDialog';
import { PaintFilterBar } from './PaintFilterBar';
import { PaintRow } from './PaintRow';
import { PaintToggles } from './PaintToggles';
import { SearchField } from './SearchField';

const ROUTE: Record<CollectionKind, string> = { favorites: ROUTES.favorites, existences: ROUTES.existences };

/**
 * Favorites and Existences: the paints you saved, with Explore's search and filters (kept in the page URL). Existences
 * rows also show how many pots you own and a Running low toggle. See docs/mvp-mockup-spec.md, screens 6 and 11.
 */
export function PaintCollectionView({ kind }: { kind: CollectionKind }) {
  const t = useTranslations(kind);
  const tp = useTranslations('paints');
  const te = useTranslations('existences');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const parsedFilters = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const filters = useMemo(() => sanitizeFilters(parsedFilters, { signedIn: true, collection: kind }), [parsedFilters, kind]);
  const brands = useExploreBrands();
  const brandName = brands.data?.find((item) => item.id === filters.brandId)?.name;
  const paints = usePaintCollection(kind, filters);
  const setLowStock = useSetLowStock();
  const [openPaintId, setOpenPaintId] = useState<number>();

  const apply = (next: PaintFilters) => {
    const query = toSearchParams(sanitizeFilters(next, { signedIn: true, collection: kind })).toString();
    router.replace(query ? `${ROUTE[kind]}?${query}` : ROUTE[kind], { scroll: false });
  };

  // The search box answers at once; the list follows once typing pauses, and a late answer never rewrites the text.
  const [search, setSearch] = useSearchBox(filters.q, (q) => apply({ ...filters, q }));

  const items = paints.data?.pages.flatMap((page) => page.items) ?? [];
  const total = paints.data?.pages[0]?.total;
  const filtered = activeFilterCount(filters) > 0 || filters.brandId !== undefined;

  return (
    <section className="flex flex-col gap-4" data-testid={`${kind}-view`}>
      {kind === 'existences' && <ExistencesSwitch active="existences" />}
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>

      <SearchField type="search" placeholder={tp('search')} maxLength={MAX_SEARCH_LENGTH} value={search} onChange={(event) => setSearch(event.target.value)} />
      <PaintFilterBar filters={filters} onChange={apply} showBrand collection={kind} signedIn />

      <ActiveFiltersBar
        filters={filters}
        total={total}
        brandName={brandName}
        showBrand
        onClear={() => apply(NO_FILTERS)}
        countTestId="collection-count"
      />

      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}

      {paints.isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: PAINT_LIST_SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-24 rounded-xl" />)}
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
              actions={
                <>
                  {kind === 'existences' && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Toggle
                              variant="outline"
                              size="sm"
                              pressed={Boolean(paint.isLow)}
                              onPressedChange={(isLow) => setLowStock.mutate({ paintId: paint.id, isLow })}
                              aria-label={paint.isLow ? te('unmarkRunningLow', { name: paintName(paint, locale) }) : te('markRunningLow', { name: paintName(paint, locale) })}
                              className="aria-pressed:border-warning aria-pressed:bg-warning/10 aria-pressed:text-warning"
                              data-testid="running-low-toggle"
                            />
                          }
                        >
                          <DropletIcon aria-hidden />
                          <span className="hidden sm:inline">{te('runningLow')}</span>
                        </TooltipTrigger>
                        <TooltipContent>{te('runningLow')}</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                  <PaintToggles paintId={paint.id} isFavorite={paint.isFavorite} inExistences={paint.inExistences} />
                </>
              }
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

      <BackToTop />

      <PaintDetailDialog
        paintId={openPaintId}
        onClose={() => setOpenPaintId(undefined)}
        pots={kind === 'existences' ? items.find((paint) => paint.id === openPaintId)?.quantity : undefined}
        marks={marksOf(items.find((paint) => paint.id === openPaintId))}
      />
    </section>
  );
}
