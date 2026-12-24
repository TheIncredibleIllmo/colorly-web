const HUNDREDTHS_TOTAL = 100;

/**
 * Turns integer drop counts into two-decimal ratios that add up to exactly 1.00 (Largest Remainder method).
 * Guarantees every entry is at least 0.01 so the result always passes recipe validation.
 */
export function partsToRatios(parts: readonly number[]): number[] {
  if (parts.length === 0) return [];
  const total = parts.reduce((sum, count) => sum + count, 0);
  if (total <= 0) return [];

  const exact = parts.map((count) => (count / total) * HUNDREDTHS_TOTAL);
  const hundredths = exact.map((value) => Math.max(1, Math.floor(value)));
  let remaining = HUNDREDTHS_TOTAL - hundredths.reduce((sum, value) => sum + value, 0);

  if (remaining > 0) {
    const order = exact
      .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
      .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (let i = 0; i < remaining; i += 1) {
      hundredths[order[i % order.length].index] += 1;
    }
  } else if (remaining < 0) {
    // Only happens when clamping tiny shares to 0.01 pushes the sum slightly above 1.00.
    while (remaining < 0) {
      let largestIndex = -1;
      for (let i = 0; i < hundredths.length; i += 1) {
        if (hundredths[i] > 1 && (largestIndex === -1 || hundredths[i] > hundredths[largestIndex])) {
          largestIndex = i;
        }
      }
      if (largestIndex === -1) break;
      hundredths[largestIndex] -= 1;
      remaining += 1;
    }
  }

  return hundredths.map((value) => value / HUNDREDTHS_TOTAL);
}

/** Pairs each mix paint with its rounded two-decimal ratio for `recipeNewWithMixRoute`. */
export function toRecipeMixIngredients(
  paints: readonly { paintId: number; parts: number }[],
): { paintId: number; ratio: number }[] {
  const ratios = partsToRatios(paints.map((paint) => paint.parts));
  return paints.map((paint, index) => ({ paintId: paint.paintId, ratio: ratios[index] }));
}
