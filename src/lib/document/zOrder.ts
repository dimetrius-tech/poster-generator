import type { PosterElement } from "./schema";

export type ReorderDirection = "forward" | "backward" | "front" | "back";

/**
 * Moves one element in the stacking order and renumbers every zIndex to 0…n-1,
 * so gaps and duplicates from older documents disappear. Array order is unchanged;
 * only zIndex values change. Returns the input unchanged if the move is a no-op.
 */
export function reorder(
  elements: readonly PosterElement[],
  id: string,
  direction: ReorderDirection,
): PosterElement[] {
  const stack = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const from = stack.findIndex((el) => el.id === id);
  if (from === -1) return [...elements];

  const last = stack.length - 1;
  const to = {
    forward: Math.min(last, from + 1),
    backward: Math.max(0, from - 1),
    front: last,
    back: 0,
  }[direction];

  const [moved] = stack.splice(from, 1);
  stack.splice(to, 0, moved!);
  const zIndexById = new Map(stack.map((el, index) => [el.id, index]));

  return elements.map((el) => {
    const zIndex = zIndexById.get(el.id)!;
    return el.zIndex === zIndex ? el : { ...el, zIndex };
  });
}

/** Can this element move in `direction`? Used to disable arrange buttons. */
export function canReorder(
  elements: readonly PosterElement[],
  id: string,
  direction: ReorderDirection,
): boolean {
  const stack = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const index = stack.findIndex((el) => el.id === id);
  if (index === -1) return false;
  return direction === "forward" || direction === "front" ? index < stack.length - 1 : index > 0;
}
