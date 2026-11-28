import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { TEMPLATES, templatePreviewUrl } from "@/features/templates/catalog";
import { parseDocument } from "@/lib/document/migrations";
import { DOCUMENT_VERSION } from "@/lib/document/schema";
import { assetIdsOf } from "@/lib/storage/drafts";
import { FONT_FAMILIES } from "@/lib/fonts/registry";

import { TEMPLATE_SOURCES } from ".";

const publicFile = (url: string) => path.join(process.cwd(), "public", url);

describe.each(TEMPLATES)("template $id", ({ id }) => {
  const source = TEMPLATE_SOURCES[id];
  const doc = parseDocument(source.document);

  it("is a valid poster at the current document version", () => {
    expect(doc.version).toBe(DOCUMENT_VERSION);
    expect(doc.elements.length).toBeGreaterThan(0);
  });

  it("has a file for every image it uses, and a preview", () => {
    const used = assetIdsOf(doc);
    expect(used.length).toBeGreaterThan(0);
    expect(Object.keys(source.assets).sort()).toEqual([...new Set(used)].sort());
    for (const url of Object.values(source.assets)) {
      expect(url).toMatch(/\.png$/);
      expect(existsSync(publicFile(url)), url).toBe(true);
    }
    expect(existsSync(publicFile(templatePreviewUrl(id)))).toBe(true);
  });

  it("only uses registered fonts", () => {
    for (const el of doc.elements) {
      if ("fontFamily" in el) expect(FONT_FAMILIES).toContain(el.fontFamily);
    }
  });

  it("keeps every element on the page", () => {
    for (const el of doc.elements) {
      expect(el.rotation, el.id).toBe(0);
      expect(el.x, el.id).toBeGreaterThanOrEqual(0);
      expect(el.y, el.id).toBeGreaterThanOrEqual(0);
      expect(el.x + el.width, el.id).toBeLessThanOrEqual(doc.page.width + 0.01);
      expect(el.y + el.height, el.id).toBeLessThanOrEqual(doc.page.height + 0.01);
    }
  });

  it("has unique z-order", () => {
    const z = doc.elements.map((el) => el.zIndex);
    expect(new Set(z).size).toBe(z.length);
  });
});
