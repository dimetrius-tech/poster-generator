import { describe, expect, it } from "vitest";

import { alignToPage } from "./align";
import { elementBounds } from "./bounds";

const page = { width: 600, height: 800 };
const el = { x: 37, y: 91, width: 200, height: 100, rotation: 0 };

describe("alignToPage", () => {
  it.each([
    ["left", { x: 0, y: 91 }],
    ["hcenter", { x: 200, y: 91 }],
    ["right", { x: 400, y: 91 }],
    ["top", { x: 37, y: 0 }],
    ["vcenter", { x: 37, y: 350 }],
    ["bottom", { x: 37, y: 700 }],
  ] as const)("%s", (alignment, expected) => {
    expect(alignToPage(el, page, alignment)).toEqual(expected);
  });

  it("aligns the visible box of a rotated element", () => {
    const rotated = { ...el, rotation: 90 };
    const left = { ...rotated, ...alignToPage(rotated, page, "left") };
    expect(elementBounds(left).x).toBeCloseTo(0);
    const centred = { ...rotated, ...alignToPage(rotated, page, "hcenter") };
    const box = elementBounds(centred);
    expect(box.x + box.width / 2).toBeCloseTo(page.width / 2, 1);
  });
});
