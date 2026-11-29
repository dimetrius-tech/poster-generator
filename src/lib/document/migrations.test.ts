import { describe, expect, it } from "vitest";

import { createDocument, createElement } from "./factories";
import { DocumentParseError, parseDocument } from "./migrations";
import { DOCUMENT_VERSION } from "./schema";

/** A poster as the v1 app saved it (before prices had `strikethrough`). */
const V1_DOCUMENT = {
  version: 1,
  id: "doc-v1",
  name: "Summer sale",
  page: {
    size: "A4",
    orientation: "portrait",
    width: 595.28,
    height: 841.89,
    background: "#ffffff",
  },
  elements: [
    {
      id: "price-1",
      type: "price",
      x: 100,
      y: 600,
      width: 150,
      height: 52.8,
      rotation: 0,
      zIndex: 0,
      locked: false,
      hidden: false,
      amount: 19.99,
      currency: "EUR",
      locale: "en-IE",
      fontFamily: "Inter",
      fontSize: 44,
      fontWeight: "bold",
      fill: "#dc2626",
      align: "left",
      lineHeight: 1.2,
    },
    {
      id: "text-1",
      type: "text",
      x: 50,
      y: 50,
      width: 360,
      height: 43.2,
      rotation: 0,
      zIndex: 1,
      locked: false,
      hidden: false,
      text: "Summer sale",
      fontFamily: "Oswald",
      fontSize: 36,
      fontWeight: "bold",
      fill: "#111827",
      align: "left",
      lineHeight: 1.2,
    },
  ],
};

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

  it("rejects duplicate element ids", () => {
    const doc = createDocument();
    const el = createElement("text", doc.page);
    expect(() => parseDocument({ ...doc, elements: [el, { ...el }] })).toThrow(DocumentParseError);
  });

  it("rejects a page whose size doesn't match its name and orientation", () => {
    const doc = createDocument();
    expect(() => parseDocument({ ...doc, page: { ...doc.page, width: 100 } })).toThrow(
      DocumentParseError,
    );
    const landscape = { ...doc.page, orientation: "landscape" as const };
    expect(() => parseDocument({ ...doc, page: landscape })).toThrow(DocumentParseError);
    const swapped = { ...landscape, width: doc.page.height, height: doc.page.width };
    expect(parseDocument({ ...doc, page: swapped }).page).toEqual(swapped);
  });

  it("migrates a v1 document: prices get strikethrough off, everything else is kept", () => {
    const doc = parseDocument(structuredClone(V1_DOCUMENT));
    expect(doc.version).toBe(DOCUMENT_VERSION);
    const [price, text] = doc.elements;
    expect(price).toEqual({ ...V1_DOCUMENT.elements[0], strikethrough: false });
    expect(text).toEqual(V1_DOCUMENT.elements[1]);
    expect(doc.page).toEqual(V1_DOCUMENT.page);
  });

  it("doesn't change the input object while migrating", () => {
    const input = structuredClone(V1_DOCUMENT);
    parseDocument(input);
    expect(input).toEqual(V1_DOCUMENT);
  });

  it("rejects a v1 document with a broken elements list instead of crashing", () => {
    expect(() => parseDocument({ ...V1_DOCUMENT, elements: "nope" })).toThrow(DocumentParseError);
    expect(() => parseDocument({ ...V1_DOCUMENT, elements: [null] })).toThrow(DocumentParseError);
  });

  it("requires strikethrough on prices in current documents", () => {
    const doc = createDocument();
    const price: Record<string, unknown> = { ...createElement("price", doc.page) };
    delete price.strikethrough;
    expect(() => parseDocument({ ...doc, elements: [price] })).toThrow(DocumentParseError);
  });
});
