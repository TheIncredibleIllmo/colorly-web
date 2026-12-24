'use client';

import { ImageIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CameraBlocked } from '@/features/camera-match/components/CameraBlocked';
import { CaptureButton } from '@/features/camera-match/components/CaptureButton';
import { useCamera } from '@/features/camera-match/hooks/useCamera';
import { captureLabel, LABEL_BOX, LABEL_VIEW_ASPECT } from '../lib/labelCrop';
import { PhotoCrop } from './PhotoCrop';

/**
 * The rear camera with a box to put the pot's printed code in. Only what is inside the box is sent to be read, so the rest of
 * the label (other text, colors, the table) does not get in the way. A photo from the gallery or the phone's camera app stays
 * available for when the camera cannot open; it is cropped to the code before it is read.
 */
export function LabelCamera({ busy, onPhoto, onClose }: { busy: boolean; onPhoto: (photo: File) => void; onClose: () => void }) {
  const t = useTranslations('match');
  const { videoRef, status, retry } = useCamera();
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<File>();
  const picker = useRef<HTMLInputElement>(null);

  const capture = async () => {
    if (!videoRef.current) return;
    try {
      setFailed(false);
      onPhoto(await captureLabel(videoRef.current));
    } catch {
      setFailed(true);
    }
  };

  const filePicker = (
    <>
      <input ref={picker} type="file" accept="image/*" className="sr-only" data-testid="photo-input" aria-label={t('choosePhoto')}
        onChange={(event) => { const file = event.target.files?.[0]; if (file) setPicked(file); event.target.value = ''; }} />
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => picker.current?.click()} data-testid="choose-photo">
        <ImageIcon data-icon="inline-start" />
        {t('choosePhoto')}
      </Button>
    </>
  );

  // A chosen photo is cropped first, so the reader gets the code and not the whole picture.
  const cropDialog = (
    <Dialog open={picked !== undefined} onOpenChange={(open) => { if (!open) setPicked(undefined); }}>
      <DialogContent className="max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-2rem))] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('cropTitle')}</DialogTitle>
          <DialogDescription>{t('cropHint')}</DialogDescription>
        </DialogHeader>
        {picked && (
          <PhotoCrop
            file={picked}
            onCancel={() => setPicked(undefined)}
            onUse={(cropped) => { setPicked(undefined); onPhoto(cropped); }}
          />
        )}
      </DialogContent>
    </Dialog>
  );

  if (status === 'denied' || status === 'unavailable')
    return (
      <div className="flex flex-col gap-2" data-testid="label-camera">
        <CameraBlocked status={status} onRetry={retry} />
        <div className="flex gap-2">
          {filePicker}
          <Button variant="ghost" size="sm" onClick={onClose} data-testid="close-label-camera"><XIcon data-icon="inline-start" />{t('closeScanner')}</Button>
        </div>
        {cropDialog}
      </div>
    );

  return (
    <div className="flex flex-col gap-4" data-testid="label-camera">
      <div className="relative overflow-hidden rounded-xl bg-black" style={{ aspectRatio: LABEL_VIEW_ASPECT }}>
        <video ref={videoRef} autoPlay playsInline muted className="size-full object-cover" data-testid="label-video" />
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-md border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
          style={{ left: `${LABEL_BOX.left * 100}%`, top: `${LABEL_BOX.top * 100}%`, width: `${LABEL_BOX.width * 100}%`, height: `${LABEL_BOX.height * 100}%` }}
          data-testid="label-box"
        />
        <p className="absolute inset-x-0 bottom-2 px-2 text-center text-sm text-white" role="status" data-testid="label-hint">
          {busy ? t('reading') : failed ? t('labelCaptureFailed') : t('labelHint')}
        </p>
      </div>
      <div className="flex flex-col items-center gap-2">
        <CaptureButton
          label={t('readThis')}
          busyLabel={t('reading')}
          busy={busy}
          disabled={status !== 'ready'}
          onClick={capture}
          testId="label-capture"
        />
        <div className="flex flex-wrap items-center justify-center gap-2">
          {filePicker}
          <Button variant="ghost" size="sm" onClick={onClose} data-testid="close-label-camera">
            <XIcon data-icon="inline-start" />
            {t('closeScanner')}
          </Button>
        </div>
      </div>
      {cropDialog}
    </div>
  );
}
