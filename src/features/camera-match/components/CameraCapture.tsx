'use client';

import { CameraOffIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useMatchColor } from '../api/useMatchColor';
import { GUIDE_BOX_RATIO } from '../constants';
import { useCamera } from '../hooks/useCamera';
import { captureColor, HoldStillError, type Rgb } from '../lib/extractColor';
import { MatchResults } from './MatchResults';

type Step = 'idle' | 'capturing' | 'hold-still' | 'error';

/** Measure color: the live rear camera with a guide box, a capture button, and the ranked matches below. */
export function CameraCapture() {
  const t = useTranslations('match');
  const { videoRef, status } = useCamera();
  const match = useMatchColor();
  const [step, setStep] = useState<Step>('idle');
  const [measured, setMeasured] = useState<Rgb>();

  const capture = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    setStep('capturing');
    try {
      const color = await captureColor(video);
      setMeasured(color);
      setStep('idle');
      match.mutate(color);
    } catch (error) {
      setStep(error instanceof HoldStillError ? 'hold-still' : 'error');
    }
  };

  if (status === 'denied' || status === 'unavailable')
    return (
      <Alert data-testid="camera-blocked">
        <CameraOffIcon aria-hidden />
        <AlertTitle>{status === 'denied' ? t('deniedTitle') : t('unavailableTitle')}</AlertTitle>
        <AlertDescription>{status === 'denied' ? t('deniedHelp') : t('unavailableHelp')}</AlertDescription>
      </Alert>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-xl bg-black" data-testid="camera-view">
        <video ref={videoRef} autoPlay playsInline muted className="aspect-[3/4] w-full object-cover" data-testid="camera-video" />
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 border-dashed border-white"
          style={{ width: `${GUIDE_BOX_RATIO * 100 * 1.6}%`, aspectRatio: '1' }}
        />
        <p className="absolute inset-x-0 bottom-2 text-center text-sm text-white" role="status" data-testid="camera-hint">
          {step === 'capturing' ? t('holdStill') : step === 'hold-still' ? t('holdStillRetry') : step === 'error' ? t('captureError') : t('alignHint')}
        </p>
      </div>

      <Button size="lg" className="h-14 self-center px-10 text-base" disabled={status !== 'ready' || step === 'capturing' || match.isPending} onClick={capture} data-testid="capture-button">
        {t('capture')}
      </Button>

      {measured && (
        <p className="text-center text-sm text-muted-foreground" data-testid="measured-color">
          {t('measured', { r: measured.r, g: measured.g, b: measured.b })}
        </p>
      )}
      {match.isError && <p className="text-center text-sm text-destructive" role="alert">{t('matchError')}</p>}
      <MatchResults matches={match.data} pending={match.isPending} />
    </div>
  );
}
