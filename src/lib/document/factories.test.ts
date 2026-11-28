import { describe, expect, it } from "vitest";

import { createDocument, createElement, nextZIndex } from "./factories";
import { ELEMENT_TYPES, posterDocumentSchema, posterElementSchema } from "./schema";

describe("createDocument", () => {
  it("creates a valid, empty A4 portrait document", () => {
    const doc = createDocument();
    expect(posterDocumentSchema.parse(doc)).toEqual(doc);
    expect(doc.page).toMatchObject({ size: "A4", width: 595.28, height: 841.89 });
    expect(doc.elements).toEqual([]);
  });
});

describe("createElement", () => {
  const page = { width: 595.28, height: 841.89 };

  it.each(ELEMENT_TYPES)("creates a schema-valid %s element", (type) => {
    const element = createElement(type, page);
    expect(element.type).toBe(type);
    expect(() => posterElementSchema.parse(element)).not.toThrow();
  });

  it("centres the element on the page", () => {
    const el = createElement("shape", page);
    expect(el.x + el.width / 2).toBeCloseTo(page.width / 2, 1);
    expect(el.y + el.height / 2).toBeCloseTo(page.height / 2, 1);
  });

  it("places new elements above existing ones and gives each a unique id", () => {
    const first = createElement("text", page);
    const second = createElement("text", page, [first]);
    expect(second.zIndex).toBe(first.zIndex + 1);
    expect(second.id).not.toBe(first.id);
  });

  it("creates an image placeholder (no asset yet)", () => {
    const el = createElement("image", page);
    expect(el.type === "image" && el.assetId).toBeNull();
  });
});

describe("nextZIndex", () => {
  it("starts at 0 and uses the highest existing zIndex, not the count", () => {
    const page = { width: 100, height: 100 };
    expect(nextZIndex([])).toBe(0);
    const el = { ...createElement("text", page), zIndex: 7 };
    expect(nextZIndex([el])).toBe(8);
  });
});
