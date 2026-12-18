import { useSyncExternalStore } from 'react';
import { PHONE_MEDIA_QUERY } from '../constants';

const subscribe = (notify: () => void) => {
  const query = window.matchMedia(PHONE_MEDIA_QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};

/** Whether the device is phone-class (touch first), so it gets the live capture screen; `undefined` while the server renders. */
export function useIsPhone(): boolean | undefined {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_MEDIA_QUERY).matches, () => undefined);
}
