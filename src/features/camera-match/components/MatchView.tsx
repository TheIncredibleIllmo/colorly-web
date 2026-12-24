'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { MatchSwitch } from '@/components/match-switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MATCH_MODE_PARAM } from '@/config/routes';
import { ScanPot } from '@/features/scanner/components/ScanPot';
import { DEFAULT_MATCH_MODE, type MatchMode } from '../constants';
import { useIsPhone } from '../hooks/useIsPhone';
import { parseMatchMode } from '../lib/matchMode';
import { CameraCapture } from './CameraCapture';
import { HandOffCard } from './HandOffCard';

const MODE_HINT_KEYS: Record<MatchMode, 'hintScan' | 'hintRead' | 'hintMeasure'> = {
  scan: 'hintScan',
  read: 'hintRead',
  measure: 'hintMeasure',
};

/**
 * Match: a phone gets three ways in, each with a line saying what it does: Scan pot (barcode or typed code, first and
 * default), Read brand code (a photo of the printed code) and Measure color (the live camera). A desktop gets the
 * hand-off. Supports `?mode=scan|read|measure`; unknown values fall back to Scan pot. See docs/mvp-mockup-spec.md, screen 2.
 */
export function MatchView() {
  const t = useTranslations('match');
  const isPhone = useIsPhone();
  const searchParams = useSearchParams();
  const rawModeParam = searchParams?.get(MATCH_MODE_PARAM) ?? null;
  const requestedMode = parseMatchMode(rawModeParam);
  const [mode, setMode] = useState<MatchMode>(requestedMode);
  const [seenModeParam, setSeenModeParam] = useState<string | null>(rawModeParam);

  // Sync when navigation changes `?mode=` while staying on /match, without calling setState inside an effect.
  if (rawModeParam !== seenModeParam) {
    setSeenModeParam(rawModeParam);
    setMode(requestedMode);
  }

  // The toasts of a mode go with it: coming back to Match must not replay them.
  useEffect(() => () => { toast.dismiss(); }, [mode]);

  if (isPhone === undefined) return null; // decided in the browser: nothing here may touch the camera on a desktop
  if (!isPhone) {
    return (
      <section className="flex flex-col gap-4" data-testid="match-handoff-view">
        <MatchSwitch active="match" />
        <HandOffCard mode={requestedMode} />
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-4" data-testid="match-view">
      <MatchSwitch active="match" />
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
      <ToggleGroup aria-label={t('mode')} variant="outline" className="flex-wrap" value={[mode]} onValueChange={(value) => value[0] && setMode(value[0] as MatchMode)}>
        <ToggleGroupItem value="scan" className="min-h-10" data-testid="mode-scan">{t('scanMode')}</ToggleGroupItem>
        <ToggleGroupItem value="read" className="min-h-10" data-testid="mode-read">{t('readMode')}</ToggleGroupItem>
        <ToggleGroupItem value="measure" className="min-h-10" data-testid="mode-measure">{t('measureMode')}</ToggleGroupItem>
      </ToggleGroup>
      <p className="text-sm text-muted-foreground" data-testid="mode-hint">
        {t(MODE_HINT_KEYS[mode])}
      </p>
      {mode === 'scan' && <ScanPot source="code" />}
      {mode === 'read' && <ScanPot source="photo" onClose={() => setMode(DEFAULT_MATCH_MODE)} />}
      {mode === 'measure' && <CameraCapture />}
    </section>
  );
}
