import { describe, expect, it } from 'vitest';
import { editDistance, filterByTypo, matchScore, typosAllowed } from './fuzzy';

describe('editDistance', () => {
  it('counts a missing, an extra and a wrong letter as one edit', () => {
    expect(editDistance('mnument', 'monument')).toBe(1);
    expect(editDistance('monumennt', 'monument')).toBe(1);
    expect(editDistance('monimant', 'monument')).toBe(2);
  });
  it('counts two swapped neighbours as one edit', () => expect(editDistance('vlalejo', 'vallejo')).toBe(1));
  it('is 0 for the same text', () => expect(editDistance('ak', 'ak')).toBe(0));
});

describe('typosAllowed', () => {
  it.each([[2, 0], [3, 1], [5, 1], [6, 2], [12, 2]])('%i letters allow %i', (length, allowed) => expect(typosAllowed(length)).toBe(allowed));
});

describe('matchScore', () => {
  it('ranks the start of the text above the middle, and both above a typo', () => {
    expect(matchScore('mon', 'Monument')).toBe(0);
    expect(matchScore('ment', 'Monument')).toBe(1);
    expect(matchScore('mnument', 'Monument')).toBe(3);
  });
  it('ignores case and accents', () => expect(matchScore('PINTURA', 'pintura')).toBe(0));
  it('finds a word of a longer name with a typo', () => expect(matchScore('stuf', 'Green Stuff World')).not.toBeNull());
  it('finds the start of a word with a typo', () => expect(matchScore('monmu', 'Monument')).not.toBeNull());
  it('does not match something unrelated', () => expect(matchScore('zzz', 'Vallejo')).toBeNull());
  it('does not let a two-letter query make mistakes', () => expect(matchScore('xk', 'AK')).toBeNull());
});

describe('filterByTypo', () => {
  const brands = ['Vallejo', 'AK', 'Monument', 'Citadel', 'Green Stuff World'];

  it('finds a brand typed with a missing letter', () => expect(filterByTypo(brands, 'Mnument', (b) => b)).toEqual(['Monument']));
  it('finds a brand typed with swapped letters', () => expect(filterByTypo(brands, 'vlalejo', (b) => b)).toEqual(['Vallejo']));
  it('lists every brand for a blank query', () => expect(filterByTypo(brands, '  ', (b) => b)).toEqual(brands));
  it('puts the best match first', () => expect(filterByTypo(['Gold Edge', 'Bold'], 'gold', (b) => b)[0]).toBe('Gold Edge'));
  it('finds nothing for gibberish', () => expect(filterByTypo(brands, 'qqqq', (b) => b)).toEqual([]));
  it('normalizes accents in the query', () => expect(filterByTypo(['Pintura'], 'píntura', (b) => b)).toEqual(['Pintura']));
});
