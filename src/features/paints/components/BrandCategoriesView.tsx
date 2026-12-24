'use client';

import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeftIcon, InfoIcon, TriangleAlertIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { brandPaintsRoute, ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { mediaUrl } from '@/lib/media-url';
import { useExploreBrand } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { CATEGORY_SEARCH_MIN, CATEGORY_SKELETON_TILES, MAX_SEARCH_LENGTH } from '../constants';
import { filterCategories } from '../lib/categoryFilter';
import { CategoryTile } from './CategoryTile';
import { LoadError } from './LoadError';
import { SearchField } from './SearchField';

/** Explore level 2: "All {brand} paints", then a tile per category. The URL has the slug; the API wants the id. */
export function BrandCategoriesView() {
  const t = useTranslations('explore');
  const { brandSlug } = useParams<{ brandSlug: string }>();
  const brands = useExploreBrands();
  const brandId = brands.data?.find((brand) => brand.slug === brandSlug)?.id;
  const page = useExploreBrand(brandId);
  const [search, setSearch] = useState('');

  const back = (
    <Link href={ROUTES.explore} className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-4" aria-hidden />
      {t('backToExplore')}
    </Link>
  );

  if (brands.isError || page.isError)
    return <section>{back}<LoadError onRetry={() => (brands.isError ? brands.refetch() : page.refetch())} /></section>;
  if (brands.isSuccess && brandId === undefined)
    return (
      <section className="flex flex-col gap-4">
        {back}
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>{t('brandNotFound')}</AlertTitle>
        </Alert>
      </section>
    );
  if (!page.data)
    return (
      <section className="flex flex-col gap-4">
        {back}
        <Skeleton className="h-16 w-64 rounded-xl" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: CATEGORY_SKELETON_TILES }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      </section>
    );

  const { brand, categories } = page.data;
  const shown = filterCategories(categories, search);
  return (
    <section className="flex flex-col gap-4">
      {back}
      <div className="flex items-center gap-3">
        {brand.logoUrl && (
          <span className="flex h-16 max-w-32 shrink-0 items-center justify-center rounded-lg border bg-white p-2" data-testid="brand-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- logos come from Blob Storage or a hosted address */}
            <img src={mediaUrl(brand.logoUrl)} alt="" className="max-h-full max-w-full object-contain" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="break-words font-heading text-2xl font-semibold">{brand.name}</h1>
          <span className="text-sm text-muted-foreground">
            {t('paintCount', { count: brand.paintCount })} · {t('categoryCount', { count: brand.categoryCount })}
          </span>
        </div>
      </div>
      {brand.paintCount === 0 ? (
        <Alert>
          <InfoIcon />
          <AlertTitle>{t('nothingYet')}</AlertTitle>
        </Alert>
      ) : (
        <>
          {categories.length >= CATEGORY_SEARCH_MIN && (
            <SearchField type="search" placeholder={t('searchCategories')} maxLength={MAX_SEARCH_LENGTH} value={search} onChange={(event) => setSearch(event.target.value)} data-testid="category-search" />
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <CategoryTile
              title={t('allBrandPaints', { brand: brand.name })}
              count={String(brand.paintCount)}
              href={brandPaintsRoute(brand.id)}
            />
            {shown.map((category) => (
              <CategoryTile
                key={category.name}
                title={category.name}
                count={String(category.paintCount)}
                colors={category.sampleHexCodes}
                href={brandPaintsRoute(brand.id, category.name)}
              />
            ))}
          </div>
          {shown.length === 0 && <p className="text-center text-sm text-muted-foreground" data-testid="no-categories-match">{t('noCategoryMatches')}</p>}
        </>
      )}
    </section>
  );
}
