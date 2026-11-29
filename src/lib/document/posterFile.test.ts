import { describe, expect, it } from "vitest";

import { createDocument, createElement } from "./factories";
import {
  buildPosterFile,
  parsePosterFile,
  POSTER_FILE_FORMAT,
  posterFileName,
  PosterFileError,
} from "./posterFile";
import type { ImageElement, PosterDocument } from "./schema";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

function poster(...assetIds: (string | null)[]): PosterDocument {
  const doc = createDocument("Summer sale");
  for (const assetId of assetIds) {
    const el = createElement("image", doc.page, doc.elements) as ImageElement;
    doc.elements.push({ ...el, assetId });
  }
  doc.elements.push(createElement("price", doc.page, doc.elements));
  return doc;
}

const store = (ids: string[]) => async (id: string) =>
  ids.includes(id)
    ? { blob: new Blob([PNG], { type: "image/png" }), type: "image/png" }
    : undefined;

describe("poster files", () => {
  it("round-trips a poster with its images", async () => {
    const doc = poster("a", "b", "a");
    const parsed = parsePosterFile(await buildPosterFile(doc, store(["a", "b"])));

    expect(parsed.document).toEqual(doc);
    expect([...parsed.assets.keys()]).toEqual(["a", "b"]); // shared image stored once
    const blob = parsed.assets.get("a")!;
    expect(blob.type).toBe("image/png");
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(PNG);
  });

  it("only includes images the poster uses", async () => {
    const json = JSON.parse(await buildPosterFile(poster("a"), store(["a", "unused"])));
    expect(Object.keys(json.assets)).toEqual(["a"]);
    expect(json).toMatchObject({ format: POSTER_FILE_FORMAT, version: 1 });
  });

  it("turns images whose data is missing into empty image boxes", async () => {
    const parsed = parsePosterFile(await buildPosterFile(poster("gone", null), store([])));
    const images = parsed.document.elements.filter((el) => el.type === "image");
    expect(images.map((el) => el.type === "image" && el.assetId)).toEqual([null, null]);
    expect(parsed.assets.size).toBe(0);
  });

  it("migrates an older document inside the file", () => {
    const doc = poster();
    const price = { ...doc.elements[0] } as Record<string, unknown>;
    delete price.strikethrough;
    const file = {
      format: POSTER_FILE_FORMAT,
      version: 1,
      document: { ...doc, version: 1, elements: [price] },
      assets: {},
    };
    const parsed = parsePosterFile(JSON.stringify(file));
    expect(parsed.document.elements[0]).toMatchObject({ type: "price", strikethrough: false });
  });

  it.each([
    ["not JSON", "{oops", "This isn't a poster file."],
    ["other JSON", JSON.stringify({ hello: "world" }), "This isn't a poster file."],
    ["a JSON array", "[]", "This isn't a poster file."],
  ])("rejects %s", (_, text, message) => {
    expect(() => parsePosterFile(text)).toThrow(new PosterFileError(message));
  });

  it("rejects files from a newer app version", async () => {
    const json = JSON.parse(await buildPosterFile(poster(), store([])));
    expect(() => parsePosterFile(JSON.stringify({ ...json, version: 2 }))).toThrow(/newer version/);
    const newerDoc = { ...json, document: { ...json.document, version: 99 } };
    expect(() => parsePosterFile(JSON.stringify(newerDoc))).toThrow(/newer version/);
  });

  it("rejects a damaged poster or image data", async () => {
    const json = JSON.parse(await buildPosterFile(poster("a"), store(["a"])));
    const badDoc = { ...json, document: { ...json.document, elements: "x" } };
    expect(() => parsePosterFile(JSON.stringify(badDoc))).toThrow("This poster file is damaged.");
    // Only PNG/JPEG data URLs are accepted (no SVG, no remote URLs).
    for (const url of ["data:image/svg+xml;base64,PHN2Zz4=", "https://example.com/a.png"]) {
      const bad = { ...json, assets: { a: url } };
      expect(() => parsePosterFile(JSON.stringify(bad))).toThrow("This poster file is damaged.");
    }
  });
});

describe("posterFileName", () => {
  it.each([
    ["Summer sale!", "summer-sale.poster.json"],
    ["Café drink special", "cafe-drink-special.poster.json"],
    ["  ", "poster.poster.json"],
    ["Скидки 50%", "скидки-50.poster.json"],
    ["a/b\\c:d", "a-b-c-d.poster.json"],
  ])("%j → %s", (name, file) => {
    expect(posterFileName(name)).toBe(file);
  });

  it("keeps names short", () => {
    expect(posterFileName("x".repeat(200)).length).toBeLessThanOrEqual(60 + 12);
  });
});
