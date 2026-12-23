// The paint list's filters, kept in the page URL so a filtered list can be shared and Back restores it.
// Names and values are the API's (GET /api/v1/paints, docs/workflows/explore.md "Filters").

import { MAX_CATEGORY_LENGTH, MAX_SEARCH_LENGTH, PAGE_SIZE } from '../constants';

export const COLOR_FAMILIES = [
  'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Brown', 'White', 'Grey', 'Black',
] as const;
/** The chip for paints that have no color (a clear, metal or auxiliary product): the API's `colorFamily=None`. */
export const NO_COLOR = 'None';
export const COLOR_FILTERS = [...COLOR_FAMILIES, NO_COLOR] as const;
export type ColorFamily = (typeof COLOR_FILTERS)[number];

export const FINISHES = ['Matte', 'Satin', 'Gloss'] as const;
export type Finish = (typeof FINISHES)[number];

export const SORTS = ['default', 'name', 'code', 'color'] as const;
export type Sort = (typeof SORTS)[number];

export type Availability = 'any' | 'available' | 'discontinued';


export interface PaintFilters {
  brandId?: number;
  category?: string;
  q?: string;
  colorFamily?: ColorFamily;
  finish?: Finish;
  availability: Availability;
  owned?: boolean;
  favorite?: boolean;
  /** `newest`, `barcode` and `brand` are not in the menu: only the Admin Paints tab asks for them (its sortable columns), and they are never read from the page URL. */
  sort: Sort | AdminSort;
  /** Turns `sort` round. Admin's column headers only; sent to the API, never put in the page URL. */
  reverse?: boolean;
}

/** The orders only the Admin Paints tab uses. */
export type AdminSort = 'newest' | 'barcode' | 'brand';

export const NO_FILTERS: PaintFilters = { availability: 'any', sort: 'default' };

function positiveInt(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const number = Number(value);
  return number > 0 && Number.isSafeInteger(number) ? number : undefined;
}

function text(value: string | null, max = MAX_SEARCH_LENGTH): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

/** Reads the filters from a URL query; anything unknown or invalid is dropped, so a hand-edited URL never errors. */
export function parseFilters(params: URLSearchParams): PaintFilters {
  const colorFamily = COLOR_FILTERS.find((family) => family.toLowerCase() === params.get('colorFamily')?.toLowerCase());
  const finish = FINISHES.find((value) => value.toLowerCase() === params.get('finish')?.toLowerCase());
  const sort = SORTS.find((value) => value === params.get('sort')) ?? 'default';
  const discontinued = params.get('discontinued');
  const ownedParam = params.get('owned');
  const owned = ownedParam === 'true' ? true : ownedParam === 'false' ? false : undefined;
  const favorite = params.get('favorite') === 'true' ? true : undefined;
  return {
    brandId: positiveInt(params.get('brandId')),
    category: text(params.get('category'), MAX_CATEGORY_LENGTH),
    q: text(params.get('q')),
    colorFamily,
    finish,
    availability: discontinued === 'false' ? 'available' : discontinued === 'true' ? 'discontinued' : 'any',
    owned,
    favorite,
    sort,
  };
}

/**
 * Drops personal filters that do not apply to the current session or collection:
 * signed-out visitors never send `owned` or `favorite` (the API answers 401),
 * Favorites omits `favorite`, and Existences omits `owned`.
 */
export function sanitizeFilters(
  filters: PaintFilters,
  options: { signedIn: boolean; collection?: 'favorites' | 'existences' },
): PaintFilters {
  const dropOwned = !options.signedIn || options.collection === 'existences';
  const dropFavorite = !options.signedIn || options.collection === 'favorites';
  if ((!dropOwned || filters.owned === undefined) && (!dropFavorite || !filters.favorite)) return filters;
  return {
    ...filters,
    owned: dropOwned ? undefined : filters.owned,
    favorite: dropFavorite ? undefined : filters.favorite,
  };
}

/** The URL query for the filters: only what is set, in a stable order. */
export function toSearchParams(filters: PaintFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.brandId) params.set('brandId', String(filters.brandId));
  if (filters.category) params.set('category', filters.category);
  if (filters.q) params.set('q', filters.q);
  if (filters.colorFamily) params.set('colorFamily', filters.colorFamily);
  if (filters.finish) params.set('finish', filters.finish);
  if (filters.availability !== 'any') params.set('discontinued', String(filters.availability === 'discontinued'));
  if (filters.owned !== undefined) params.set('owned', String(filters.owned));
  if (filters.favorite) params.set('favorite', 'true');
  if (filters.sort !== 'default') params.set('sort', filters.sort);
  return params;
}

/** The query parameters GET /paints takes for one page. */
export function toApiParams(filters: PaintFilters, skip: number): Record<string, string | number | boolean> {
  return { ...Object.fromEntries(toSearchParams(filters)), ...(filters.reverse ? { reverse: true } : {}), skip, take: PAGE_SIZE };
}

/** How many filters the user has set, for the "Filters (n)" button. Brand and category are navigation, not filters. */
export function activeFilterCount(filters: PaintFilters): number {
  return [
    filters.q,
    filters.colorFamily,
    filters.finish,
    filters.availability !== 'any' ? 'set' : undefined,
    filters.owned !== undefined ? 'set' : undefined,
    filters.favorite ? 'set' : undefined,
  ].filter(Boolean).length;
}
