'use client';

import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Link } from '@/i18n/navigation';
import { useExploreBrand } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { CategoryTile } from './CategoryTile';
import { LoadError } from './LoadError';

const paintsHref = (brandId: number, category?: string) =>
  `/explore/paints?brandId=${brandId}${category ? `&category=${encodeURIComponent(category)}` : ''}`;

/** Explore level 2: "All {brand} paints", then a tile per category. The URL has the slug; the API wants the id. */
export function BrandCategoriesView() {
  const t = useTranslations('explore');
  const { brandSlug } = useParams<{ brandSlug: string }>();
  const brands = useExploreBrands();
  const brandId = brands.data?.find((brand) => brand.slug === brandSlug)?.id;
  const page = useExploreBrand(brandId);

  const back = (
    <Link href="/explore" className="no-underline">
      <i className="pi pi-arrow-left mr-1" aria-hidden />
      {t('backToExplore')}
    </Link>
  );

  if (brands.isError || page.isError)
    return <section>{back}<LoadError onRetry={() => (brands.isError ? brands.refetch() : page.refetch())} /></section>;
  if (brands.isSuccess && brandId === undefined)
    return <section className="flex flex-column gap-3">{back}<Message severity="warn" text={t('brandNotFound')} /></section>;
  if (!page.data)
    return (
      <section className="flex flex-column gap-3">
        {back}
        <Skeleton width="12rem" height="2rem" />
        <Skeleton height="6rem" />
        <Skeleton height="6rem" />
      </section>
    );

  const { brand, categories } = page.data;
  return (
    <section className="flex flex-column gap-3">
      {back}
      <div>
        <h1 className="m-0 text-2xl">{brand.name}</h1>
        <span className="text-color-secondary">
          {t('paintCount', { count: brand.paintCount })} · {t('categoryCount', { count: brand.categoryCount })}
        </span>
      </div>
      {brand.paintCount === 0 ? (
        <Message severity="info" text={t('nothingYet')} />
      ) : (
        <div className="grid">
          <div className="col-12 md:col-6">
            <CategoryTile
              title={t('allBrandPaints', { brand: brand.name })}
              count={String(brand.paintCount)}
              href={paintsHref(brand.id)}
            />
          </div>
          {categories.map((category) => (
            <div key={category.name} className="col-12 md:col-6">
              <CategoryTile
                title={category.name}
                count={String(category.paintCount)}
                colors={category.sampleHexCodes}
                href={paintsHref(brand.id, category.name)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
