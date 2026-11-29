import { describe, expect, it } from "vitest";

import { createDocument, createElement } from "@/lib/document/factories";
import type { PosterDocument, PosterElement } from "@/lib/document/schema";

import { findExportProblems } from "./exportProblems";

function poster(...elements: Partial<PosterElement>[]): PosterDocument {
  const doc = createDocument();
  elements.forEach((patch, i) => {
    const el = createElement(patch.type ?? "shape", doc.page);
    doc.elements.push({ ...el, id: `e${i}`, zIndex: i, ...patch } as PosterElement);
  });
  return doc;
}

const everyAsset = () => true;

describe("findExportProblems", () => {
  it("finds nothing in a poster of text, prices, labels and shapes", () => {
    const doc = poster({ type: "text" }, { type: "price" }, { type: "label" }, { type: "shape" });
    expect(findExportProblems(doc, everyAsset)).toEqual([]);
  });

  it("flags an image box without an image", () => {
    const doc = poster({ type: "image", assetId: null });
    expect(findExportProblems(doc, everyAsset)).toEqual([
      { elementId: "e0", message: "Image placeholder: no image yet" },
    ]);
  });

  it("flags an image that's no longer stored", () => {
    const doc = poster({ type: "image", assetId: "gone" });
    const problems = findExportProblems(doc, (id) => id !== "gone");
    expect(problems).toEqual([
      { elementId: "e0", message: "Image: the image is missing, please upload it again" },
    ]);
  });

  it.each([
    ["", "QR code: add a link or text"],
    ["x".repeat(3000), /too long for a QR code/],
  ])("flags a QR code that can't be encoded (%#)", (value, message) => {
    const [problem] = findExportProblems(poster({ type: "qr", value }), everyAsset);
    expect(problem?.elementId).toBe("e0");
    expect(problem?.message).toMatch(message);
  });

  it("ignores hidden elements, which aren't printed", () => {
    const doc = poster(
      { type: "image", assetId: null, hidden: true },
      { type: "qr", value: "", hidden: true },
    );
    expect(findExportProblems(doc, everyAsset)).toEqual([]);
  });

  it("lists problems top layer first, like the layers panel", () => {
    const doc = poster({ type: "qr", value: "" }, { type: "image", assetId: null });
    expect(findExportProblems(doc, everyAsset).map((p) => p.elementId)).toEqual(["e1", "e0"]);
  });

  // Temporary until the PDF can draw them (next step of PDF export).
  it("blocks complete images and QR codes for now", () => {
    const doc = poster({ type: "image", assetId: "a" }, { type: "qr", value: "https://x.y" });
    expect(findExportProblems(doc, everyAsset).map((p) => p.message)).toEqual([
      "QR: x.y: QR codes can't be exported to PDF yet",
      "Image: images can't be exported to PDF yet",
    ]);
  });
});
