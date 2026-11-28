import { getPageDimensions } from "@/lib/document/pageSizes";
import type { Orientation, PageSizeId, PosterDocument, PosterElement } from "@/lib/document/schema";
import { MIN_ELEMENT_SIZE, MIN_FONT_SIZE } from "@/lib/document/transform";

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Changes the page size and scales the design to fit: everything is scaled by the same
 * factor (so proportions and the look stay the same) and centred on the new page.
 * A4 → A3 has the same aspect ratio, so it's an exact 1.414× enlargement. Switching
 * orientation fits the design into the new shape and centres it.
 */
export function resizeDesign(
  doc: PosterDocument,
  size: PageSizeId,
  orientation: Orientation,
): PosterDocument {
  const { width, height } = getPageDimensions(size, orientation);
  const factor = Math.min(width / doc.page.width, height / doc.page.height);
  const offsetX = (width - doc.page.width * factor) / 2;
  const offsetY = (height - doc.page.height * factor) / 2;

  return {
    ...doc,
    page: { ...doc.page, size, orientation, width, height },
    elements: doc.elements.map((el) => scaleElement(el, factor, offsetX, offsetY)),
  };
}

function scaleElement(
  el: PosterElement,
  factor: number,
  offsetX: number,
  offsetY: number,
): PosterElement {
  // Rotation is around the top-left corner; a uniform scale keeps that point's role, so
  // scaling (x, y) and the size is enough and the rotation angle stays the same.
  const geometry = {
    x: round(el.x * factor + offsetX),
    y: round(el.y * factor + offsetY),
    width: Math.max(MIN_ELEMENT_SIZE, round(el.width * factor)),
    height: Math.max(MIN_ELEMENT_SIZE, round(el.height * factor)),
  };
  const font = (size: number) => Math.max(MIN_FONT_SIZE, round(size * factor));

  switch (el.type) {
    case "text":
      return { ...el, ...geometry, fontSize: font(el.fontSize) };
    case "price":
      return { ...el, ...geometry, fontSize: font(el.fontSize) };
    case "label":
      return {
        ...el,
        ...geometry,
        fontSize: font(el.fontSize),
        padding: round(el.padding * factor),
        cornerRadius: round(el.cornerRadius * factor),
      };
    case "shape":
      return {
        ...el,
        ...geometry,
        strokeWidth: round(el.strokeWidth * factor),
        cornerRadius: round(el.cornerRadius * factor),
      };
    case "qr":
    case "image":
      return { ...el, ...geometry };
  }
}
