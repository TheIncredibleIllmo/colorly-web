'use client';

import { ApertureIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { colorWheelRoute } from '@/config/routes';
import { Swatch } from '@/features/paints/components/Swatch';
import type { PaintMatch } from '@/features/paints/types';
import { Link } from '@/i18n/navigation';
import { useMatchColor } from '../api/useMatchColor';
import { CALIBRATION_TTL_MS, GUIDE_BOX_RATIO } from '../constants';
import { CameraBlocked } from './CameraBlocked';
import { CaptureButton } from './CaptureButton';
import { useCamera } from '../hooks/useCamera';
import { applyGains, calibrationHolds, type Gains, gainsFromReference, referenceColor, referenceProblem } from '../lib/calibration';
import { captureColor, guideBoxFrames, HoldStillError, type Rgb } from '../lib/extractColor';
import { hexOf } from '../lib/hexCode';
import { MatchResults } from './MatchResults';

type Step = 'idle' | 'capturing' | 'hold-still' | 'error';
type ReferenceProblem = NonNullable<ReturnType<typeof referenceProblem>>;
/** The white reference, while it holds: the gains that put the card at paper white, and when they were made. */
type Calibration = { gains: Gains; madeAt: number };

/** Measure color: the live rear camera with a guide box, a capture button, and the ranked matches below. */
export function CameraCapture() {
  const t = useTranslations('match');
  const tw = useTranslations('wheel');
  // The camera opens on a tap, not on arrival: a refreshed page must not raise the permission prompt by itself.
  const { videoRef, status, retry, start } = useCamera({ autoStart: false });
  const match = useMatchColor();
  const [step, setStep] = useState<Step>('idle');
  const [measured, setMeasured] = useState<Rgb>();
  const [calibration, setCalibration] = useState<Calibration | null>(null);
  const [calibrating, setCalibrating] = useState(false);
  const [referenceError, setReferenceError] = useState<ReferenceProblem | 'read' | null>(null);

  // On a phone the matches are below the camera, out of sight: say they arrived and bring them into view. It runs when a
  // capture's answer arrives, not from an effect: a screen the router keeps alive runs its effects again when you return.
  const resultsView = useRef<HTMLDivElement>(null);
  const announce = (matches: PaintMatch[]) => {
    if (matches.length > 0) toast.success(t('matchesReady', { count: matches.length }));
    resultsView.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  // The light changes: the calibration lapses by itself, and the tag with it.
  useEffect(() => {
    if (!calibration) return;
    const left = CALIBRATION_TTL_MS - (Date.now() - calibration.madeAt);
    const timer = setTimeout(() => setCalibration(null), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [calibration]);

  const calibrate = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    setReferenceError(null);
    try {
      const [pixels] = await guideBoxFrames(video, 1);
      const reference = referenceColor(pixels);
      const problem = reference ? referenceProblem(reference) : 'read';
      if (!reference || problem) return setReferenceError(problem);
      setCalibration({ gains: gainsFromReference(reference), madeAt: Date.now() });
      setCalibrating(false);
    } catch {
      setReferenceError('read');
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    setStep('capturing');
    try {
      const read = await captureColor(video);
      const color = calibration && calibrationHolds(calibration.madeAt, Date.now()) ? applyGains(read, calibration.gains) : read;
      setMeasured(color);
      setStep('idle');
      match.mutate(color, { onSuccess: announce });
    } catch (error) {
      setStep(error instanceof HoldStillError ? 'hold-still' : 'error');
    }
  };

  if (status === 'denied' || status === 'unavailable') return <CameraBlocked status={status} onRetry={retry} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-xl bg-black" data-testid="camera-view">
        {status === 'idle' ? (
          <div className="flex aspect-[3/4] w-full items-center justify-center">
            <Button size="lg" className="h-14 px-8 text-base" onClick={start} data-testid="start-camera">{t('startCamera')}</Button>
          </div>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted className="aspect-[3/4] w-full object-cover" data-testid="camera-video" />
            <div
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 border-dashed border-white"
              style={{ width: `${GUIDE_BOX_RATIO * 100 * 1.6}%`, aspectRatio: '1' }}
            />
            <p className="absolute inset-x-0 bottom-2 text-center text-sm text-white" role="status" data-testid="camera-hint">
              {calibrating ? t('calibrateHint') : step === 'capturing' ? t('holdStill') : step === 'hold-still' ? t('holdStillRetry') : step === 'error' ? t('captureError') : t('alignHint')}
            </p>
          </>
        )}
      </div>

      {calibrating ? (
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-2">
            <Button size="lg" className="h-14 px-8 text-base" disabled={status !== 'ready'} onClick={calibrate} data-testid="use-as-white">{t('useAsWhite')}</Button>
            <Button size="lg" variant="outline" className="h-14 px-6 text-base" onClick={() => { setCalibrating(false); setReferenceError(null); }} data-testid="cancel-calibration">{t('calibrateCancel')}</Button>
          </div>
          {referenceError && <p className="text-center text-sm text-destructive" role="alert" data-testid="calibration-problem">{t(`reference.${referenceError}`)}</p>}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <CaptureButton
            label={t('capture')}
            busyLabel={t('reading')}
            busy={step === 'capturing' || match.isPending}
            disabled={status !== 'ready'}
            onClick={capture}
            testId="capture-button"
          />
          <div className="flex items-center gap-2 text-sm">
            {calibration && <Badge variant="secondary" data-testid="calibrated-tag">{t('calibrated')}</Badge>}
            <Button variant="outline" size="sm" disabled={status !== 'ready'} onClick={() => setCalibrating(true)} data-testid="calibrate-button">
              {calibration ? t('recalibrate') : t('calibrate')}
            </Button>
          </div>
          {!calibration && <p className="text-center text-xs text-muted-foreground" data-testid="calibration-tip">{t('calibrateTip')}</p>}
        </div>
      )}

      {measured && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground" data-testid="measured-color">
          <Swatch hex={hexOf(measured)} size="sm" />
          <span>{t('measured', { hex: hexOf(measured) })}</span>
          <Button
            variant="outline"
            size="sm"
            className="min-h-10"
            nativeButton={false}
            render={<Link href={colorWheelRoute(hexOf(measured))} />}
            data-testid="measured-open-wheel"
          >
            <ApertureIcon data-icon="inline-start" aria-hidden />
            {tw('openInWheel')}
          </Button>
        </div>
      )}
      {match.isError && <p className="text-center text-sm text-destructive" role="alert">{t('matchError')}</p>}
      <div ref={resultsView} className="scroll-mt-4">
        <MatchResults matches={match.data} pending={match.isPending} measured={measured} />
      </div>
    </div>
  );
}
