import { describe, expect, it } from "vitest";

import { PAGE_SIZES, getPageDimensions } from "./pageSizes";
import { createDocument } from "./factories";
import { posterDocumentSchema, pageSizeIdSchema } from "./schema";

describe("page sizes", () => {
  it("swaps width and height for landscape", () => {
    expect(getPageDimensions("A4", "landscape")).toEqual({ width: 841.89, height: 595.28 });
  });

  it.each(pageSizeIdSchema.options)("the schema accepts %s in both orientations", (size) => {
    for (const orientation of ["portrait", "landscape"] as const) {
      const page = {
        ...createDocument().page,
        size,
        orientation,
        ...getPageDimensions(size, orientation),
      };
      expect(posterDocumentSchema.safeParse({ ...createDocument(), page }).success).toBe(true);
    }
    expect(PAGE_SIZES[size]).toBeDefined();
  });
});
