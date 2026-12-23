import { describe, expect, it } from 'vitest';
import { activeFilterCount, NO_FILTERS, parseFilters, sanitizeFilters, toApiParams, toSearchParams } from './paintFilters';

const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe('parseFilters', () => {
  it('reads every filter from the URL', () => {
    expect(parse('brandId=3&category=Model%20Color&q=white&colorFamily=blue&finish=satin&discontinued=false&owned=true&favorite=true&sort=color')).toEqual({
      brandId: 3,
      category: 'Model Color',
      q: 'white',
      colorFamily: 'Blue',
      finish: 'Satin',
      availability: 'available',
      owned: true,
      favorite: true,
      sort: 'color',
    });
  });

  it('reads the no-color chip, and sends it to the API as None', () => {
    const filters = parse('colorFamily=none');
    expect(filters.colorFamily).toBe('None');
    expect(toApiParams(filters, 0)).toMatchObject({ colorFamily: 'None' });
    expect(activeFilterCount(filters)).toBe(1);
  });

  it('has no filters for an empty URL', () => {
    expect(parse('')).toEqual({
      ...NO_FILTERS,
      brandId: undefined,
      category: undefined,
      q: undefined,
      colorFamily: undefined,
      finish: undefined,
      owned: undefined,
      favorite: undefined,
    });
  });

  it.each(['brandId=0', 'brandId=-1', 'brandId=abc', 'brandId=1.5', 'brandId=99999999999999999999'])(
    'drops an invalid brand id (%s)',
    (query) => expect(parse(query).brandId).toBeUndefined(),
  );

  it('reads the code sort', () => {
    expect(parse('sort=code').sort).toBe('code');
  });

  it('drops an unknown color family, finish, owned, favorite or sort', () => {
    const filters = parse('colorFamily=Teal&finish=Metallic&owned=maybe&favorite=false&sort=price');
    expect(filters.colorFamily).toBeUndefined();
    expect(filters.finish).toBeUndefined();
    expect(filters.owned).toBeUndefined();
    expect(filters.favorite).toBeUndefined();
    expect(filters.sort).toBe('default');
  });

  it('reads owned=false', () => {
    expect(parse('owned=false').owned).toBe(false);
  });

  it('trims the search and cuts it at the API limit of 64 characters', () => {
    expect(parse(`q=${'a'.repeat(70)}`).q).toHaveLength(64);
    expect(parse('q=%20%20').q).toBeUndefined();
  });

  it('reads availability from discontinued', () => {
    expect(parse('discontinued=true').availability).toBe('discontinued');
    expect(parse('discontinued=maybe').availability).toBe('any');
  });
});

describe('toSearchParams', () => {
  it('writes only what is set, and reads back the same filters', () => {
    const filters = parse('category=Inks&brandId=1&colorFamily=Red&finish=Gloss&discontinued=true&owned=false&favorite=true&sort=name&q=dark');
    expect(toSearchParams(filters).toString()).toBe('brandId=1&category=Inks&q=dark&colorFamily=Red&finish=Gloss&discontinued=true&owned=false&favorite=true&sort=name');
    expect(parseFilters(toSearchParams(filters))).toEqual(filters);
  });

  it('writes nothing for the defaults', () => {
    expect(toSearchParams(NO_FILTERS).toString()).toBe('');
  });
});

describe('toApiParams', () => {
  it('adds the page window of 20', () => {
    expect(toApiParams(parse('brandId=2'), 40)).toEqual({ brandId: '2', skip: 40, take: 20 });
  });
});

describe('activeFilterCount', () => {
  it('counts search, color, finish, availability, owned and favorites, but not brand or category', () => {
    expect(activeFilterCount(parse('brandId=1&category=Inks'))).toBe(0);
    expect(activeFilterCount(parse('q=x&colorFamily=Red&finish=Matte&discontinued=false&owned=true&favorite=true'))).toBe(6);
  });
});

describe('sanitizeFilters', () => {
  it('drops owned and favorite when signed out', () => {
    const filters = parse('finish=Matte&owned=true&favorite=true');
    const sanitized = sanitizeFilters(filters, { signedIn: false });
    expect(sanitized.finish).toBe('Matte');
    expect(sanitized.owned).toBeUndefined();
    expect(sanitized.favorite).toBeUndefined();
  });

  it('drops favorite on Favorites and owned on Existences', () => {
    const filters = parse('owned=false&favorite=true');
    expect(sanitizeFilters(filters, { signedIn: true, collection: 'favorites' })).toMatchObject({ owned: false, favorite: undefined });
    expect(sanitizeFilters(filters, { signedIn: true, collection: 'existences' })).toMatchObject({ owned: undefined, favorite: true });
  });
});

describe('the newest sort', () => {
  it('is never read from the URL (only the Admin Paints tab asks for it)', () => {
    expect(parse('sort=newest').sort).toBe('default');
  });

  it('is sent to the API when asked for', () => {
    expect(toApiParams({ ...NO_FILTERS, sort: 'newest' }, 0)).toMatchObject({ sort: 'newest' });
    expect(toApiParams({ ...NO_FILTERS, sort: 'barcode', reverse: true }, 0)).toMatchObject({ sort: 'barcode', reverse: true });
    expect(toApiParams({ ...NO_FILTERS, sort: 'name' }, 0)).not.toHaveProperty('reverse');
    expect(toSearchParams({ ...NO_FILTERS, sort: 'name', reverse: true }).has('reverse')).toBe(false); // never in the page URL
  });
});
