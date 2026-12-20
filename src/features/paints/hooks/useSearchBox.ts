import { useEffect, useRef, useState } from 'react';
import { SEARCH_DELAY_MS } from '../constants';
import { useDebouncedValue } from './useDebouncedValue';

/**
 * A search box whose text lives in the page's URL (`urlQ`). The box answers at once; the URL follows once typing pauses
 * (`commit`). A slow answer must never rewrite what is being typed: while the URL lags, it passes through the values this
 * box committed itself (an old one arrives after the person has typed more), and those are ignored. A change that is not
 * one of ours (Clear all, Back, a shared link) does replace the text.
 */
export function useSearchBox(urlQ: string | undefined, commit: (q: string | undefined) => void) {
  const [text, setText] = useState(urlQ ?? '');
  const typed = useDebouncedValue(text.trim() || undefined, SEARCH_DELAY_MS);
  const committed = useRef<(string | undefined)[]>([]); // what this box wrote to the URL and has not seen come back
  const latest = useRef(urlQ);

  useEffect(() => {
    if (typed === latest.current) return;
    committed.current.push(typed);
    commit(typed);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the typing pauses, not when `commit` is a new function
  }, [typed]);

  useEffect(() => {
    if (urlQ === latest.current) return;
    latest.current = urlQ;
    const mine = committed.current.indexOf(urlQ);
    if (mine >= 0) {
      committed.current.splice(0, mine + 1); // this one, and the older ones that will never come
      return;
    }
    committed.current = [];
    // the URL changed from outside: the box follows it
    setText(urlQ ?? '');
  }, [urlQ]);

  return [text, setText] as const;
}
