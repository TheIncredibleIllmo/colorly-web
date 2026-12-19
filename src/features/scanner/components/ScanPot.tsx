'use client';

import { isAxiosError } from 'axios';
import { CameraIcon, ScanBarcodeIcon, SearchIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MAX_CODE_LENGTH, SCAN_EQUIVALENT_COUNT } from '@/features/camera-match/constants';
import { usePaintToggles } from '@/features/paints/api/usePaintToggles';
import { PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import { useExploreBrands } from '@/features/paints/api/useExploreBrands';
import { usePaintDetail } from '@/features/paints/api/usePaintDetail';
import { useIdentifyPaint } from '../api/useIdentifyPaint';
import { looksLikeBarcode, type ScanResult, useLookupPaint } from '../api/useLookupPaint';
import { LiveBarcodeScanner } from './LiveBarcodeScanner';

/** The identified paint, with its closest equivalents in other brands and, signed in, Add to Existences. */
function Identified({ paint }: { paint: ScanResult }) {
  const t = useTranslations('match');
  const locale = useLocale();
  const { status } = useSession();
  const { existence } = usePaintToggles();
  const detail = usePaintDetail(paint.id);
  const [added, setAdded] = useState(paint.isInInventory);
  const [open, setOpen] = useState(false);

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
        <Button variant="outline" disabled={added} data-testid="add-to-existences" onClick={() => { setAdded(true); existence.mutate({ paintId: paint.id, value: true }); }}>
          {added ? t('inExistences') : t('addToExistences')}
        </Button>
      )}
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
export function ScanPot() {
  const t = useTranslations('match');
  const lookup = useLookupPaint();
  const identify = useIdentifyPaint();
  const brands = useExploreBrands();
  const [code, setCode] = useState('');
  const [brandId, setBrandId] = useState<number | null>(null);
  const needsBrand = code.trim() !== '' && !looksLikeBarcode(code.trim());
  const photoInput = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);

  const scanned = (barcode: string) => {
    setScanning(false);
    setCode(barcode);
    lookup.mutate({ text: barcode });
  };

  const search = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim() && (!needsBrand || brandId !== null)) lookup.mutate({ text: code, brandId: brandId ?? undefined });
  };
  const results = identify.data?.candidates ?? lookup.data;
  const searched = lookup.isSuccess || identify.isSuccess;

  // The answer can be below the screen on a phone: say it arrived and bring it into view.
  const resultsView = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!results) return;
    if (results.length > 0) toast.success(t('scanFound', { count: results.length }));
    resultsView.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [results, t]);
  const photoFailed = identify.isError && !isAxiosError(identify.error); // the photo could not be prepared, not the API's answer

  return (
    <div className="flex flex-col gap-4" data-testid="scan-pot">
      <form className="flex flex-col gap-2" onSubmit={search}>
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
        <Input aria-label={t('codeLabel')} placeholder={t('codePlaceholder')} maxLength={MAX_CODE_LENGTH} value={code} onChange={(event) => setCode(event.target.value)} data-testid="code-input" />
        <Button type="submit" disabled={!code.trim() || (needsBrand && brandId === null) || lookup.isPending} data-testid="code-submit">
          <SearchIcon data-icon="inline-start" />
          {t('find')}
        </Button>
        </div>
        {needsBrand && brandId === null && <p className="text-xs text-muted-foreground">{t('brandNeeded')}</p>}
      </form>
      {scanning ? (
        <LiveBarcodeScanner onCode={scanned} onClose={() => setScanning(false)} />
      ) : (
        <Button variant="outline" className="self-start" onClick={() => setScanning(true)} data-testid="scan-barcode">
          <ScanBarcodeIcon data-icon="inline-start" />
          {t('scanBarcode')}
        </Button>
      )}
      <div>
        <input ref={photoInput} type="file" accept="image/*" capture="environment" className="sr-only" data-testid="photo-input" aria-label={t('readCode')}
          onChange={(event) => { const file = event.target.files?.[0]; if (file) identify.mutate(file); event.target.value = ''; }} />
        <Button variant="outline" disabled={identify.isPending} onClick={() => photoInput.current?.click()}>
          <CameraIcon data-icon="inline-start" />
          {t('readCode')}
        </Button>
      </div>
      {(lookup.isError || identify.isError) && <p className="text-sm text-destructive" role="alert">{photoFailed ? t('photoError') : t('scanError')}</p>}
      <div ref={resultsView} className="scroll-mt-4 flex flex-col gap-3">
        {searched && results?.length === 0 && <p className="text-center text-muted-foreground" data-testid="scan-none">{t('scanNone')}</p>}
        {results && results.length > 0 && (
          <ul className="flex flex-col gap-3">{results.map((paint) => <Identified key={paint.id} paint={paint} />)}</ul>
        )}
      </div>
    </div>
  );
}
