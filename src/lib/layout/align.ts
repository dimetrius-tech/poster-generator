import type { Page, PosterElement } from "@/lib/document/schema";

import { elementBounds } from "./bounds";

export type PageAlignment = "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom";

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Where an element must move so its visible box (rotation included) touches a page edge
 * or sits on a page centre line. Only the affected axis changes.
 */
export function alignToPage(
  el: Pick<PosterElement, "x" | "y" | "width" | "height" | "rotation">,
  page: Pick<Page, "width" | "height">,
  alignment: PageAlignment,
): { x: number; y: number } {
  const box = elementBounds(el);
  let dx = 0;
  let dy = 0;
  switch (alignment) {
    case "left":
      dx = -box.x;
      break;
    case "hcenter":
      dx = (page.width - box.width) / 2 - box.x;
      break;
    case "right":
      dx = page.width - box.width - box.x;
      break;
    case "top":
      dy = -box.y;
      break;
    case "vcenter":
      dy = (page.height - box.height) / 2 - box.y;
      break;
    case "bottom":
      dy = page.height - box.height - box.y;
      break;
  }
  return { x: round(el.x + dx), y: round(el.y + dy) };
}
