'use client';

import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ExploreBrand } from '../types';

/** A brand on Explore: its logo or name and its counts. A brand with no paints yet is dimmed and goes nowhere. */
export function BrandTile({ brand, onIntent }: { brand: ExploreBrand; onIntent?: () => void }) {
  const t = useTranslations('explore');
  const empty = brand.paintCount === 0;
  const content = (
    <Card className={cn('h-full min-h-32 gap-2 px-4 transition-shadow', empty ? 'opacity-50' : 'group-hover/tile:ring-2 group-hover/tile:ring-primary')}>
      {brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- logos come from Blob Storage or a hosted address
        <img src={brand.logoUrl} alt={brand.name} className="max-h-10 max-w-full self-start object-contain" />
      ) : (
        <span className="line-clamp-2 break-words font-heading text-lg font-semibold">{brand.name}</span>
      )}
      <span className="text-muted-foreground">{t('paintCount', { count: brand.paintCount })}</span>
      <span className="text-muted-foreground">{t('categoryCount', { count: brand.categoryCount })}</span>
    </Card>
  );

  if (empty) return <div aria-disabled="true" className="h-full">{content}</div>;
  return (
    <Link
      href={ROUTES.exploreBrand(brand.slug)}
      className="group/tile block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      onMouseEnter={onIntent}
      onFocus={onIntent}
    >
      {content}
    </Link>
  );
}
