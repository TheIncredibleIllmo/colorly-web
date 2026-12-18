'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircleIcon, PencilIcon, PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useSearchPaints } from '@/features/paints/api/useSearchPaints';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { MAX_SEARCH_LENGTH, SEARCH_DELAY_MS } from '@/features/paints/constants';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import { NO_FILTERS } from '@/features/paints/lib/paintFilters';
import type { PaintListItem } from '@/features/paints/types';
import { useAdminBrands, useSavePaint } from '../api/useAdmin';
import { type PaintForm, paintSchema, toPaintRequest } from '../lib/paintSchema';

const EMPTY: PaintForm = { brandId: 0, name: '', nameEs: '', hexCode: '', brandCode: '', category: '', finish: '', isDiscontinued: false };

const fromPaint = (paint: PaintListItem): PaintForm => ({
  brandId: paint.brandId, name: paint.name, nameEs: paint.nameEs ?? '', hexCode: paint.hexCode ?? '',
  brandCode: paint.brandCode ?? '', category: paint.category ?? '', finish: paint.finish ?? '', isDiscontinued: paint.isDiscontinued,
});

function PaintDialog({ paint, onClose }: { paint: PaintListItem | null; onClose: () => void }) {
  const t = useTranslations('admin.paints');
  const brands = useAdminBrands();
  const save = useSavePaint(paint?.id);
  const form = useForm<PaintForm>({ resolver: zodResolver(paintSchema), defaultValues: paint ? fromPaint(paint) : EMPTY });
  const errors = form.formState.errors;
  const [failed, setFailed] = useState(false);
  const message = (key?: string) => (key ? t(`errors.${key}` as 'errors.tooLong') : undefined);

  const submit = form.handleSubmit(async (values) => {
    setFailed(false);
    try {
      await save.mutateAsync(toPaintRequest(values));
      toast.success(t('saved'));
      onClose();
    } catch {
      setFailed(true);
    }
  });

  const text = (name: 'name' | 'nameEs' | 'hexCode' | 'brandCode' | 'category' | 'finish', label: string, testId: string, placeholder?: string) => (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <Input placeholder={placeholder} aria-invalid={!!errors[name]} data-testid={testId} {...form.register(name)} />
      {errors[name] && <span className="text-sm font-normal text-destructive" role="alert">{message(errors[name]?.message)}</span>}
    </label>
  );

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{paint ? t('edit') : t('add')}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto" noValidate data-testid="paint-form">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('brand')}
            <select
              className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm dark:bg-input/30"
              aria-invalid={!!errors.brandId}
              data-testid="paint-brand"
              {...form.register('brandId', { setValueAs: (value) => Number(value) })}
            >
              <option value={0}>{t('chooseBrand')}</option>
              {(brands.data ?? []).filter((brand) => brand.isActive).map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select>
            {errors.brandId && <span className="text-sm font-normal text-destructive" role="alert">{message('brandRequired')}</span>}
          </label>
          {text('name', t('name'), 'paint-name')}
          {text('nameEs', t('nameEs'), 'paint-name-es')}
          {text('hexCode', t('hex'), 'paint-hex', '#RRGGBB')}
          {text('brandCode', t('brandCode'), 'paint-code')}
          {text('category', t('category'), 'paint-category')}
          {text('finish', t('finish'), 'paint-finish')}
          {paint && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register('isDiscontinued')} data-testid="paint-discontinued" />
              {t('discontinued')}
            </label>
          )}
          <p className="text-xs text-muted-foreground">{t('bottlesNote')}</p>
          {failed && <p className="text-sm text-destructive" role="alert" data-testid="paint-error">{t('saveError')}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('cancel')}</Button>
            <Button type="submit" disabled={save.isPending} data-testid="save-paint">
              {save.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
              {t('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Paints: search the catalog, add a paint, edit one or mark it discontinued (never deleted). */
export function PaintsTab() {
  const t = useTranslations('admin.paints');
  const [text, setText] = useState('');
  const q = useDebouncedValue(text.trim() || undefined, SEARCH_DELAY_MS);
  const paints = useSearchPaints({ ...NO_FILTERS, q });
  const [dialog, setDialog] = useState<{ paint: PaintListItem | null } | null>(null);
  const items = paints.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="flex flex-col gap-3" data-testid="paints-tab">
      <div className="flex gap-2">
        <Input type="search" aria-label={t('search')} placeholder={t('search')} maxLength={MAX_SEARCH_LENGTH} value={text} onChange={(event) => setText(event.target.value)} data-testid="paints-search" />
        <Button onClick={() => setDialog({ paint: null })} data-testid="add-paint">
          <PlusIcon data-icon="inline-start" />
          {t('add')}
        </Button>
      </div>
      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('brand')}</TableHead><TableHead>{t('name')}</TableHead><TableHead>{t('hex')}</TableHead><TableHead className="text-right">{t('actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((paint) => (
            <TableRow key={paint.id} data-testid="admin-paint-row">
              <TableCell>{paint.brand}</TableCell>
              <TableCell>
                <span className="font-medium">{paint.name}</span>
                {paint.isDiscontinued && <Badge variant="secondary" className="ml-2">{t('discontinuedBadge')}</Badge>}
              </TableCell>
              <TableCell><span className="inline-flex items-center gap-2"><Swatch hex={paint.hexCode} size="1rem" />{paint.hexCode ?? '—'}</span></TableCell>
              <TableCell className="text-right">
                <Button size="icon-sm" variant="ghost" aria-label={t('editPaint', { name: paint.name })} onClick={() => setDialog({ paint })} data-testid="edit-paint">
                  <PencilIcon aria-hidden />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {paints.hasNextPage && (
        <Button className="self-center" variant="outline" disabled={paints.isFetchingNextPage} onClick={() => paints.fetchNextPage()}>{t('loadMore')}</Button>
      )}
      {dialog && <PaintDialog key={dialog.paint?.id ?? 'new'} paint={dialog.paint} onClose={() => setDialog(null)} />}
    </div>
  );
}
