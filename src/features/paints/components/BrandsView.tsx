'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { searchPaintsRoute } from '@/config/routes';
import { useRouter } from '@/i18n/navigation';
import { exploreBrandOptions } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { BRAND_GRID_SKELETON_TILES, MAX_SEARCH_LENGTH } from '../constants';
import { BrandTile } from './BrandTile';
import { LoadError } from './LoadError';
import { SearchField } from './SearchField';

/** Explore level 1: a search over every paint, then a tile per brand. */
export function BrandsView() {
  const t = useTranslations('explore');
  const router = useRouter();
  const queryClient = useQueryClient();
  const brands = useExploreBrands();
  const [search, setSearch] = useState('');

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold">{t('title')}</h1>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const q = search.trim();
          if (q) router.push(searchPaintsRoute(q));
        }}
      >
        <SearchField
          id="paint-search"
          placeholder={t('searchAll')}
          maxLength={MAX_SEARCH_LENGTH}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </form>

      {brands.isError && <LoadError onRetry={() => brands.refetch()} />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {brands.isPending
          ? Array.from({ length: BRAND_GRID_SKELETON_TILES }, (_, index) => <Skeleton key={index} className="h-32 rounded-xl" />)
          : brands.data?.map((brand) => (
              // The next level is fetched as soon as the visitor points at a tile.
              <BrandTile key={brand.id} brand={brand} onIntent={() => queryClient.prefetchQuery(exploreBrandOptions(brand.id))} />
            ))}
      </div>
    </section>
  );
}
