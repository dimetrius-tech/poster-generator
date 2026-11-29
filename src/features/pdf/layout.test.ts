import Konva from "konva";
import { describe, expect, it } from "vitest";

import { createElement } from "@/lib/document/factories";

import {
  clampRadius,
  pdfBox,
  placePoint,
  printableElements,
  strikeLine,
  textOffsetY,
} from "./layout";

const page = { width: 595.28, height: 841.89 };

describe("pdfBox", () => {
  it("places the element at its page position, in points", () => {
    const el = { x: 10, y: 20, width: 100, height: 50, rotation: 0 };
    expect(pdfBox(el)).toEqual({
      position: "absolute",
      left: 10,
      top: 20,
      width: 100,
      height: 50,
    });
    expect(pdfBox(el, { fixedHeight: false })).not.toHaveProperty("height");
  });

  it("rotates clockwise around the top-left corner, like Konva", () => {
    expect(pdfBox({ x: 10, y: 20, width: 100, height: 50, rotation: 30 })).toMatchObject({
      transform: "rotate(30deg)",
      transformOrigin: "0 0",
    });
  });
});

describe("placePoint (the rotation the PDF box uses) matches Konva", () => {
  it.each([0, 90, 180, -45, 30, 271.5])("at %s°", (rotation) => {
    const el = { x: 120, y: 80, width: 200, height: 60, rotation };
    // What Konva does for a node with x, y and rotation (Node._getTransform), without
    // needing a canvas: translate to (x, y), then rotate.
    const konvaTransform = new Konva.Transform()
      .translate(el.x, el.y)
      .rotate((rotation * Math.PI) / 180);
    const corners = [
      { x: 0, y: 0 },
      { x: el.width, y: 0 },
      { x: el.width, y: el.height },
      { x: 0, y: el.height },
    ];
    for (const corner of corners) {
      const konva = konvaTransform.point(corner);
      const ours = placePoint(el, corner);
      expect(ours.x).toBeCloseTo(konva.x, 6);
      expect(ours.y).toBeCloseTo(konva.y, 6);
    }
  });

  it("turns the box's right edge downwards for positive angles (clockwise, y down)", () => {
    const p = placePoint({ x: 0, y: 0, rotation: 90 }, { x: 100, y: 0 });
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(100);
  });
});

describe("printableElements", () => {
  it("leaves hidden elements out and sorts bottom to top", () => {
    const a = { ...createElement("shape", page), id: "a", zIndex: 2 };
    const b = { ...createElement("text", page), id: "b", zIndex: 0 };
    const c = { ...createElement("label", page), id: "c", zIndex: 1, hidden: true };
    const d = { ...createElement("price", page), id: "d", zIndex: 5 };
    const input = [a, b, c, d];
    expect(printableElements(input).map((el) => el.id)).toEqual(["b", "a", "d"]);
    expect(input.map((el) => el.id)).toEqual(["a", "b", "c", "d"]); // input unchanged
  });
});

describe("clampRadius", () => {
  it("keeps corner radii within half the shorter side", () => {
    expect(clampRadius(10, 100, 50)).toBe(10);
    expect(clampRadius(80, 100, 50)).toBe(25);
    expect(clampRadius(-3, 100, 50)).toBe(0);
  });
});

describe("textOffsetY", () => {
  // Inter: ascent + descent = 2478 / 2048 em ≈ 1.21 em.
  it("is about zero when the line height equals the font's ascent + descent", () => {
    expect(textOffsetY("Inter", 40, 2478 / 2048)).toBeCloseTo(0, 10);
  });

  it("moves text up for tight lines and down for loose ones, by half the difference", () => {
    // Oswald: 1.482 em. Line height 1 → (1 − 1.482) / 2 × 30 pt.
    expect(textOffsetY("Oswald", 30, 1)).toBeCloseTo(-7.23, 2);
    expect(textOffsetY("Playfair Display", 40, 1.6)).toBeCloseTo(((1.6 - 1.333) / 2) * 40, 6);
  });

  it("falls back to the default font for unknown families", () => {
    expect(textOffsetY("Comic Sans", 20, 1.2)).toBe(textOffsetY("Inter", 20, 1.2));
  });
});

describe("strikeLine", () => {
  it("follows Konva: round(size / 4) above the baseline, size / 15 thick", () => {
    // Inter 30 pt at line height 1.2: baseline = 18 + (1984 − 494) / 2048 × 15 ≈ 28.91.
    const line = strikeLine({ fontFamily: "Inter", fontSize: 30, lineHeight: 1.2, width: 120 });
    const baseline = 18 + ((1984 - 494) / 2048) * 15;
    expect(line.height).toBeCloseTo(2);
    expect(line.top + line.height / 2).toBeCloseTo(baseline - 8, 6);
    expect(line).toMatchObject({ left: 0, width: 120 });
  });
});
