import type { PosterElement } from "@/lib/document/schema";
import { DEFAULT_FONT_FAMILY, FONT_METRICS } from "@/lib/fonts/registry";
import type { ImageFit, Size } from "@/lib/images/imageFit";

/**
 * Pure mapping from document elements to react-pdf layout. Kept free of react-pdf
 * imports so it's cheap to unit-test. All values are PDF points, like the document.
 */

export type Point = { x: number; y: number };

/**
 * Absolute box of an element on the page. Konva rotates a node clockwise around its
 * own (x, y), i.e. the box's top-left corner; react-pdf rotates around the centre
 * unless told otherwise, so the origin is set explicitly to the top-left corner.
 */
export function pdfBox(
  el: Pick<PosterElement, "x" | "y" | "width" | "height" | "rotation">,
  { fixedHeight = true } = {},
) {
  return {
    position: "absolute" as const,
    left: el.x,
    top: el.y,
    width: el.width,
    // Text boxes get no height: react-pdf drops lines that don't fit, and its line
    // boxes can come out a hair taller than Konva's measured height.
    ...(fixedHeight ? { height: el.height } : {}),
    ...(el.rotation !== 0
      ? { transform: `rotate(${el.rotation}deg)`, transformOrigin: "0 0" }
      : {}),
  };
}

/**
 * Where a point of the box (relative to its top-left corner) ends up on the page:
 * rotated clockwise by `rotation` degrees around (x, y). The same maths as Konva's
 * node transform and as `pdfBox` with its top-left origin (y axis points down).
 */
export function placePoint(el: Pick<PosterElement, "x" | "y" | "rotation">, local: Point): Point {
  const rad = (el.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { x: el.x + local.x * cos - local.y * sin, y: el.y + local.x * sin + local.y * cos };
}

/** The elements that get printed, bottom to top: hidden ones are left out. */
export function printableElements(elements: readonly PosterElement[]): PosterElement[] {
  return elements.filter((el) => !el.hidden).sort((a, b) => a.zIndex - b.zIndex);
}

/** react-pdf font weight for the document's weight names. */
export const pdfFontWeight = (weight: "normal" | "bold") => (weight === "bold" ? 700 : 400);

/**
 * Extra width for single-line text (prices). Konva measures the box to hug the text
 * exactly; react-pdf's line breaker would wrap the last glyph on a rounding difference.
 */
export const NO_WRAP_SLACK = 4;

/** Rounded corners can't be larger than half the box (Konva clamps them the same way). */
export const clampRadius = (radius: number, width: number, height: number) =>
  Math.max(0, Math.min(radius, width / 2, height / 2));

/**
 * How far to move PDF text down (negative: up) so its lines sit where Konva draws them.
 * Konva centres the font's ascent + descent box in each line (baseline at
 * L/2 + (ascent − descent)/2); react-pdf puts the baseline at `ascent` from the line
 * top. The difference is the same for every line: (L − ascent − descent) / 2.
 * Measured against the canvas for all fonts at line heights 1.0–1.6 (within 0.5 pt).
 */
export function textOffsetY(fontFamily: string, fontSize: number, lineHeight: number): number {
  const { ascent, descent } = metricsOf(fontFamily);
  return ((lineHeight - ascent - descent) / 2) * fontSize;
}

const metricsOf = (fontFamily: string) =>
  FONT_METRICS[fontFamily] ?? FONT_METRICS[DEFAULT_FONT_FAMILY]!;

/**
 * The line through a single-line struck-through price, as a rectangle relative to the
 * box. Drawn by hand rather than with react-pdf's text decoration, which places it
 * by different rules. Konva centres the line `round(fontSize / 4)` above the first
 * baseline, `fontSize / 15` thick, across the text width.
 */
export function strikeLine(el: {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  width: number;
}) {
  const { ascent, descent } = metricsOf(el.fontFamily);
  const baseline = (el.lineHeight * el.fontSize) / 2 + ((ascent - descent) * el.fontSize) / 2;
  const thickness = el.fontSize / 15;
  return {
    left: 0,
    top: baseline - Math.round(el.fontSize / 4) - thickness / 2,
    width: el.width,
    height: thickness,
  };
}

/**
 * Where to draw the whole image so that the box (which clips it) shows exactly the
 * part `fitImage` chose. react-pdf can't crop an image, so for "cover" the full image
 * is drawn larger than the box and shifted; for "contain" this is just the fit
 * rectangle. Relative to the box's top-left corner.
 */
export function imagePlacement(fit: ImageFit, natural: Size) {
  const scale = fit.width / fit.crop.width;
  return {
    left: fit.x - fit.crop.x * scale,
    top: fit.y - fit.crop.y * scale,
    width: natural.width * scale,
    height: natural.height * scale,
  };
}

/**
 * Text split into words and the spaces between them, for separate react-pdf runs.
 * Browsers shape canvas text word by word, so letters are never kerned against a
 * space; giving react-pdf one run per word and space does the same, so lines come
 * out exactly as wide as on the canvas (and wrap at the same words).
 */
export function wordRuns(text: string): string[] {
  return text.split(/( +)/).filter((run) => run.length > 0);
}
