import { formatPrice } from "./formatPrice";
import type { PosterElement } from "./schema";

const MAX_LENGTH = 32;

/** First non-empty line, collapsed and shortened with an ellipsis. */
function excerpt(text: string): string {
  const line =
    text
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .find(Boolean) ?? "";
  return line.length > MAX_LENGTH ? `${line.slice(0, MAX_LENGTH - 1).trimEnd()}…` : line;
}

/** A short, human-readable name for an element, shown in the layers panel. */
export function layerName(element: PosterElement): string {
  switch (element.type) {
    case "text":
      return excerpt(element.text) || "Empty text";
    case "label":
      return excerpt(element.text) || "Empty label";
    case "price":
      return formatPrice(element.amount, element.currency, element.locale);
    case "qr": {
      const target = excerpt(element.value.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""));
      return target ? `QR: ${target}` : "QR code";
    }
    case "shape":
      return element.shape === "ellipse" ? "Ellipse" : "Rectangle";
    case "image":
      return element.assetId ? "Image" : "Image placeholder";
  }
}
