'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ListFilterIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { filterByTypo } from '@/lib/fuzzy';
import { exploreBrandOptions } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { BRAND_GRID_SKELETON_TILES } from '../constants';
import { BrandTile } from './BrandTile';
import { LoadError } from './LoadError';
import { SearchField } from './SearchField';

/** Explore level 1: a search over the brands, a way into every paint, then a tile per brand. */
export function BrandsView() {
  const t = useTranslations('explore');
  const queryClient = useQueryClient();
  const brands = useExploreBrands();
  const [search, setSearch] = useState('');
  const shown = brands.data && filterByTypo(brands.data, search, (brand) => brand.name); // typos allowed: "Mnument" finds Monument

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold">{t('title')}</h1>
      <Link href={ROUTES.explorePaints} className="inline-flex items-center gap-2 self-start rounded-lg border px-3 py-2 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50" data-testid="browse-all-paints">
        <ListFilterIcon className="size-4" aria-hidden />
        {t('browseAll')}
      </Link>

      <SearchField type="search" placeholder={t('searchBrands')} maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} />

      {brands.isError && <LoadError onRetry={() => brands.refetch()} />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {brands.isPending
          ? Array.from({ length: BRAND_GRID_SKELETON_TILES }, (_, index) => <Skeleton key={index} className="h-32 rounded-xl" />)
          : shown?.map((brand) => (
              // The next level is fetched as soon as the visitor points at a tile.
              <BrandTile key={brand.id} brand={brand} onIntent={() => queryClient.prefetchQuery(exploreBrandOptions(brand.id))} />
            ))}
      </div>
      {shown?.length === 0 && <p className="text-sm text-muted-foreground" data-testid="no-brands">{t('noBrands')}</p>}
    </section>
  );
}
