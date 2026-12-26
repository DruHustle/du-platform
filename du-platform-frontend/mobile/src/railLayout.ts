/** Same card size as the website: most of the row, so the next card shows at the edge. */
export function railWidth(row: number) {
  return Math.round(Math.min(row * 0.84, 384));
}

/** The card nearest the left edge. The last card cannot always reach that edge, so the end of the row counts as the last. */
export function railPosition(offset: number, step: number, count: number, furthest: number) {
  if (count < 1 || step <= 0) return 0;
  if (furthest > 0 && offset >= furthest - 2) return count - 1;
  return Math.min(count - 1, Math.max(0, Math.round(offset / step)));
}
