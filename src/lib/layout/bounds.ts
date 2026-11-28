import type { PosterElement } from "@/lib/document/schema";

/** An axis-aligned box in points. */
export type Box = { x: number; y: number; width: number; height: number };

type Geometry = Pick<PosterElement, "x" | "y" | "width" | "height" | "rotation">;

/**
 * The axis-aligned bounding box of an element. Rotation turns the element around its
 * top-left corner (x, y), as in Konva and the PDF, so a rotated element's box can start
 * left of or above (x, y).
 */
export function elementBounds(el: Geometry): Box {
  if (el.rotation % 360 === 0) return { x: el.x, y: el.y, width: el.width, height: el.height };

  const rad = (el.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // The four corners relative to (x, y), rotated.
  const corners = [
    [0, 0],
    [el.width, 0],
    [el.width, el.height],
    [0, el.height],
  ].map(([cx, cy]) => [el.x + cx! * cos - cy! * sin, el.y + cx! * sin + cy! * cos] as const);

  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY };
}
