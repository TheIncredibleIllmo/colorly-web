import { useCallback, useEffect, useRef, useState } from 'react';

/** `idle`: the camera has not been asked for yet (see `autoStart`). */
export type CameraStatus = 'idle' | 'pending' | 'ready' | 'denied' | 'unavailable';

/** How long the camera stays open after the last screen using it goes away, so switching tabs does not ask again. */
export const CAMERA_GRACE_MS = 8000;

// One camera stream shared by the screens that use it (Measure, Scan barcode, Read code). A phone browser asks for
// permission on every getUserMedia call, so closing and reopening the camera on a tab switch meant a new prompt each time.
type Lease = { stream: Promise<MediaStream>; users: number; timer?: ReturnType<typeof setTimeout> };
let shared: Lease | undefined;

function stop(lease: Lease) {
  if (shared === lease) shared = undefined;
  lease.stream.then((stream) => stream.getTracks().forEach((track) => track.stop())).catch(() => undefined);
}

function acquire(): Promise<MediaStream> {
  if (shared) {
    clearTimeout(shared.timer);
    shared.timer = undefined;
    shared.users += 1;
    return shared.stream;
  }
  const lease: Lease = {
    stream: navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }),
    users: 1,
  };
  shared = lease;
  lease.stream.catch(() => { if (shared === lease) shared = undefined; }); // a refused camera is not kept, so Try again asks again
  return lease.stream;
}

function release() {
  const lease = shared;
  if (!lease) return;
  lease.users -= 1;
  if (lease.users <= 0) lease.timer = setTimeout(() => stop(lease), CAMERA_GRACE_MS);
}

/** Closes the shared camera at once; used when the page is hidden, because the camera light must not stay on. */
export function closeCameraNow() {
  if (!shared) return;
  clearTimeout(shared.timer);
  stop(shared);
}

/**
 * Opens the rear camera while the component is on screen and closes it shortly after it leaves (the camera light must not
 * stay on). `pending` is the browser's permission prompt; `denied` can be asked again with `retry`, but only the browser's
 * site settings can undo a "Don't allow" the browser remembers.
 *
 * With `autoStart: false` nothing is asked on mount: the camera opens when `start` is called, from a tap. A refreshed page
 * then does not raise the permission prompt on its own.
 */
export function useCamera({ autoStart = true }: { autoStart?: boolean } = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(autoStart);
  const [status, setStatus] = useState<CameraStatus>(autoStart ? 'pending' : 'idle');
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setStatus('pending');
    setAttempt((count) => count + 1);
  }, []);

  const start = useCallback(() => {
    setStarted(true);
    retry();
  }, [retry]);

  useEffect(() => {
    if (!started) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reporting the outcome of a browser API call
      setStatus('unavailable');
      return;
    }
    let cancelled = false;
    acquire()
      .then((opened) => {
        if (cancelled) return;
        if (videoRef.current) videoRef.current.srcObject = opened;
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!cancelled) setStatus(error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'unavailable');
      });
    return () => {
      cancelled = true;
      release();
    };
  }, [started, attempt]);

  useEffect(() => {
    window.addEventListener('pagehide', closeCameraNow);
    return () => window.removeEventListener('pagehide', closeCameraNow);
  }, []);

  return { videoRef, status, retry, start };
}
