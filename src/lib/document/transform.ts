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
