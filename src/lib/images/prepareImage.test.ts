import { describe, expect, it } from "vitest";

import { classifyImage, hasPngSignature, MAX_DIMENSION, targetSize } from "./prepareImage";

const file = (name: string, type = "") => ({ name, type });

describe("classifyImage", () => {
  it.each([
    [file("a.png", "image/png"), "png"],
    [file("a.jpg", "image/jpeg"), "jpeg"],
    [file("photo.JPEG"), "jpeg"], // no MIME type: fall back to the extension
    [file("a.webp", "image/webp"), "convertible"],
    [file("a.gif", "image/gif"), "convertible"],
    [file("a.avif", "image/avif"), "convertible"],
    [file("IMG_0001.HEIC", ""), "heic"],
    [file("x.heif", "image/heif"), "heic"],
    [file("notes.pdf", "application/pdf"), "unsupported"],
    [file("vector.svg", "image/svg+xml"), "unsupported"],
  ] as const)("%j → %s", (input, expected) => {
    expect(classifyImage(input)).toBe(expected);
  });
});

describe("targetSize", () => {
  it("keeps images that are small enough", () => {
    expect(targetSize(1200, 800)).toEqual({ width: 1200, height: 800 });
  });

  it("scales the long side down to the maximum, keeping proportions", () => {
    expect(targetSize(8000, 6000)).toEqual({ width: MAX_DIMENSION, height: 3000 });
    expect(targetSize(3000, 12000)).toEqual({ width: 1000, height: MAX_DIMENSION });
  });
});

describe("hasPngSignature", () => {
  it("recognises real PNG bytes and rejects a JPEG named .png", async () => {
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])]);
    const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])]);
    expect(await hasPngSignature(png)).toBe(true);
    expect(await hasPngSignature(jpeg)).toBe(false);
    expect(await hasPngSignature(new Blob([]))).toBe(false);
  });
});
