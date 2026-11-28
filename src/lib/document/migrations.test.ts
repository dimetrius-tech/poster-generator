import { describe, expect, it } from "vitest";

import { createDocument, createElement } from "./factories";
import { DocumentParseError, parseDocument } from "./migrations";

describe("parseDocument", () => {
  it("accepts a valid current-version document (e.g. after a JSON round trip)", () => {
    const doc = createDocument();
    doc.elements.push(createElement("price", doc.page));
    expect(parseDocument(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it.each([null, "poster", 42, []])("rejects non-object input: %j", (input) => {
    expect(() => parseDocument(input)).toThrow(DocumentParseError);
  });

  it("rejects a missing or invalid version", () => {
    const noVersion: Record<string, unknown> = { ...createDocument() };
    delete noVersion.version;
    expect(() => parseDocument(noVersion)).toThrow(/version/);
    expect(() => parseDocument({ ...createDocument(), version: 0 })).toThrow(/version/);
  });

  it("rejects documents from a newer app version", () => {
    expect(() => parseDocument({ ...createDocument(), version: 99 })).toThrow(/newer version/);
  });

  it("rejects invalid elements", () => {
    const doc = createDocument();
    const bad = { ...createElement("text", doc.page), width: -5 };
    expect(() => parseDocument({ ...doc, elements: [bad] })).toThrow("Poster data is invalid.");
  });

  it("rejects unknown element types", () => {
    const doc = createDocument();
    const bad = { ...createElement("shape", doc.page), type: "video" };
    expect(() => parseDocument({ ...doc, elements: [bad] })).toThrow(DocumentParseError);
  });
});
