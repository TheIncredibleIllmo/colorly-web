'use client';

import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { mediaUrl } from '@/lib/media-url';
import type { ExploreBrand } from '../types';

/** A brand on Explore: its name, its logo when it has one, and its counts. A brand with no paints yet is dimmed and goes nowhere. */
export function BrandTile({ brand, onIntent }: { brand: ExploreBrand; onIntent?: () => void }) {
  const t = useTranslations('explore');
  const empty = brand.paintCount === 0;
  const content = (
    <Card className={cn('h-full min-h-32 gap-2 px-4 transition-shadow', empty ? 'opacity-50' : 'group-hover/tile:ring-2 group-hover/tile:ring-primary')}>
      <div className="flex items-center gap-3">
        {brand.logoUrl && (
          // The logo sits on white in a box of its own: most logos are made for a white page and vanish on a dark card.
          <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md bg-white p-1.5" data-testid="brand-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- logos come from Blob Storage or a hosted address */}
            <img src={mediaUrl(brand.logoUrl)} alt="" className="max-h-full max-w-full object-contain" />
          </span>
        )}
        {/* The name is always shown: the logo is a picture, and some say nothing. */}
        <span className="line-clamp-2 min-w-0 break-words font-heading text-lg font-semibold">{brand.name}</span>
      </div>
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
