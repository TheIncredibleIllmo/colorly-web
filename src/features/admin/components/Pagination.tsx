'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/** How many pages `total` items take at `pageSize` per page (at least 1, so an empty list reads "Page 1 of 1"). */
export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export interface PaginationProps {
  /** Current page number (1-based). */
  page: number;
  /** Total number of pages when the API gives a total; omit to show "Page X" and use `hasNext`. */
  totalPages?: number;
  /** Whether another page follows when `totalPages` is unknown. */
  hasNext?: boolean;
  /** Called with the 1-based page number to open next. */
  onPageChange: (page: number) => void;
}

/** Shared pager for Admin lists: Previous, "Page X of N" (or "Page X" without a total), and Next. */
export function Pagination({ page, totalPages, hasNext = false, onPageChange }: PaginationProps) {
  const t = useTranslations('admin.pagination');
  const canGoPrevious = page > 1;
  const canGoNext = totalPages !== undefined ? page < totalPages : hasNext;

  return (
    <nav aria-label={t('label')} className="flex items-center justify-between" data-testid="pagination">
      <Button type="button" variant="outline" size="sm" disabled={!canGoPrevious} onClick={() => onPageChange(page - 1)} data-testid="pagination-previous">
        {t('previous')}
      </Button>
      <span className="text-sm text-muted-foreground" data-testid="pagination-status">
        {totalPages !== undefined ? t('pageOf', { page, total: totalPages }) : t('page', { page })}
      </span>
      <Button type="button" variant="outline" size="sm" disabled={!canGoNext} onClick={() => onPageChange(page + 1)} data-testid="pagination-next">
        {t('next')}
      </Button>
    </nav>
  );
}
