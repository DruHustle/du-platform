export type BubblePosition = { x: number; y: number };
type Size = { width: number; height: number };

export function bubbleIsVisible(
  { x, y }: BubblePosition,
  bubble: Size,
  viewport: Size
) {
  return (
    x >= 0 &&
    y >= 0 &&
    x + bubble.width <= viewport.width &&
    y + bubble.height <= viewport.height
  );
}

/** A saved position can come from a larger window. Bring the button back into
 * view unless the visitor tucked it behind an edge on purpose. */
export function restoreBubblePosition(
  saved: unknown,
  bubble: Size,
  viewport: Size
): BubblePosition | null {
  const value = saved as { x?: unknown; y?: unknown; hidden?: unknown } | null;
  if (typeof value?.x !== "number" || typeof value.y !== "number") return null;
  if (value.hidden === true) return { x: value.x, y: value.y };
  return {
    x: Math.max(0, Math.min(value.x, viewport.width - bubble.width)),
    y: Math.max(0, Math.min(value.y, viewport.height - bubble.height)),
  };
}
