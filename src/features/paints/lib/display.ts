import { BRAND_INITIALS_MAX } from '../constants';

/** The paint's name in the reader's language: Spanish when the catalog has one, otherwise the English name. */
export function paintName(paint: { name: string; nameEs?: string | null }, locale: string): string {
  return locale === 'es' && paint.nameEs ? paint.nameEs : paint.name;
}

/** "Vallejo · Model Color · 70.951", leaving out what the paint does not have. */
export function paintSubtitle(paint: { brand: string; category?: string | null; brandCode?: string | null }): string {
  return [paint.brand, paint.category, paint.brandCode].filter(Boolean).join(' · ');
}

/**
 * Up to three uppercase letters representing a brand when it has no logo:
 * - Multiple words: the first letter of each word ("Green Stuff World" → "GSW", "Monument Hobbies" → "MH").
 * - Single word: the first up to three letters ("Vallejo" → "VAL", "AK" → "AK").
 */
export function brandInitials(name: string): string {
  const words = name.trim().split(/[\s\-_/]+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) {
    return Array.from(words[0]).slice(0, BRAND_INITIALS_MAX).join('').toUpperCase();
  }
  return words
    .slice(0, BRAND_INITIALS_MAX)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
}
