'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { InputText } from 'primereact/inputtext';
import { Skeleton } from 'primereact/skeleton';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { exploreBrandOptions } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { MAX_SEARCH_LENGTH } from '../lib/paintFilters';
import { BrandTile } from './BrandTile';
import { LoadError } from './LoadError';

/** Explore level 1: a search over every paint, then a tile per brand. */
export function BrandsView() {
  const t = useTranslations('explore');
  const router = useRouter();
  const queryClient = useQueryClient();
  const brands = useExploreBrands();
  const [search, setSearch] = useState('');

  return (
    <section className="flex flex-column gap-3">
      <h1 className="m-0 text-2xl">{t('title')}</h1>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const q = search.trim();
          if (q) router.push(`/explore/paints?q=${encodeURIComponent(q)}`);
        }}
      >
        <span className="p-input-icon-left w-full">
          <i className="pi pi-search" />
          <InputText
            id="paint-search"
            className="w-full"
            placeholder={t('searchAll')}
            aria-label={t('searchAll')}
            maxLength={MAX_SEARCH_LENGTH}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </span>
      </form>

      {brands.isError && <LoadError onRetry={() => brands.refetch()} />}
      <div className="grid">
        {brands.isPending
          ? Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="col-6 md:col-4 lg:col-3">
                <Skeleton height="8rem" />
              </div>
            ))
          : brands.data?.map((brand) => (
              <div key={brand.id} className="col-6 md:col-4 lg:col-3">
                {/* The next level is fetched as soon as the visitor points at a tile. */}
                <BrandTile brand={brand} onIntent={() => queryClient.prefetchQuery(exploreBrandOptions(brand.id))} />
              </div>
            ))}
      </div>
    </section>
  );
}
