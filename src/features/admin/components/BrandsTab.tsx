'use client';

import { LoaderCircleIcon, PencilIcon, PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { FilePicker } from '@/components/file-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LOGO_ACCEPT } from '@/config/constants';
import { LoadError } from '@/features/paints/components/LoadError';
import { mediaUrl } from '@/lib/media-url';
import { type AdminBrand, useAdminBrands, useSaveBrand } from '../api/useAdmin';

type Editing = { id?: number; name: string; slug: string; isActive: boolean } | null;

function BrandDialog({ editing, onClose }: { editing: NonNullable<Editing>; onClose: () => void }) {
  const t = useTranslations('admin.brands');
  const [name, setName] = useState(editing.name);
  const [slug, setSlug] = useState(editing.slug);
  const [isActive, setIsActive] = useState(editing.isActive);
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const save = useSaveBrand(editing.id);

  const submit = async () => {
    setError(null);
    if (!name.trim()) return setError(t('nameRequired'));
    try {
      await save.mutateAsync({ name, slug, isActive, logo });
      toast.success(t('saved'));
      onClose();
    } catch (failure) {
      const status = (failure as { response?: { status?: number } }).response?.status;
      setError(status === 409 ? t('conflict') : t('saveError'));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing.id ? t('edit') : t('add')}</DialogTitle></DialogHeader>
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void submit(); }} noValidate>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('name')}
            <Input value={name} onChange={(event) => setName(event.target.value)} data-testid="brand-name" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('slug')}
            <Input value={slug} placeholder={t('slugHint')} onChange={(event) => setSlug(event.target.value)} data-testid="brand-slug" />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{t('logo')}</span>
            <div className="flex items-center gap-3">
              <FilePicker label={t('chooseLogo')} accept={LOGO_ACCEPT} onFile={setLogo} inputTestId="brand-logo" buttonTestId="choose-logo" />
              {logo && <span className="min-w-0 truncate text-sm" data-testid="brand-logo-name">{logo.name}</span>}
            </div>
            <span className="text-xs text-muted-foreground">{t('logoHint')}</span>
          </div>
          {editing.id !== undefined && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} data-testid="brand-active" />
              {t('offered')}
            </label>
          )}
          {error && <p className="text-sm text-destructive" role="alert" data-testid="brand-error">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('cancel')}</Button>
            <Button type="submit" disabled={save.isPending} data-testid="save-brand">
              {save.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
              {t('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Brands: the brands in the pickers, with add, edit and logo upload. */
export function BrandsTab() {
  const t = useTranslations('admin.brands');
  const brands = useAdminBrands();
  const [editing, setEditing] = useState<Editing>(null);
  const edit = (brand: Pick<AdminBrand, 'id' | 'name' | 'slug' | 'isActive'>) => setEditing({ id: brand.id, name: brand.name, slug: brand.slug, isActive: brand.isActive });

  return (
    <div className="flex flex-col gap-3" data-testid="brands-tab">
      <div className="flex justify-end">
        <Button onClick={() => setEditing({ name: '', slug: '', isActive: true })} data-testid="add-brand">
          <PlusIcon data-icon="inline-start" />
          {t('add')}
        </Button>
      </div>
      {brands.isError && <LoadError onRetry={() => brands.refetch()} />}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('logo')}</TableHead>
            <TableHead>{t('name')}</TableHead>
            <TableHead>{t('slug')}</TableHead>
            <TableHead>{t('status')}</TableHead>
            <TableHead className="text-right">{t('actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(brands.data ?? []).map((brand) => (
            <TableRow key={brand.id} data-testid="brand-row">
              <TableCell>
                {brand.logoUrl ? (
                  <span className="inline-flex h-12 max-w-24 items-center justify-center rounded-md border bg-white p-1.5" data-testid="admin-brand-logo">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage */}
                    <img src={mediaUrl(brand.logoUrl)} alt="" className="max-h-full max-w-full object-contain" />
                  </span>
                ) : '—'}
              </TableCell>
              <TableCell className="font-medium">{brand.name}</TableCell>
              <TableCell className="text-muted-foreground">{brand.slug}</TableCell>
              <TableCell><Badge variant={brand.isActive ? 'success' : 'secondary'} data-testid="brand-status">{t(brand.isActive ? 'active' : 'retired')}</Badge></TableCell>
              <TableCell className="text-right">
                <Button size="icon-sm" variant="ghost" aria-label={t('editBrand', { name: brand.name })} onClick={() => edit(brand)} data-testid="edit-brand">
                  <PencilIcon aria-hidden />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {editing && <BrandDialog key={editing.id ?? 'new'} editing={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
