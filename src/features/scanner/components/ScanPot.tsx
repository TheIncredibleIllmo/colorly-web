'use client';

import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ScanBarcodeIcon, SearchIcon, Undo2Icon, XIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAdjustInventory } from '@/features/inventory/api/useAdjustInventory';
import { useSetQuantity } from '@/features/inventory/api/useSetQuantity';
import { MAX_CODE_LENGTH, SCAN_EQUIVALENT_COUNT } from '@/features/camera-match/constants';
import { usePaintToggles } from '@/features/paints/api/usePaintToggles';
import { PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import { useExploreBrands } from '@/features/paints/api/useExploreBrands';
import { usePaintDetail } from '@/features/paints/api/usePaintDetail';
import { useIdentifyPaint } from '../api/useIdentifyPaint';
import { looksLikeBarcode, type ScanResult, useLookupPaint } from '../api/useLookupPaint';
import { RAPID_SCAN_HISTORY_LIMIT, RAPID_SCAN_VIBRATE_MS } from '../constants';
import { LabelCamera } from './LabelCamera';
import { LiveBarcodeScanner } from './LiveBarcodeScanner';

type RapidScanEntry = {
  entryId: number;
  paintId: number;
  name: string;
  nameEs?: string | null;
  hexCode?: string | null;
  quantity: number;
};

/** The identified paint, with its closest equivalents in other brands and, signed in, Add to Existences. */
function Identified({ paint }: { paint: ScanResult }) {
  const t = useTranslations('match');
  const locale = useLocale();
  const { status } = useSession();
  const { existence } = usePaintToggles();
  const detail = usePaintDetail(paint.id);
  const setQuantity = useSetQuantity();
  const [added, setAdded] = useState(paint.isInInventory);
  const [open, setOpen] = useState(false);
  // How many pots the person has; "add another" raises it by one after they confirm.
  const [owned, setOwned] = useState(paint.isInInventory ? Math.max(paint.quantity ?? 1, 1) : 0);
  const [confirming, setConfirming] = useState(false);
  const addAnother = () => {
    setOwned(owned + 1);
    setConfirming(false);
    setQuantity.mutate({ paintId: paint.id, quantity: owned + 1 }, { onError: () => setOwned(owned) });
  };

  return (
    <li className="flex flex-col gap-3 rounded-lg border p-3" data-testid="scan-result">
      <button type="button" className="flex items-center gap-3 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => setOpen(true)} data-testid="scan-result-open">
        <Swatch hex={paint.hexCode} size="2.5rem" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{paintName(paint, locale)}</span>
          <span className="text-sm text-muted-foreground">{paintSubtitle(paint)}</span>
        </span>
        <Badge variant="success" data-testid="exact-badge">{t('exact')}</Badge>
      </button>
      <PaintDetailDialog paintId={open ? paint.id : undefined} onClose={() => setOpen(false)} />
      {status === 'authenticated' && (
        <Button variant="outline" disabled={added} data-testid="add-to-existences" onClick={() => { setAdded(true); setOwned((count) => Math.max(count, 1)); existence.mutate({ paintId: paint.id, value: true }); }}>
          {added ? t('inExistences') : t('addToExistences')}
        </Button>
      )}
      {status === 'authenticated' && added && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground" data-testid="owned-count">{t('potsOwned', { count: owned })}</span>
          <Button variant="link" size="sm" onClick={() => setConfirming(true)} data-testid="add-another">{t('addAnother')}</Button>
        </div>
      )}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('addAnotherTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('addAnotherBody', { name: paintName(paint, locale), count: owned + 1 })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('addAnotherCancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={addAnother} data-testid="confirm-add-another">{t('addAnotherConfirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {detail.data?.topEquivalencies && detail.data.topEquivalencies.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-medium">{t('equivalents')}</p>
          <ul className="flex flex-col gap-1">
            {detail.data.topEquivalencies.slice(0, SCAN_EQUIVALENT_COUNT).map((match) => (
              <li key={match.paintId} className="flex items-center gap-2 text-sm">
                <Swatch hex={match.hexCode} size="1.25rem" />
                <span className="flex-1 truncate">{match.brand} · {match.name}</span>
                <span className="text-muted-foreground">{t('confidence', { percent: Math.round(match.confidence) })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

/** Scan pot: find the exact paint from its code, typed or read from one photo of the label. See docs/camera-color-extraction.md, "Improvement 1". */
export function ScanPot({ source = 'code', onClose }: { source?: 'code' | 'photo'; onClose?: () => void }) {
  const t = useTranslations('match');
  const locale = useLocale();
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const queryClient = useQueryClient();
  const lookup = useLookupPaint();
  const rapidLookup = useLookupPaint();
  const identify = useIdentifyPaint();
  const adjustInventory = useAdjustInventory();
  const brands = useExploreBrands();
  const [code, setCode] = useState('');
  const [brandId, setBrandId] = useState<number | null>(null);
  const needsBrand = code.trim() !== '' && !looksLikeBarcode(code.trim());
  const [scanning, setScanning] = useState(false);
  const [rapidScan, setRapidScan] = useState(false);
  const [recentScans, setRecentScans] = useState<RapidScanEntry[]>([]);
  const [unknownBarcode, setUnknownBarcode] = useState<string | null>(null);
  const [undoingId, setUndoingId] = useState<number | null>(null);
  const nextEntryId = useRef(1);
  const rapidDirty = useRef(false);

  const refreshInventory = useCallback(() => {
    if (!rapidDirty.current) return;
    rapidDirty.current = false;
    void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    void queryClient.invalidateQueries({ queryKey: ['paints', 'list'] });
    void queryClient.invalidateQueries({ queryKey: ['paints', 'detail'] });
  }, [queryClient]);

  // Refresh Existences if the person leaves the screen after rapid scanning without tapping Close first.
  useEffect(() => () => { refreshInventory(); }, [refreshInventory]);

  const closeScanner = () => {
    setScanning(false);
    setUnknownBarcode(null);
    refreshInventory();
  };

  const handleRapidBarcode = async (barcode: string) => {
    setUnknownBarcode(null);
    try {
      const found = await rapidLookup.mutateAsync({ text: barcode });
      const paint = found[0];
      if (!paint) {
        setUnknownBarcode(barcode);
        return;
      }
      const result = await adjustInventory.mutateAsync({ paintId: paint.id, delta: 1 });
      rapidDirty.current = true;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(RAPID_SCAN_VIBRATE_MS);
      }
      const entryId = nextEntryId.current++;
      setRecentScans((previous) => [
        { entryId, paintId: paint.id, name: paint.name, nameEs: paint.nameEs, hexCode: paint.hexCode, quantity: result.quantity },
        ...previous,
      ].slice(0, RAPID_SCAN_HISTORY_LIMIT));
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        setUnknownBarcode(barcode);
        return;
      }
      toast.error(t('rapidError'));
    }
  };

  const undoRapidScan = async (entry: RapidScanEntry) => {
    setUndoingId(entry.entryId);
    try {
      await adjustInventory.mutateAsync({ paintId: entry.paintId, delta: -1 });
      rapidDirty.current = true;
      setRecentScans((previous) => previous.filter((item) => item.entryId !== entry.entryId));
    } catch {
      toast.error(t('rapidError'));
    } finally {
      setUndoingId(null);
    }
  };

  const scanned = (barcode: string) => {
    if (signedIn && rapidScan) {
      void handleRapidBarcode(barcode);
      return;
    }
    setScanning(false);
    setCode(barcode);
    lookup.mutate({ text: barcode }, { onSuccess: (found) => announce(found.length) });
  };

  const search = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim() && (!needsBrand || brandId !== null))
      lookup.mutate({ text: code, brandId: brandId ?? undefined }, { onSuccess: (found) => announce(found.length) });
  };
  const results = identify.data?.candidates ?? lookup.data;
  // A brand was chosen but the code belongs to another one (a barcode ignores the brand): say so instead of leaving it unclear.
  const mismatch = source === 'code' && brandId !== null ? lookup.data?.find((paint) => paint.brandId !== brandId) : undefined;
  const searched = lookup.isSuccess || identify.isSuccess;

  // The answer can be below the screen on a phone: say it arrived and bring it into view. It runs when an answer arrives, not
  // from an effect: a screen the router keeps alive runs its effects again when you return, and would say it all over again.
  const resultsView = useRef<HTMLDivElement>(null);
  const announce = (count: number) => {
    if (count > 0) toast.success(t('scanFound', { count }));
    resultsView.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };
  const photoFailed = identify.isError && !isAxiosError(identify.error); // the photo could not be prepared, not the API's answer

  return (
    <div className="flex flex-col gap-4" data-testid="scan-pot">
      {source === 'code' && (
        <>
          <section className="flex flex-col gap-2" data-testid="scan-barcode-section">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium">{t('scanBarcodeTitle')}</h2>
              {signedIn && (
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={rapidScan}
                    onCheckedChange={(checked) => {
                      setRapidScan(checked);
                      setUnknownBarcode(null);
                    }}
                    data-testid="rapid-scan-switch"
                  />
                  <span>{t('countManyPots')}</span>
                </label>
              )}
            </div>
            {scanning ? (
              <LiveBarcodeScanner onCode={scanned} onClose={closeScanner} continuous={signedIn && rapidScan} />
            ) : (
              <Button size="lg" variant="outline" className="h-14 w-full justify-center text-base" onClick={() => setScanning(true)} data-testid="scan-barcode">
                <ScanBarcodeIcon data-icon="inline-start" />
                {t('scanBarcode')}
              </Button>
            )}
            {unknownBarcode && (
              <p className="text-sm text-warning" role="status" data-testid="rapid-unknown">
                {t('rapidUnknown', { code: unknownBarcode })}
              </p>
            )}
            {recentScans.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-lg border p-2.5" data-testid="rapid-scan-list">
                <p className="text-xs font-medium text-muted-foreground">{t('rapidRecent')}</p>
                <ul className="flex flex-col gap-1">
                  {recentScans.map((entry) => {
                    const name = paintName(entry, locale);
                    return (
                      <li key={entry.entryId} className="flex items-center gap-2 text-sm" data-testid="rapid-scan-item">
                        <Swatch hex={entry.hexCode} size="1.25rem" />
                        <span className="min-w-0 flex-1 truncate">{t('rapidScanned', { name, count: entry.quantity })}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={undoingId === entry.entryId}
                          aria-label={t('rapidUndoOf', { name })}
                          onClick={() => void undoRapidScan(entry)}
                          data-testid="rapid-undo"
                        >
                          <Undo2Icon data-icon="inline-start" aria-hidden />
                          {t('rapidUndo')}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
          <div role="separator" className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t('orDivider')}
            <span className="h-px flex-1 bg-border" />
          </div>
          <form className="flex flex-col gap-2" onSubmit={search}>
            <h2 className="text-sm font-medium">{t('typeCodeTitle')}</h2>
            <Select
              items={(brands.data ?? []).map((brand) => ({ value: brand.id, label: brand.name }))}
              value={brandId}
              onValueChange={(next) => setBrandId(next as number | null)}
            >
              <SelectTrigger aria-label={t('brandLabel')} data-testid="brand-select">
                <SelectValue placeholder={t('brandPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {(brands.data ?? []).map((brand) => (
                  <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input className="pr-9" aria-label={t('codeLabel')} placeholder={t('codePlaceholder')} maxLength={MAX_CODE_LENGTH} value={code} onChange={(event) => setCode(event.target.value)} data-testid="code-input" />
                {code && (
                  <button type="button" className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground" aria-label={t('clearCode')} onClick={() => setCode('')} data-testid="code-clear">
                    <XIcon className="size-4" aria-hidden />
                  </button>
                )}
              </div>
              <Button type="submit" disabled={!code.trim() || (needsBrand && brandId === null) || lookup.isPending} data-testid="code-submit">
                <SearchIcon data-icon="inline-start" />
                {t('find')}
              </Button>
            </div>
            {needsBrand && brandId === null && <p className="text-xs text-muted-foreground">{t('brandNeeded')}</p>}
          </form>
          {mismatch && (
            <p className="text-sm text-amber-600 dark:text-amber-400" role="alert" data-testid="brand-mismatch">
              {t('brandMismatch', { found: mismatch.brand, chosen: brands.data?.find((brand) => brand.id === brandId)?.name ?? '' })}
            </p>
          )}
        </>
      )}
      {source === 'photo' && <LabelCamera busy={identify.isPending} onPhoto={(photo) => identify.mutate(photo, { onSuccess: (found) => announce(found.candidates.length) })} onClose={onClose ?? (() => undefined)} />}
      {(lookup.isError || identify.isError) && <p className="text-sm text-destructive" role="alert">{photoFailed ? t('photoError') : t('scanError')}</p>}
      <div ref={resultsView} className="scroll-mt-4 flex flex-col gap-3">
        {searched && results?.length === 0 && <p className="text-center text-muted-foreground" data-testid="scan-none">{t('scanNone')}</p>}
        {/* Keyed by what the server said: a new scan of the same paint, after a pot was added, starts from the server's count. */}
        {results && results.length > 0 && (
          <ul className="flex flex-col gap-3">
            {results.map((paint) => <Identified key={`${paint.id}-${paint.isInInventory}-${paint.quantity}`} paint={paint} />)}
          </ul>
        )}
      </div>
    </div>
  );
}
