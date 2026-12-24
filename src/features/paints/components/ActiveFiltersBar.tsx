'use client';

import { FunnelXIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import type { PaintFilters } from '../lib/paintFilters';

/**
 * Sticky one-line summary under the header when filters are active, showing the result count, active filter labels
 * and a "Clear filters" button. When no filters are active, only the result count is shown inline.
 */
export function ActiveFiltersBar({ filters, total, brandName, showBrand = false, onClear, countTestId }: {
  filters: PaintFilters;
  total?: number;
  brandName?: string;
  showBrand?: boolean;
  onClear: () => void;
  countTestId?: string;
}) {
  const t = useTranslations('paints');

  const parts: string[] = [];
  if (showBrand && brandName) parts.push(brandName);
  if (showBrand && filters.category) parts.push(filters.category);
  if (filters.q) parts.push(`“${filters.q}”`);
  if (filters.colorFamily) parts.push(t(`colorFamily.${filters.colorFamily}`));
  if (filters.finish) parts.push(t(`finish.${filters.finish}`));
  if (filters.availability !== 'any') parts.push(t(`availability.${filters.availability}`));
  if (filters.owned !== undefined) parts.push(t(filters.owned ? 'mineOwned' : 'mineNotOwned'));
  if (filters.favorite) parts.push(t('favoritesOnly'));

  if (parts.length === 0) {
    return (
      <div className="flex min-h-8 items-center justify-between">
        <span className="text-sm text-muted-foreground" aria-live="polite" data-testid={countTestId}>
          {total !== undefined && t('count', { count: total })}
        </span>
      </div>
    );
  }

  return (
    <div
      className="sticky top-[calc(var(--header-height)+env(safe-area-inset-top))] z-[5] -mx-4 flex min-h-10 items-center justify-between gap-2 border-b bg-background/95 py-1.5 pr-[calc(env(safe-area-inset-right)+1rem)] pl-[calc(env(safe-area-inset-left)+1rem)] backdrop-blur"
      data-testid="active-filters-bar"
    >
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="shrink-0 font-medium tabular-nums" aria-live="polite" data-testid={countTestId}>
          {total !== undefined && t('count', { count: total })}
        </span>
        <span className="min-w-0 truncate text-muted-foreground" aria-label={t('activeFilters')} data-testid="active-filters-summary">
          {parts.join(' · ')}
        </span>
      </div>
      <Button variant="ghost" size="sm" className="shrink-0" onClick={onClear} data-testid="clear-filters">
        <FunnelXIcon data-icon="inline-start" aria-hidden />
        {t('clearFilters')}
      </Button>
    </div>
  );
}
