'use client';

import { CameraOffIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useCamera } from '@/features/camera-match/hooks/useCamera';
import { useBarcodeScan } from '../hooks/useBarcodeScan';

/** The rear camera with a bar across it: points at a pot's barcode and calls `onCode` with the digits it reads. */
export function LiveBarcodeScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const t = useTranslations('match');
  const { videoRef, status } = useCamera();
  const scan = useBarcodeScan(videoRef, status === 'ready', onCode);

  if (status === 'denied' || status === 'unavailable')
    return (
      <Alert data-testid="camera-blocked">
        <CameraOffIcon aria-hidden />
        <AlertTitle>{status === 'denied' ? t('deniedTitle') : t('unavailableTitle')}</AlertTitle>
        <AlertDescription>{status === 'denied' ? t('deniedHelp') : t('unavailableHelp')}</AlertDescription>
      </Alert>
    );

  return (
    <div className="flex flex-col gap-2" data-testid="barcode-scanner">
      <div className="relative overflow-hidden rounded-xl bg-black">
        <video ref={videoRef} autoPlay playsInline muted className="aspect-[4/3] w-full object-cover" data-testid="barcode-video" />
        <div aria-hidden className="pointer-events-none absolute top-1/2 left-[8%] h-px w-[84%] bg-red-500/90 shadow-[0_0_6px_2px_rgba(239,68,68,0.6)]" />
        <p className="absolute inset-x-0 bottom-2 text-center text-sm text-white" role="status" data-testid="barcode-hint">
          {scan === 'failed' ? t('scannerFailed') : scan === 'loading' ? t('scannerLoading') : t('scannerHint')}
        </p>
      </div>
      <Button variant="outline" className="self-start" onClick={onClose} data-testid="close-scanner">
        <XIcon data-icon="inline-start" />
        {t('closeScanner')}
      </Button>
    </div>
  );
}
