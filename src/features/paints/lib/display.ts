/** The paint's name in the reader's language: Spanish when the catalog has one, otherwise the English name. */
export function paintName(paint: { name: string; nameEs?: string | null }, locale: string): string {
  return locale === 'es' && paint.nameEs ? paint.nameEs : paint.name;
}

/** "Vallejo · Model Color · 70.951", leaving out what the paint does not have. */
export function paintSubtitle(paint: { brand: string; category?: string | null; brandCode?: string | null }): string {
  return [paint.brand, paint.category, paint.brandCode].filter(Boolean).join(' · ');
}
