import type { PosterElement } from "./schema";

/** Smallest width or height an element can be resized to, in points. */
export const MIN_ELEMENT_SIZE = 8;

/** What Konva reports for a node after a drag or a Transformer change. */
export type NodeTransform = {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
};

export type GeometryPatch = Pick<PosterElement, "x" | "y" | "width" | "height" | "rotation">;

/**
 * Turns a Konva transform into new element geometry. Konva resizes by changing scale;
 * we fold the scale into width/height so the document never stores a scale.
 * Negative scale (dragging a handle past the opposite edge) is treated as its size.
 */
export function applyTransform(
  element: Pick<PosterElement, "width" | "height">,
  transform: NodeTransform,
): GeometryPatch {
  return {
    x: transform.x,
    y: transform.y,
    width: Math.max(MIN_ELEMENT_SIZE, element.width * Math.abs(transform.scaleX)),
    height: Math.max(MIN_ELEMENT_SIZE, element.height * Math.abs(transform.scaleY)),
    rotation: normalizeRotation(transform.rotation),
  };
}

/** Maps any angle to the range (-180, 180]. */
export function normalizeRotation(degrees: number): number {
  const r = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
}

/** Font sizes a price can be scaled to, in points. */
export const MIN_FONT_SIZE = 4;
export const MAX_FONT_SIZE = 1000;

export type TransformPatch = GeometryPatch & { fontSize?: number };

/**
 * Per-type resize rules on top of `applyTransform`:
 * - text and label: the width follows the handle; the height is measured from the text
 *   afterwards, so it's kept as is here.
 * - price: the box hugs the number, so resizing scales the font size instead.
 * - everything else: plain geometry.
 */
export function transformElement(element: PosterElement, transform: NodeTransform): TransformPatch {
  const patch: TransformPatch = applyTransform(element, transform);
  switch (element.type) {
    case "text":
    case "label":
      return { ...patch, height: element.height };
    case "price": {
      const scale = Math.abs(transform.scaleY);
      const fontSize = Math.round(element.fontSize * scale * 100) / 100;
      return { ...patch, fontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, fontSize)) };
    }
    default:
      return patch;
  }
}
