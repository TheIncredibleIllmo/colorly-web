'use client';

import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { mediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';
import { brandInitials } from '../lib/display';
import type { ExploreBrand } from '../types';

/**
 * A brand tile on Explore: a full-width logo box (or a muted initials box of the same size when the brand has no logo),
 * with the brand name and a single muted line of counts underneath. A brand with no paints yet is dimmed and goes nowhere.
 */
export function BrandTile({ brand, onIntent }: { brand: ExploreBrand; onIntent?: () => void }) {
  const t = useTranslations('explore');
  const empty = brand.paintCount === 0;
  const content = (
    <Card className={cn('h-full gap-0 py-0 transition-shadow', empty ? 'opacity-50' : 'group-hover/tile:ring-2 group-hover/tile:ring-primary')}>
      {brand.logoUrl ? (
        // The logo sits on white across the top of the tile: most logos are made for a white page and vanish on a dark card.
        // Stored logos are at most 512 px, so the inner max-w-64 keeps them at most 256 CSS px wide on wide screens.
        <span className="flex h-28 w-full items-center justify-center border-b bg-white p-3" data-testid="brand-logo">
          <span className="flex h-full w-full max-w-64 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- logos come from Blob Storage or a hosted address */}
            <img src={mediaUrl(brand.logoUrl)} alt="" className="max-h-full max-w-full object-contain" />
          </span>
        </span>
      ) : (
        <span
          className="flex h-28 w-full items-center justify-center border-b bg-muted p-3 font-heading text-2xl font-semibold tracking-wide text-muted-foreground"
          aria-hidden="true"
          data-testid="brand-initials"
        >
          {brandInitials(brand.name)}
        </span>
      )}
      <div className="flex flex-1 flex-col gap-1 p-3">
        {/* The name is always shown: the logo is a picture, and some say nothing. */}
        <span className="line-clamp-2 min-w-0 break-words font-heading text-base font-semibold leading-snug">{brand.name}</span>
        <span className="text-xs text-muted-foreground">
          <span>{t('paintCount', { count: brand.paintCount })}</span>
          {' · '}
          <span>{t('categoryCount', { count: brand.categoryCount })}</span>
        </span>
      </div>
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
