import { describe, expect, it } from "vitest";

import { createElement } from "./factories";
import {
  applyTransform,
  MIN_ELEMENT_SIZE,
  MIN_FONT_SIZE,
  normalizeRotation,
  transformElement,
} from "./transform";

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

describe("transformElement", () => {
  const page = { width: 595.28, height: 841.89 };
  const move = { x: 1, y: 2, rotation: 0, scaleX: 1, scaleY: 1 };

  it("resizes text horizontally and keeps its measured height", () => {
    const text = createElement("text", page);
    const patch = transformElement(text, { ...move, scaleX: 0.5, scaleY: 3 });
    expect(patch.width).toBe(text.width * 0.5);
    expect(patch.height).toBe(text.height);
    expect(patch.fontSize).toBeUndefined();
  });

  it("scales a price's font size instead of stretching it", () => {
    const price = createElement("price", page);
    const patch = transformElement(price, { ...move, scaleX: 2, scaleY: 2 });
    expect(patch.fontSize).toBe(price.type === "price" ? price.fontSize * 2 : NaN);
  });

  it("clamps the price font size", () => {
    const price = createElement("price", page);
    expect(transformElement(price, { ...move, scaleX: 0, scaleY: 0 }).fontSize).toBe(MIN_FONT_SIZE);
  });

  it("resizes shapes freely", () => {
    const shape = createElement("shape", page);
    const patch = transformElement(shape, { ...move, scaleX: 2, scaleY: 0.5 });
    expect(patch).toMatchObject({ width: shape.width * 2, height: shape.height * 0.5 });
  });
});
