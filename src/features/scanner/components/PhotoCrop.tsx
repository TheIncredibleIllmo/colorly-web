'use client';

import { useTranslations } from 'next-intl';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LABEL_BOX } from '../lib/labelCrop';
import { type CropBox, cropPhoto, moveCrop, resizeCrop } from '../lib/photoCrop';

/** A drag in progress: where it began, and the box as it was then. */
type Gesture = { kind: 'move' | 'resize'; x: number; y: number; start: CropBox };

/**
 * A picture chosen from the phone, with a box over the part to read. The box starts where the camera's guide box is; drag it to
 * move it, or its corner to resize it. "Read this part" sends only what is inside the box.
 */
export function PhotoCrop({ file, onUse, onCancel }: { file: File; onUse: (cropped: File) => void; onCancel: () => void }) {
  const t = useTranslations('match');
  const [url, setUrl] = useState<string>();
  const [box, setBox] = useState<CropBox>(LABEL_BOX);
  const [cropping, setCropping] = useState(false);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | undefined>(undefined);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the preview is a browser object that lives as long as this view
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const begin = (kind: Gesture['kind'], event: PointerEvent<HTMLElement>) => {
    event.stopPropagation(); // the corner sits inside the box: only the corner moves
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { kind, x: event.clientX, y: event.clientY, start: box };
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    const size = frame.current?.getBoundingClientRect();
    if (!current || !size?.width || !size.height) return;
    const dx = (event.clientX - current.x) / size.width;
    const dy = (event.clientY - current.y) / size.height;
    setBox(current.kind === 'move' ? moveCrop(current.start, dx, dy) : resizeCrop(current.start, dx, dy));
  };

  const end = () => {
    gesture.current = undefined;
  };

  const use = async () => {
    setCropping(true);
    setFailed(false);
    try {
      onUse(await cropPhoto(file, box));
    } catch {
      setFailed(true);
      setCropping(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-center">
      <div ref={frame} className="relative inline-block touch-none overflow-hidden rounded-md bg-black select-none">
        {/* eslint-disable-next-line @next/next/no-img-element -- a preview of a file the person chose on this device, not an asset to optimize */}
        {url && <img src={url} alt="" draggable={false} className="block h-auto max-h-[55dvh] w-auto max-w-full" data-testid="crop-picture" />}
        <div
          className="absolute touch-none cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
          style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }}
          onPointerDown={(event) => begin('move', event)}
          onPointerMove={drag}
          onPointerUp={end}
          onPointerCancel={end}
          data-testid="crop-box"
        >
          <span
            className="absolute -right-3 -bottom-3 size-6 touch-none cursor-nwse-resize rounded-full border-2 border-white bg-primary"
            onPointerDown={(event) => begin('resize', event)}
            data-testid="crop-corner"
          />
        </div>
      </div>
      </div>
      {failed && <p className="text-sm text-destructive" role="alert" data-testid="crop-error">{t('cropError')}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={cropping} onClick={onCancel} data-testid="crop-cancel">{t('cropCancel')}</Button>
        <Button disabled={cropping || !url} onClick={use} data-testid="crop-use">{cropping ? t('reading') : t('cropUse')}</Button>
      </div>
    </div>
  );
}
