'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, LoaderCircleIcon, PencilIcon, PlusIcon, ScanBarcodeIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePaintDetail } from '@/features/paints/api/usePaintDetail';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { MAX_SEARCH_LENGTH, PAGE_SIZE, SEARCH_DELAY_MS } from '@/features/paints/constants';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import { type AdminSort, NO_FILTERS, type Sort } from '@/features/paints/lib/paintFilters';
import type { PaintListItem } from '@/features/paints/types';
import { LiveBarcodeScanner } from '@/features/scanner/components/LiveBarcodeScanner';
import { useAdminBrands, useAdminPaints, useDeletePaints, useSavePaint } from '../api/useAdmin';
import { colorPickerValue, MAX_OTHER_BARCODES, MAX_PACKAGES, type PackageForm, type PaintForm, paintSchema, parsePaintConflict, toPaintRequest } from '../lib/paintSchema';
import { pageCount, Pagination } from './Pagination';

const EMPTY: PaintForm = { brandId: 0, name: '', nameEs: '', hexCode: '', brandCode: '', category: '', finish: '', isDiscontinued: false, packages: [], otherBarcodes: [] };
const EMPTY_BOTTLE: PackageForm = { volumeMl: '', packageCode: '', barcode: '' };

const fromPaint = (paint: PaintListItem): PaintForm => ({
  brandId: paint.brandId, name: paint.name, nameEs: paint.nameEs ?? '', hexCode: paint.hexCode ?? '',
  brandCode: paint.brandCode ?? '', category: paint.category ?? '', finish: paint.finish ?? '', isDiscontinued: paint.isDiscontinued, packages: [], otherBarcodes: [],
});

function PaintDialog({ paint, onClose }: { paint: PaintListItem | null; onClose: () => void }) {
  const t = useTranslations('admin.paints');
  const brands = useAdminBrands();
  const save = useSavePaint(paint?.id);
  const form = useForm<PaintForm>({ resolver: zodResolver(paintSchema), defaultValues: paint ? fromPaint(paint) : EMPTY });
  const bottles = useFieldArray({ control: form.control, name: 'packages' });
  const otherBarcodes = useFieldArray({ control: form.control, name: 'otherBarcodes' });
  const detail = usePaintDetail(paint?.id);
  // An edit starts from the bottles and other barcodes the paint has; until they arrive the form must not send (and so wipe) them.
  const bottlesReady = !paint || detail.isSuccess;
  useEffect(() => {
    if (!detail.data) return;
    if (!form.formState.dirtyFields.packages) {
      bottles.replace((detail.data.packages ?? []).map((bottle) => ({
        volumeMl: bottle.volumeMl?.toString() ?? '', packageCode: bottle.packageCode ?? '', barcode: bottle.barcode ?? '', barcodeDerived: bottle.barcodeDerived,
      })));
    }
    if (!form.formState.dirtyFields.otherBarcodes) {
      otherBarcodes.replace((detail.data.otherBarcodes ?? []).map((value) => ({ value })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the detail arrives, not on every field change
  }, [detail.data]);
  useEffect(() => {
    if (!paint || !brands.data || form.formState.dirtyFields.brandId) return;
    form.setValue('brandId', paint.brandId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selects the paint's brand once options load
  }, [brands.data]);
  const errors = form.formState.errors;
  const bottleErrors = errors.packages;
  const otherBarcodeErrors = errors.otherBarcodes;
  const hexCode = useWatch({ control: form.control, name: 'hexCode' });
  const watchedPackages = useWatch({ control: form.control, name: 'packages' });
  const [scanningBottle, setScanningBottle] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const message = (key?: string) => (key ? t(`errors.${key}` as 'errors.tooLong') : undefined);

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync(toPaintRequest(values, bottlesReady));
      toast.success(t('saved'));
      onClose();
    } catch (failure) {
      const conflict = parsePaintConflict(failure);
      if (conflict === 'barcode') {
        const barcodeIndexes = values.packages
          .map((bottle, index) => (bottle.barcode.trim() ? index : -1))
          .filter((index) => index >= 0);
        const hasOtherBarcodes = values.otherBarcodes.some((entry) => entry.value.trim() !== '');
        if (barcodeIndexes.length === 1 && !hasOtherBarcodes) {
          form.setError(`packages.${barcodeIndexes[0]}.barcode`, { type: 'server', message: 'conflictBarcode' });
        } else if (barcodeIndexes.length === 0 && hasOtherBarcodes) {
          form.setError('otherBarcodes', { type: 'server', message: 'conflictBarcode' });
        } else {
          form.setError('packages', { type: 'server', message: 'conflictBarcode' });
        }
      } else if (conflict === 'brandCode') {
        form.setError('brandCode', { type: 'server', message: 'conflictBrandCode' });
      } else if (conflict === 'name') {
        form.setError('name', { type: 'server', message: 'conflictName' });
      } else if (conflict === 'unknown') {
        setFormError(t('conflict'));
      } else {
        setFormError(t('saveError'));
      }
    }
  });

  const text = (name: 'name' | 'nameEs' | 'brandCode' | 'category' | 'finish', label: string, testId: string, placeholder?: string) => (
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
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            <label htmlFor="paint-hex-input">{t('hex')}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label={t('pickColor')}
                className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                value={colorPickerValue(hexCode)}
                onChange={(event) => form.setValue('hexCode', event.target.value.toUpperCase(), { shouldDirty: true, shouldValidate: true })}
                data-testid="paint-color-picker"
              />
              <Input
                id="paint-hex-input"
                placeholder="#RRGGBB"
                aria-invalid={!!errors.hexCode}
                data-testid="paint-hex"
                {...form.register('hexCode')}
              />
            </div>
            {errors.hexCode && <span className="text-sm font-normal text-destructive" role="alert">{message(errors.hexCode.message)}</span>}
          </div>
          {text('brandCode', t('brandCode'), 'paint-code')}
          {text('category', t('category'), 'paint-category')}
          {text('finish', t('finish'), 'paint-finish')}
          {paint && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register('isDiscontinued')} data-testid="paint-discontinued" />
              {t('discontinued')}
            </label>
          )}
          <fieldset className="flex flex-col gap-2" data-testid="bottles">
            <legend className="text-sm font-medium">{t('bottles')}</legend>
            {!bottlesReady && <p className="text-xs text-muted-foreground">{detail.isError ? t('bottlesNote') : t('bottlesLoading')}</p>}
            {bottles.fields.map((field, index) => {
              const rowErrors = bottleErrors?.[index];
              const barcodeValue = watchedPackages?.[index]?.barcode ?? '';
              const isScanning = scanningBottle === index;
              return (
                <div key={field.id} className="flex flex-col gap-1.5" data-testid="bottle-row">
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <Input className="w-20 shrink-0" inputMode="decimal" aria-label={t('volume')} placeholder="ml" aria-invalid={!!rowErrors?.volumeMl} data-testid="bottle-volume" {...form.register(`packages.${index}.volumeMl`)} />
                    <Input className="min-w-28 flex-1" aria-label={t('packageCode')} placeholder={t('packageCode')} aria-invalid={!!rowErrors?.packageCode} data-testid="bottle-code" {...form.register(`packages.${index}.packageCode`)} />
                    <div className="flex min-w-44 flex-1 items-center gap-1">
                      <div className="relative flex-1">
                        <Input
                          className={barcodeValue ? 'pr-8' : undefined}
                          aria-label={t('barcode')}
                          placeholder={t('barcode')}
                          inputMode="numeric"
                          aria-invalid={!!rowErrors?.barcode}
                          data-testid="bottle-barcode"
                          {...form.register(`packages.${index}.barcode`)}
                        />
                        {barcodeValue && (
                          <button
                            type="button"
                            className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label={t('clearBarcode')}
                            data-testid="bottle-barcode-clear"
                            onClick={() => {
                              form.setValue(`packages.${index}.barcode`, '', { shouldDirty: true, shouldValidate: true });
                              form.setFocus(`packages.${index}.barcode`);
                            }}
                          >
                            <XIcon className="size-3.5" aria-hidden />
                          </button>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant={isScanning ? 'secondary' : 'outline'}
                        aria-label={t('scanBarcode')}
                        aria-pressed={isScanning}
                        data-testid="bottle-barcode-scan"
                        onClick={() => setScanningBottle(isScanning ? null : index)}
                      >
                        <ScanBarcodeIcon aria-hidden />
                      </Button>
                    </div>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t('removeBottle')}
                      onClick={() => {
                        bottles.remove(index);
                        setScanningBottle((current) => (current === null ? null : current === index ? null : current > index ? current - 1 : current));
                      }}
                      data-testid="bottle-remove"
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </div>
                  {isScanning && (
                    <LiveBarcodeScanner
                      onCode={(code) => {
                        form.setValue(`packages.${index}.barcode`, code, { shouldDirty: true, shouldValidate: true });
                        setScanningBottle(null);
                      }}
                      onClose={() => setScanningBottle(null)}
                    />
                  )}
                  {(rowErrors?.volumeMl || rowErrors?.barcode || rowErrors?.packageCode) && (
                    <span className="text-sm text-destructive" role="alert">{message(rowErrors.volumeMl?.message ?? rowErrors.barcode?.message ?? rowErrors.packageCode?.message)}</span>
                  )}
                  {field.barcodeDerived && <span className="text-xs text-muted-foreground">{t('barcodeDerived')}</span>}
                </div>
              );
            })}
            {(errors.packages?.root?.message || errors.packages?.message) && (
              <span className="text-sm text-destructive" role="alert">{message(errors.packages?.root?.message ?? errors.packages?.message)}</span>
            )}
            <Button type="button" variant="outline" size="sm" className="self-start" disabled={!bottlesReady || bottles.fields.length >= MAX_PACKAGES} onClick={() => bottles.append(EMPTY_BOTTLE)} data-testid="bottle-add">
              <PlusIcon data-icon="inline-start" />
              {t('addBottle')}
            </Button>
          </fieldset>
          <fieldset className="flex flex-col gap-2" data-testid="other-barcodes-section">
            <legend className="text-sm font-medium">{t('otherBarcodes')}</legend>
            {otherBarcodes.fields.map((field, index) => {
              const rowError = otherBarcodeErrors?.[index]?.value;
              return (
                <div key={field.id} className="flex flex-col gap-1" data-testid="other-barcode-row">
                  <div className="flex items-center gap-2">
                    <Input
                      className="flex-1"
                      inputMode="numeric"
                      aria-label={t('otherBarcodeNumber', { number: index + 1 })}
                      placeholder={t('barcode')}
                      aria-invalid={!!rowError}
                      data-testid="other-barcode-input"
                      {...form.register(`otherBarcodes.${index}.value`)}
                    />
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t('removeOtherBarcode')}
                      onClick={() => otherBarcodes.remove(index)}
                      data-testid="other-barcode-remove"
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </div>
                  {rowError && (
                    <span className="text-sm text-destructive" role="alert">{message(rowError.message)}</span>
                  )}
                </div>
              );
            })}
            {(errors.otherBarcodes?.root?.message || errors.otherBarcodes?.message) && (
              <span className="text-sm text-destructive" role="alert">
                {message(errors.otherBarcodes?.root?.message ?? errors.otherBarcodes?.message)}
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              disabled={!bottlesReady || otherBarcodes.fields.length >= MAX_OTHER_BARCODES}
              onClick={() => otherBarcodes.append({ value: '' })}
              data-testid="other-barcode-add"
            >
              <PlusIcon data-icon="inline-start" />
              {t('addOtherBarcode')}
            </Button>
          </fieldset>
          {formError && <p className="text-sm text-destructive" role="alert" data-testid="paint-error">{formError}</p>}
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

type Column = 'brand' | 'name' | 'code' | 'barcode' | 'color' | 'uploaded';
/** The API order each column asks for; `uploaded` is `newest` (latest first), the others run A to Z or light to dark first. */
const COLUMN_SORT: Record<Column, Sort | AdminSort> = { brand: 'brand', name: 'name', code: 'code', barcode: 'barcode', color: 'color', uploaded: 'newest' };

/** A column title that sorts the table when pressed; pressing it again turns the order round. */
function SortableHead({ column, label, active, reversed, onSort }: { column: Column; label: string; active: boolean; reversed: boolean; onSort: (column: Column) => void }) {
  const Icon = !active ? ArrowUpDownIcon : reversed ? ArrowDownIcon : ArrowUpIcon;
  return (
    <TableHead aria-sort={active ? (reversed ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="inline-flex items-center gap-1 rounded-sm font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => onSort(column)} data-testid={`sort-${column}`}>
        {label}
        <Icon className={`size-3.5 ${active ? '' : 'text-muted-foreground'}`} aria-hidden />
      </button>
    </TableHead>
  );
}

/** Paints: search the catalog, add a paint, edit one, mark it discontinued, or delete one or several (a soft delete). */
export function PaintsTab() {
  const t = useTranslations('admin.paints');
  const format = useFormatter();
  const [text, setText] = useState('');
  const [page, setPage] = useState(0);
  const q = useDebouncedValue(text.trim() || undefined, SEARCH_DELAY_MS);
  // The newest paints first, so what an import or an edit just added is on top; a search keeps its best match first.
  // A pressed column title takes over: its order, turned round when pressed again.
  const [order, setOrder] = useState<{ column: Column; reversed: boolean } | null>(null);
  const shown: { column: Column | null; reversed: boolean } = order ?? { column: q ? null : 'uploaded', reversed: false };
  const sortBy = (column: Column) => {
    setOrder({ column, reversed: shown.column === column && !shown.reversed });
    setPage(0);
  };
  const paints = useAdminPaints({ ...NO_FILTERS, q, sort: shown.column ? COLUMN_SORT[shown.column] : 'default', reverse: shown.reversed }, page);
  const [dialog, setDialog] = useState<{ paint: PaintListItem | null } | null>(null);
  const items = paints.data?.items ?? [];
  const totalPages = paints.data !== undefined ? pageCount(paints.data.total, PAGE_SIZE) : undefined;
  const remove = useDeletePaints();
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [deleting, setDeleting] = useState<number[] | null>(null);
  // Only the paints on screen count: one that a new search hid is no longer selected.
  const chosen = items.filter((paint) => selected.has(paint.id)).map((paint) => paint.id);
  const toggle = (id: number, on: boolean) => setSelected((current) => {
    const next = new Set(current);
    if (on) next.add(id); else next.delete(id);
    return next;
  });
  const goToPage = (next: number) => {
    setPage(next - 1);
    setSelected(new Set());
  };

  const confirmDelete = () => {
    const ids = deleting ?? [];
    setDeleting(null);
    remove.mutate(ids, {
      onSuccess: ({ deleted, notDeleted }) => {
        setSelected(new Set());
        if (deleted.length > 0 && deleted.length >= items.length && page > 0) setPage((current) => Math.max(0, current - 1));
        if (notDeleted.length === 0) toast.success(t('deleted', { count: deleted.length }));
        else toast.success(t('deletedSome', { deleted: deleted.length, missing: notDeleted.length }));
      },
      onError: () => toast.error(t('deleteError')),
    });
  };

  return (
    <div className="flex flex-col gap-3" data-testid="paints-tab">
      <div className="flex gap-2">
        <Input type="search" aria-label={t('search')} placeholder={t('search')} maxLength={MAX_SEARCH_LENGTH} value={text} onChange={(event) => { setText(event.target.value); setPage(0); }} autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" data-testid="paints-search" />
        <Button onClick={() => setDialog({ paint: null })} data-testid="add-paint">
          <PlusIcon data-icon="inline-start" />
          {t('add')}
        </Button>
      </div>
      {paints.isError && <LoadError onRetry={() => paints.refetch()} />}
      {chosen.length > 0 && (
        <Button variant="destructive" className="self-start" disabled={remove.isPending} onClick={() => setDeleting(chosen)} data-testid="delete-selected">
          <Trash2Icon data-icon="inline-start" />
          {t('deleteSelected', { count: chosen.length })}
        </Button>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">
              <Checkbox
                aria-label={t('selectAll')}
                checked={items.length > 0 && chosen.length === items.length}
                indeterminate={chosen.length > 0 && chosen.length < items.length}
                onCheckedChange={(on) => setSelected(on ? new Set(items.map((paint) => paint.id)) : new Set())}
                data-testid="select-all-paints"
              />
            </TableHead>
            {(['brand', 'name', 'code', 'barcode', 'color', 'uploaded'] as const).map((column) => (
              <SortableHead key={column} column={column} label={t(column === 'color' ? 'hex' : column)} active={shown.column === column} reversed={shown.reversed} onSort={sortBy} />
            ))}
            <TableHead className="text-right">{t('actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((paint) => (
            <TableRow key={paint.id} data-testid="admin-paint-row">
              <TableCell>
                <Checkbox aria-label={t('selectPaint', { name: paint.name })} checked={selected.has(paint.id)} onCheckedChange={(on) => toggle(paint.id, on)} data-testid="select-paint" />
              </TableCell>
              <TableCell>{paint.brand}</TableCell>
              <TableCell>
                <span className="font-medium">{paint.name}</span>
                {paint.isDiscontinued && <Badge variant="secondary" className="ml-2">{t('discontinuedBadge')}</Badge>}
              </TableCell>
              <TableCell className="whitespace-nowrap" data-testid="admin-paint-code">{paint.brandCode ?? '—'}</TableCell>
              <TableCell className="whitespace-nowrap" data-testid="admin-paint-barcode">{paint.barcode ?? '—'}</TableCell>
              <TableCell><span className="inline-flex items-center gap-2"><Swatch hex={paint.hexCode} size="compact" />{paint.hexCode ?? '—'}</span></TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground" data-testid="admin-paint-uploaded">
                {paint.createdAt ? format.dateTime(new Date(paint.createdAt), { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
              </TableCell>
              <TableCell className="text-right">
                <Button size="icon-sm" variant="ghost" aria-label={t('editPaint', { name: paint.name })} onClick={() => setDialog({ paint })} data-testid="edit-paint">
                  <PencilIcon aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={t('deletePaint', { name: paint.name })} onClick={() => setDeleting([paint.id])} data-testid="delete-paint">
                  <Trash2Icon aria-hidden />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination page={page + 1} totalPages={totalPages} onPageChange={goToPage} />
      {dialog && <PaintDialog key={dialog.paint?.id ?? 'new'} paint={dialog.paint} onClose={() => setDialog(null)} />}
      <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteTitle', { count: deleting?.length ?? 0 })}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteBody', { count: deleting?.length ?? 0 })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('keep')}</AlertDialogCancel>
            <Button variant="destructive" onClick={confirmDelete} data-testid="confirm-delete-paints">{t('deleteConfirm')}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
