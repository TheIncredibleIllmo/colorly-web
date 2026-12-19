const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** The categories whose name contains the typed text, ignoring case and accents; all of them when nothing is typed. */
export function filterCategories<T extends { name: string }>(categories: T[], text: string): T[] {
  const needle = plain(text.trim());
  return needle ? categories.filter((category) => plain(category.name).includes(needle)) : categories;
}
