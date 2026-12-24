'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { MatchSwitch } from '@/components/match-switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ScanPot } from '@/features/scanner/components/ScanPot';
import { useIsPhone } from '../hooks/useIsPhone';
import { CameraCapture } from './CameraCapture';
import { HandOffCard } from './HandOffCard';

type Mode = 'measure' | 'scan' | 'read';

/**
 * Match: a phone gets three ways in, each with a line saying what it does: Measure color (the live camera), Scan pot (a
 * barcode, scanned or typed) and Read brand code (a photo of the printed code). A desktop gets the hand-off.
 * See docs/mvp-mockup-spec.md, screen 2.
 */
export function MatchView() {
  const t = useTranslations('match');
  const isPhone = useIsPhone();
  const [mode, setMode] = useState<Mode>('measure');

  // The toasts of a mode go with it: coming back to Match must not replay them.
  useEffect(() => () => { toast.dismiss(); }, [mode]);

  if (isPhone === undefined) return null; // decided in the browser: nothing here may touch the camera on a desktop
  if (!isPhone) {
    return (
      <section className="flex flex-col gap-4" data-testid="match-handoff-view">
        <MatchSwitch active="match" />
        <HandOffCard />
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-4" data-testid="match-view">
      <MatchSwitch active="match" />
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
      <ToggleGroup aria-label={t('mode')} variant="outline" className="flex-wrap" value={[mode]} onValueChange={(value) => value[0] && setMode(value[0] as Mode)}>
        <ToggleGroupItem value="measure" data-testid="mode-measure">{t('measureMode')}</ToggleGroupItem>
        <ToggleGroupItem value="scan" data-testid="mode-scan">{t('scanMode')}</ToggleGroupItem>
        <ToggleGroupItem value="read" data-testid="mode-read">{t('readMode')}</ToggleGroupItem>
      </ToggleGroup>
      <p className="text-sm text-muted-foreground" data-testid="mode-hint">
        {mode === 'measure' ? t('hintMeasure') : mode === 'scan' ? t('hintScan') : t('hintRead')}
      </p>
      {mode === 'measure' && <CameraCapture />}
      {mode === 'scan' && <ScanPot source="code" />}
      {mode === 'read' && <ScanPot source="photo" onClose={() => setMode('scan')} />}
    </section>
  );
}
