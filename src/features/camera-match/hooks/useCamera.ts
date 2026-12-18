import { useEffect, useRef, useState } from 'react';

export type CameraStatus = 'pending' | 'ready' | 'denied' | 'unavailable';

/**
 * Opens the rear camera while the component is on screen and closes it on the way out (the camera light must not stay
 * on). `pending` is the browser's permission prompt; `denied` has no in-app fix, so the screen points at browser settings.
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>('pending');

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reporting the outcome of a browser API call
      setStatus('unavailable');
      return;
    }
    let stream: MediaStream | undefined;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((opened) => {
        if (cancelled) return opened.getTracks().forEach((track) => track.stop());
        stream = opened;
        if (videoRef.current) videoRef.current.srcObject = opened;
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!cancelled) setStatus(error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'unavailable');
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return { videoRef, status };
}
