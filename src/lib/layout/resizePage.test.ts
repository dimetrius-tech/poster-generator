import { describe, expect, it } from "vitest";

import { createDocument, createElement } from "@/lib/document/factories";
import { posterDocumentSchema, type PosterDocument } from "@/lib/document/schema";

import { resizeDesign } from "./resizePage";

function poster(): PosterDocument {
  const doc = createDocument();
  const label = createElement("label", doc.page);
  const shape = { ...createElement("shape", doc.page, [label]), strokeWidth: 2, cornerRadius: 10 };
  return { ...doc, elements: [{ ...label, x: 100, y: 200 }, shape] };
}

describe("resizeDesign", () => {
  it("A4 → A3 enlarges everything by the same factor (same proportions)", () => {
    const a4 = poster();
    const a3 = resizeDesign(a4, "A3", "portrait");
    const factor = a3.page.width / a4.page.width;
    expect(factor).toBeCloseTo(Math.SQRT2, 2);
    expect(a3.page.height / a4.page.height).toBeCloseTo(factor, 3);

    const [label, shape] = a3.elements;
    // The paper sizes are rounded to points, so the factor is only ≈ √2 (tiny centring offset).
    expect(label?.x).toBeCloseTo(141.42, 1);
    expect(label?.y).toBeCloseTo(282.84, 1);
    expect(label?.type === "label" && label.fontSize).toBeCloseTo(18 * factor, 1);
    expect(label?.type === "label" && label.padding).toBeCloseTo(8 * factor, 1);
    expect(shape?.type === "shape" && shape.strokeWidth).toBeCloseTo(2 * factor, 1);
  });

  it("fits and centres the design when switching to landscape", () => {
    const portrait = poster();
    const landscape = resizeDesign(portrait, "A4", "landscape");
    expect(landscape.page).toMatchObject({
      orientation: "landscape",
      width: 841.89,
      height: 595.28,
    });

    const factor = 595.28 / 841.89; // limited by the new height
    const designWidth = portrait.page.width * factor;
    const offsetX = (841.89 - designWidth) / 2;
    const label = landscape.elements[0]!;
    expect(label.x).toBeCloseTo(100 * factor + offsetX, 1);
    expect(label.y).toBeCloseTo(200 * factor, 1);
  });

  it("keeps rotation and produces a valid document", () => {
    const doc = poster();
    doc.elements[1] = { ...doc.elements[1]!, rotation: 30 };
    const result = resizeDesign(doc, "A5", "landscape");
    expect(result.elements[1]?.rotation).toBe(30);
    expect(posterDocumentSchema.safeParse(result).success).toBe(true);
  });

  it("round-trips A4 → A3 → A4 within rounding", () => {
    const original = poster();
    const back = resizeDesign(resizeDesign(original, "A3", "portrait"), "A4", "portrait");
    back.elements.forEach((el, i) => {
      expect(el.x).toBeCloseTo(original.elements[i]!.x, 0);
      expect(el.width).toBeCloseTo(original.elements[i]!.width, 0);
    });
  });
});
