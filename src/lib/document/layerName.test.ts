import { describe, expect, it } from "vitest";

import { createElement } from "./factories";
import { layerName } from "./layerName";
import type { PosterElement } from "./schema";

const page = { width: 500, height: 500 };
const make = <T extends PosterElement["type"]>(type: T, patch: Record<string, unknown> = {}) =>
  ({ ...createElement(type, page), ...patch }) as PosterElement;

describe("layerName", () => {
  it("uses the first non-empty line of text, collapsed", () => {
    expect(layerName(make("text", { text: "\n  Big   summer\tsale \nsecond line" }))).toBe(
      "Big summer sale",
    );
  });

  it("shortens long text with an ellipsis", () => {
    const name = layerName(make("text", { text: "x".repeat(100) }));
    expect(name).toHaveLength(32);
    expect(name.endsWith("…")).toBe(true);
  });

  it("names empty text and labels", () => {
    expect(layerName(make("text", { text: "   " }))).toBe("Empty text");
    expect(layerName(make("label", { text: "" }))).toBe("Empty label");
  });

  it("shows the formatted price", () => {
    expect(layerName(make("price", { amount: 5, currency: "USD", locale: "en-US" }))).toBe("$5.00");
  });

  it("shows the QR target without the protocol", () => {
    expect(layerName(make("qr", { value: "https://www.shop.example/sale/" }))).toBe(
      "QR: shop.example/sale",
    );
  });

  it("names shapes and images", () => {
    expect(layerName(make("shape", { shape: "ellipse" }))).toBe("Ellipse");
    expect(layerName(make("shape"))).toBe("Rectangle");
    expect(layerName(make("image"))).toBe("Image placeholder");
  });
});
