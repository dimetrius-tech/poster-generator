import { describe, expect, it } from "vitest";

import { createElement } from "./factories";
import type { PosterElement } from "./schema";
import { canReorder, reorder } from "./zOrder";

const page = { width: 500, height: 500 };

/** Three elements a, b, c stacked bottom to top (zIndex 0, 1, 2). */
function stack(): PosterElement[] {
  return ["a", "b", "c"].map((id, zIndex) => ({ ...createElement("shape", page), id, zIndex }));
}

/** Ids from bottom to top. */
const order = (elements: PosterElement[]) =>
  [...elements].sort((x, y) => x.zIndex - y.zIndex).map((el) => el.id);

describe("reorder", () => {
  it.each([
    ["a", "forward", ["b", "a", "c"]],
    ["c", "backward", ["a", "c", "b"]],
    ["a", "front", ["b", "c", "a"]],
    ["c", "back", ["c", "a", "b"]],
  ] as const)("moves %s %s", (id, direction, expected) => {
    expect(order(reorder(stack(), id, direction))).toEqual(expected);
  });

  it("is a no-op at the ends", () => {
    expect(order(reorder(stack(), "c", "forward"))).toEqual(["a", "b", "c"]);
    expect(order(reorder(stack(), "a", "back"))).toEqual(["a", "b", "c"]);
  });

  it("renumbers gaps and duplicates to 0…n-1 and keeps array order", () => {
    const messy = stack().map((el, i) => ({ ...el, zIndex: [5, 5, 40][i]! }));
    const result = reorder(messy, "c", "back");
    expect(result.map((el) => el.id)).toEqual(["a", "b", "c"]);
    expect(result.map((el) => el.zIndex).sort()).toEqual([0, 1, 2]);
  });

  it("keeps unchanged elements as the same objects", () => {
    const before = stack();
    const after = reorder(before, "b", "forward");
    expect(after[0]).toBe(before[0]); // "a" didn't move
  });

  it("ignores unknown ids", () => {
    expect(order(reorder(stack(), "nope", "front"))).toEqual(["a", "b", "c"]);
  });
});

describe("canReorder", () => {
  it("knows the ends of the stack", () => {
    expect(canReorder(stack(), "c", "forward")).toBe(false);
    expect(canReorder(stack(), "c", "back")).toBe(true);
    expect(canReorder(stack(), "a", "backward")).toBe(false);
    expect(canReorder(stack(), "a", "front")).toBe(true);
  });
});
