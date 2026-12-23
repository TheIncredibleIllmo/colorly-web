'use client';

import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ADMIN_PAGE_SIZE } from '@/config/constants';
import { LoadError } from '@/features/paints/components/LoadError';
import { useAdminActions } from '../api/useAdmin';
import { actionOutcome, isKnownAdminAction, OUTCOME_VARIANT } from '../lib/adminActivity';
import { pageCount, Pagination } from './Pagination';

const ACTIVITY_SKELETON_ROWS = 5;

/** Admin audit log: who changed what, when, and whether it succeeded. Cards on phones, table from md up. */
export function ActivityTab() {
  const t = useTranslations('admin.activity');
  const locale = useLocale();
  const format = useFormatter();
  const now = useNow();
  const fullDateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' }),
    [locale],
  );
  const [page, setPage] = useState(0);
  const actions = useAdminActions(page);
  const items = actions.data?.items ?? [];
  const totalPages = actions.data !== undefined ? pageCount(actions.data.total, ADMIN_PAGE_SIZE) : undefined;

  const describeAction = (action: string) => (isKnownAdminAction(action) ? t(`actions.${action}`) : action);

  return (
    <div className="flex flex-col gap-3" data-testid="activity-tab">
      {actions.isError && <LoadError onRetry={() => actions.refetch()} />}

      {actions.isPending ? (
        <div className="flex flex-col gap-2" data-testid="activity-loading">
          {Array.from({ length: ACTIVITY_SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </div>
      ) : items.length === 0 && !actions.isError ? (
        <p className="py-8 text-center text-sm text-muted-foreground" data-testid="activity-empty">
          {t('empty')}
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2 md:hidden" data-testid="activity-cards">
            {items.map((item) => {
              const occurredAt = new Date(item.occurredAt);
              const fullDate = fullDateFormatter.format(occurredAt);
              const outcome = actionOutcome(item.statusCode);
              return (
                <li key={item.id} className="flex flex-col gap-1.5 rounded-lg border p-3" data-testid="activity-card">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-sm">{describeAction(item.action)}</span>
                    <Badge variant={OUTCOME_VARIANT[outcome]} data-testid="activity-outcome">
                      {t(`outcomes.${outcome}`)}
                    </Badge>
                  </div>
                  {item.path && <span className="truncate text-xs text-muted-foreground">{item.path}</span>}
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate" data-testid="activity-who">{item.username ?? t('deletedAccount')}</span>
                    <time dateTime={item.occurredAt} title={fullDate} className="shrink-0" data-testid="activity-time">
                      {format.relativeTime(occurredAt, now)}
                    </time>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden md:block" data-testid="activity-table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('time')}</TableHead>
                  <TableHead>{t('who')}</TableHead>
                  <TableHead>{t('what')}</TableHead>
                  <TableHead className="text-right">{t('result')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const occurredAt = new Date(item.occurredAt);
                  const fullDate = fullDateFormatter.format(occurredAt);
                  const outcome = actionOutcome(item.statusCode);
                  return (
                    <TableRow key={item.id} data-testid="activity-row">
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        <time dateTime={item.occurredAt} title={fullDate} data-testid="activity-row-time">
                          {format.relativeTime(occurredAt, now)}
                        </time>
                      </TableCell>
                      <TableCell className="font-medium" data-testid="activity-row-who">
                        {item.username ?? t('deletedAccount')}
                      </TableCell>
                      <TableCell data-testid="activity-row-what">
                        <span className="block">{describeAction(item.action)}</span>
                        {item.path && <span className="block text-xs text-muted-foreground">{item.path}</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant={OUTCOME_VARIANT[outcome]} data-testid="activity-row-outcome">
                          {t(`outcomes.${outcome}`)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Pagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(next) => setPage(next - 1)}
      />
    </div>
  );
}
