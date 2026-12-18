'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ScanPot } from '@/features/scanner/components/ScanPot';
import { useIsPhone } from '../hooks/useIsPhone';
import { CameraCapture } from './CameraCapture';
import { HandOffCard } from './HandOffCard';

type Mode = 'measure' | 'scan';

/** Match: a phone gets the live capture (Measure color) or the pot scanner; a desktop gets the hand-off. See docs/mvp-mockup-spec.md, screen 2. */
export function MatchView() {
  const t = useTranslations('match');
  const isPhone = useIsPhone();
  const [mode, setMode] = useState<Mode>('measure');

  if (isPhone === undefined) return null; // decided in the browser: nothing here may touch the camera on a desktop
  if (!isPhone) return <HandOffCard />;
  return (
    <section className="flex flex-col gap-4" data-testid="match-view">
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
      <ToggleGroup aria-label={t('mode')} variant="outline" value={[mode]} onValueChange={(value) => value[0] && setMode(value[0] as Mode)}>
        <ToggleGroupItem value="measure" data-testid="mode-measure">{t('measureMode')}</ToggleGroupItem>
        <ToggleGroupItem value="scan" data-testid="mode-scan">{t('scanMode')}</ToggleGroupItem>
      </ToggleGroup>
      {mode === 'measure' ? <CameraCapture /> : <ScanPot />}
    </section>
  );
}
