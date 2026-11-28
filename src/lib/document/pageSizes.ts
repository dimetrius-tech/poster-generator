import type { Orientation, PageSizeId } from "./schema";

/** Portrait page sizes in PDF points (1 pt = 1/72 inch). */
export const PAGE_SIZES: Record<
  PageSizeId,
  { label: string; paper: string; width: number; height: number }
> = {
  A3: { label: "A3", paper: "297 × 420 mm", width: 841.89, height: 1190.55 },
  A4: { label: "A4", paper: "210 × 297 mm", width: 595.28, height: 841.89 },
  A5: { label: "A5", paper: "148 × 210 mm", width: 419.53, height: 595.28 },
  Letter: { label: "US Letter", paper: "8.5 × 11 in", width: 612, height: 792 },
};

export function getPageDimensions(
  size: PageSizeId,
  orientation: Orientation,
): { width: number; height: number } {
  const { width, height } = PAGE_SIZES[size];
  return orientation === "portrait" ? { width, height } : { width: height, height: width };
}
