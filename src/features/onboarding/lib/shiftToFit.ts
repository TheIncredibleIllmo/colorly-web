/** How far to slide a box sideways (px, positive is right) so that it sits inside a viewport `viewport` wide, `margin` from each edge. */
export function shiftToFit(left: number, right: number, viewport: number, margin: number): number {
  if (right - left > viewport - 2 * margin) return margin - left; // wider than the room: keep its left edge visible
  if (left < margin) return margin - left;
  if (right > viewport - margin) return viewport - margin - right;
  return 0;
}
