import { getPathname } from './navigation';
import type { Locale } from './routing';

/**
 * The address of a page in another language, with its query string: `/es/explore/paints?brandId=1`. The two places that
 * change the language open it with a full page load (`window.location.replace`), not the router: a client navigation
 * to another `[locale]` makes React render the root layout's inline theme script again in the browser, and it warns
 * "Encountered a script tag while rendering React component". The language switch remounts the whole layout anyway,
 * so a page load costs no state.
 */
export function localizedHref(pathname: string, search: string, locale: Locale): string {
  const path = getPathname({ href: pathname, locale });
  const query = search.replace(/^\?/, '');
  return query ? `${path}?${query}` : path;
}
