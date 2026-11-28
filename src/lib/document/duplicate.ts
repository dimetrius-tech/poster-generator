import { nextZIndex } from "./factories";
import { newId } from "./newId";
import type { PosterElement } from "./schema";

/** How far a copy is moved from the original, so it's visible, in points. */
export const DUPLICATE_OFFSET = 16;

/** A copy of `element` with a new id, slightly offset, and stacked on top of everything. */
export function duplicate(
  element: PosterElement,
  existing: readonly PosterElement[],
): PosterElement {
  return {
    ...element,
    id: newId(),
    x: element.x + DUPLICATE_OFFSET,
    y: element.y + DUPLICATE_OFFSET,
    zIndex: nextZIndex(existing),
  };
}
