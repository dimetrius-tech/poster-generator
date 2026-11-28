import { describe, expect, it } from "vitest";

import { elementBounds } from "./bounds";

const el = { x: 100, y: 50, width: 200, height: 100, rotation: 0 };

describe("elementBounds", () => {
  it("is the element itself when not rotated", () => {
    expect(elementBounds(el)).toEqual({ x: 100, y: 50, width: 200, height: 100 });
  });

  it("rotates around the top-left corner", () => {
    // 90° clockwise: the box swings down-left of (x, y).
    const box = elementBounds({ ...el, rotation: 90 });
    expect(box.x).toBeCloseTo(0);
    expect(box.y).toBeCloseTo(50);
    expect(box.width).toBeCloseTo(100);
    expect(box.height).toBeCloseTo(200);
  });

  it("grows for diagonal rotations", () => {
    const box = elementBounds({ ...el, width: 100, rotation: 45 });
    expect(box.width).toBeCloseTo(Math.SQRT2 * 100);
    expect(box.height).toBeCloseTo(Math.SQRT2 * 100);
  });

  it("treats full turns as unrotated", () => {
    expect(elementBounds({ ...el, rotation: 360 })).toEqual(elementBounds(el));
  });
});
