import { describe, expect, it } from "vitest";

import { applyTransform, MIN_ELEMENT_SIZE, normalizeRotation } from "./transform";

const element = { width: 200, height: 100 };

describe("applyTransform", () => {
  it("keeps size when only moved (scale 1)", () => {
    expect(applyTransform(element, { x: 10, y: 20, rotation: 0, scaleX: 1, scaleY: 1 })).toEqual({
      x: 10,
      y: 20,
      width: 200,
      height: 100,
      rotation: 0,
    });
  });

  it("folds scale into width and height", () => {
    const patch = applyTransform(element, { x: 0, y: 0, rotation: 0, scaleX: 1.5, scaleY: 0.5 });
    expect(patch.width).toBe(300);
    expect(patch.height).toBe(50);
  });

  it("treats a flipped (negative) scale as its size", () => {
    const patch = applyTransform(element, { x: 0, y: 0, rotation: 0, scaleX: -1, scaleY: 1 });
    expect(patch.width).toBe(200);
  });

  it("never shrinks below the minimum size", () => {
    const patch = applyTransform(element, { x: 0, y: 0, rotation: 0, scaleX: 0.001, scaleY: 0 });
    expect(patch.width).toBe(MIN_ELEMENT_SIZE);
    expect(patch.height).toBe(MIN_ELEMENT_SIZE);
  });

  it("normalizes rotation", () => {
    const patch = applyTransform(element, { x: 0, y: 0, rotation: 370, scaleX: 1, scaleY: 1 });
    expect(patch.rotation).toBe(10);
  });
});

describe("normalizeRotation", () => {
  it.each([
    [0, 0],
    [90, 90],
    [180, 180],
    [-180, 180],
    [270, -90],
    [-270, 90],
    [720, 0],
  ])("%d° → %d°", (input, expected) => {
    expect(normalizeRotation(input)).toBe(expected);
  });
});
