/** Lower case, accents and edge spaces removed, so "Pintura" and " pintura " compare equal. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** The fewest single-letter edits (a letter added, dropped, changed, or two neighbours swapped) that turn `a` into `b`. */
export function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** How many mistakes a word of this length may have: none under 3 letters, one up to 5, two from 6 (the search engine allows the same). */
export function typosAllowed(length: number): number {
  return length < 3 ? 0 : length <= 5 ? 1 : 2;
}

/**
 * How well `query` matches `text`, 0 being the best, or null for no match. A text that contains the query matches (best
 * at its start); otherwise the query may be a word of the text, or the start of one, with a typo or two.
 */
export function matchScore(query: string, text: string): number | null {
  const q = normalize(query);
  const t = normalize(text);
  if (!q) return 0;
  if (t.startsWith(q)) return 0;
  if (t.includes(q)) return 1;

  const allowed = typosAllowed(q.length);
  let best = Infinity;
  for (const word of t.split(/[^\p{L}\p{N}]+/u).filter(Boolean)) {
    best = Math.min(best, editDistance(q, word), editDistance(q, word.slice(0, q.length)));
  }
  return best <= allowed ? 2 + best : null;
}

/** The items whose text matches `query`, best match first (a stable order among equals). Blank query: all of them. */
export function filterByTypo<T>(items: readonly T[], query: string, textOf: (item: T) => string): T[] {
  if (!normalize(query)) return [...items];
  return items
    .map((item, index) => ({ item, index, score: matchScore(query, textOf(item)) }))
    .filter((entry): entry is { item: T; index: number; score: number } => entry.score !== null)
    .sort((x, y) => x.score - y.score || x.index - y.index)
    .map((entry) => entry.item);
}
