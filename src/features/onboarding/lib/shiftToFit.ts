/** How far to slide a box along an axis (px) so it stays inside `viewport`, keeping `startMargin` and `endMargin` clear. */
export function shiftToFit(
  start: number,
  end: number,
  viewport: number,
  startMargin: number,
  endMargin: number = startMargin,
): number {
  if (end - start > viewport - startMargin - endMargin) return startMargin - start; // larger than the room: keep its leading edge visible
  if (start < startMargin) return startMargin - start;
  if (end > viewport - endMargin) return viewport - endMargin - end;
  return 0;
}
