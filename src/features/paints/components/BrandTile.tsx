'use client';

import { useTranslations } from 'next-intl';
import { Card } from 'primereact/card';
import { Link } from '@/i18n/navigation';
import type { ExploreBrand } from '../types';

/** A brand on Explore: its logo or name and its counts. A brand with no paints yet is dimmed and goes nowhere. */
export function BrandTile({ brand, onIntent }: { brand: ExploreBrand; onIntent?: () => void }) {
  const t = useTranslations('explore');
  const content = (
    <Card className={brand.paintCount === 0 ? 'tile tile-dimmed' : 'tile'}>
      <div className="flex flex-column gap-2 align-items-start" style={{ minHeight: '5rem' }}>
        {brand.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- logos come from Blob Storage or a hosted address
          <img src={brand.logoUrl} alt={brand.name} style={{ maxHeight: '2.5rem', maxWidth: '100%' }} />
        ) : (
          <span className="text-xl font-semibold">{brand.name}</span>
        )}
        <span className="text-color-secondary text-sm">{t('paintCount', { count: brand.paintCount })}</span>
        <span className="text-color-secondary text-sm">{t('categoryCount', { count: brand.categoryCount })}</span>
      </div>
    </Card>
  );

  if (brand.paintCount === 0) return <div aria-disabled="true">{content}</div>;
  return (
    <Link href={`/explore/${brand.slug}`} className="tile" onMouseEnter={onIntent} onFocus={onIntent}>
      {content}
    </Link>
  );
}
