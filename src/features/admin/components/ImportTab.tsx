'use client';

import { LoaderCircleIcon, UploadIcon } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CATALOG_ACCEPT } from '@/config/constants';
import { useCancelImport, useCatalogImport, useImportList, useReindex, useStartImport } from '../api/useAdmin';
import { importBadge, importPercent, importShowsProgress, importUndoAction } from '../lib/importProgress';

function ImportCard({ id }: { id: number }) {
  const t = useTranslations('admin.import');
  const format = useFormatter();
  const query = useCatalogImport(id);
  const cancel = useCancelImport(id);
  const data = query.data;
  if (!data) return <div className="rounded-lg border p-3 text-sm text-muted-foreground">{t('loading')}</div>;
  const action = importUndoAction(data.status);

  return (
    <article className="flex flex-col gap-2 rounded-lg border p-3" data-testid="import-card">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-medium">{data.fileName}</span>
        <Badge variant={importBadge(data.status)} data-testid="import-status">{t(`statuses.${data.status}` as 'statuses.Completed')}</Badge>
      </div>
      <p className="text-xs text-muted-foreground" data-testid="import-uploaded">
        {data.uploadedByEmail
          ? t('uploadedBy', { date: format.dateTime(new Date(data.createdAt), { dateStyle: 'medium', timeStyle: 'short' }), email: data.uploadedByEmail })
          : t('uploadedAt', { date: format.dateTime(new Date(data.createdAt), { dateStyle: 'medium', timeStyle: 'short' }) })}
      </p>
      {importShowsProgress(data.status) && <Progress value={importPercent(data.totalRows, data.succeeded, data.failed)} />}
      <p className="text-sm text-muted-foreground" data-testid="import-totals">
        {t('rows', { done: data.succeeded + data.failed, total: data.totalRows })} · {t('succeeded', { count: data.succeeded })} · {t('failed', { count: data.failed })}
        {data.status === 'Cancelled' && ` · ${t('cancelledRows', { count: data.cancelledRows })}`}
      </p>
      {action && (
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="outline" size="sm" className="self-start" data-testid="cancel-import" />}>{t(`${action}.button`)}</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t(`${action}.title`)}</AlertDialogTitle>
              <AlertDialogDescription>{t(`${action}.body`)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('keep')}</AlertDialogCancel>
              <Button variant="destructive" onClick={() => cancel.mutate(undefined, { onError: () => toast.error(t('cancelError')) })} data-testid="confirm-cancel-import">{t(`${action}.button`)}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {data.errors.length > 0 && (
        <Table data-testid="import-errors">
          <TableHeader>
            <TableRow>
              <TableHead>{t('row')}</TableHead><TableHead>{t('brand')}</TableHead><TableHead>{t('paint')}</TableHead><TableHead>{t('reason')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.errors.map((error) => (
              <TableRow key={error.rowNumber}>
                <TableCell>{error.rowNumber}</TableCell><TableCell>{error.brandName}</TableCell><TableCell>{error.paintName}</TableCell><TableCell>{error.error}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </article>
  );
}

/** Import: upload a catalog CSV, follow its progress, cancel it; rebuild the search index. */
export function ImportTab() {
  const t = useTranslations('admin.import');
  const input = useRef<HTMLInputElement>(null);
  const imports = useImportList();
  const ids = (imports.data?.pages ?? []).flatMap((page) => page.items).map((item) => item.id);
  const start = useStartImport();
  const reindex = useReindex();

  const upload = (file: File | undefined) => {
    if (!file) return;
    start.mutate(file, {
      onError: () => toast.error(t('uploadError')),
    });
    if (input.current) input.current.value = '';
  };

  return (
    <div className="flex flex-col gap-4" data-testid="import-tab">
      <div className="flex flex-col gap-2 rounded-lg border p-3">
        <p className="text-sm text-muted-foreground">{t('hint')}</p>
        <input ref={input} type="file" accept={CATALOG_ACCEPT} className="hidden" onChange={(event) => upload(event.target.files?.[0])} data-testid="import-file" />
        <Button className="self-start" disabled={start.isPending} onClick={() => input.current?.click()} data-testid="choose-csv">
          {start.isPending ? <LoaderCircleIcon data-icon="inline-start" className="animate-spin" /> : <UploadIcon data-icon="inline-start" />}
          {t('choose')}
        </Button>
      </div>

      {ids.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="no-imports">{imports.isPending ? t('loading') : t('none')}</p> : ids.map((id) => <ImportCard key={id} id={id} />)}
      {imports.hasNextPage && (
        <Button variant="outline" className="self-center" disabled={imports.isFetchingNextPage} onClick={() => imports.fetchNextPage()} data-testid="older-imports">
          {imports.isFetchingNextPage && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {t('older')}
        </Button>
      )}

      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={reindex.isPending}
          data-testid="reindex"
          onClick={() => reindex.mutate(undefined, {
            onSuccess: ({ indexed }) => toast.success(t('reindexed', { count: indexed })),
            onError: (error) => toast.error((error as { response?: { status?: number } }).response?.status === 429 ? t('reindexWait') : t('reindexError')),
          })}
        >
          {reindex.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {t('reindex')}
        </Button>
      </div>
    </div>
  );
}
