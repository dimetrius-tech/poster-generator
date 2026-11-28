import { describe, expect, it } from "vitest";

import { duplicate, DUPLICATE_OFFSET } from "./duplicate";
import { createElement } from "./factories";

describe("duplicate", () => {
  it("copies with a new id, an offset, and on top of the stack", () => {
    const page = { width: 500, height: 500 };
    const a = createElement("label", page);
    const b = createElement("shape", page, [a]);
    const copy = duplicate(a, [a, b]);

    expect(copy.id).not.toBe(a.id);
    expect(copy.x).toBe(a.x + DUPLICATE_OFFSET);
    expect(copy.y).toBe(a.y + DUPLICATE_OFFSET);
    expect(copy.zIndex).toBe(b.zIndex + 1);
    expect({ ...copy, id: a.id, x: a.x, y: a.y, zIndex: a.zIndex }).toEqual(a);
  });
});
