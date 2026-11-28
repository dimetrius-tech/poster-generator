import { DEFAULT_FONT_FAMILY } from "@/lib/fonts/registry";

import { newId } from "./newId";
import { getPageDimensions } from "./pageSizes";
import {
  DOCUMENT_VERSION,
  type ElementType,
  type Page,
  type PosterDocument,
  type PosterElement,
} from "./schema";

export function createDocument(name = "Untitled poster"): PosterDocument {
  const { width, height } = getPageDimensions("A4", "portrait");
  return {
    version: DOCUMENT_VERSION,
    id: newId(),
    name,
    page: { size: "A4", orientation: "portrait", width, height, background: "#ffffff" },
    elements: [],
  };
}

/**
 * Default size of each element type, in points. Text, label and price sizes are
 * re-measured from their text on first draw; these are close guesses so the new
 * element starts out centred.
 */
const DEFAULT_SIZES: Record<ElementType, { width: number; height: number }> = {
  text: { width: 360, height: 43.2 }, // 36 pt × line height 1.2
  image: { width: 280, height: 280 },
  price: { width: 150, height: 52.8 }, // 44 pt × 1.2
  label: { width: 140, height: 37.6 }, // 18 pt × 1.2 + 2 × 8 padding
  qr: { width: 120, height: 120 },
  shape: { width: 200, height: 140 },
};

/**
 * Creates an element of `type` with sensible defaults, centred on the page
 * and placed above every existing element.
 */
export function createElement(
  type: ElementType,
  page: Pick<Page, "width" | "height">,
  existing: readonly PosterElement[] = [],
): PosterElement {
  const { width, height } = DEFAULT_SIZES[type];
  const base = {
    id: newId(),
    x: round((page.width - width) / 2),
    y: round((page.height - height) / 2),
    width,
    height,
    rotation: 0,
    zIndex: nextZIndex(existing),
    locked: false,
    hidden: false,
  };
  const textStyle = {
    fontFamily: DEFAULT_FONT_FAMILY,
    fontWeight: "normal" as const,
    fill: "#111827",
    align: "left" as const,
    lineHeight: 1.2,
  };

  switch (type) {
    case "text":
      return { ...base, type, text: "Your headline here", ...textStyle, fontSize: 36 };
    case "image":
      return { ...base, type, assetId: null, fit: "contain" };
    case "price":
      return {
        ...base,
        type,
        amount: 19.99,
        currency: "EUR",
        locale: "en-IE",
        strikethrough: false,
        ...textStyle,
        fontSize: 44,
        fontWeight: "bold",
        fill: "#dc2626",
      };
    case "label":
      return {
        ...base,
        type,
        text: "NEW",
        ...textStyle,
        fontSize: 18,
        fontWeight: "bold",
        fill: "#ffffff",
        align: "center",
        backgroundColor: "#2563eb",
        cornerRadius: 18,
        padding: 8,
      };
    case "qr":
      return {
        ...base,
        type,
        value: "https://example.com",
        foreground: "#000000",
        background: "#ffffff",
      };
    case "shape":
      return {
        ...base,
        type,
        shape: "rect",
        fill: "#fde68a",
        stroke: "#000000",
        strokeWidth: 0,
        cornerRadius: 0,
      };
  }
}

export function nextZIndex(elements: readonly PosterElement[]): number {
  return elements.reduce((max, el) => Math.max(max, el.zIndex), -1) + 1;
}

const round = (n: number) => Math.round(n * 100) / 100;
