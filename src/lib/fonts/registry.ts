/**
 * Shared font registry. Konva (editor) and react-pdf (export) both read this list,
 * so text is measured and drawn with the same font files in both renderers.
 * Files live in public/fonts (TTF, since react-pdf can't read WOFF2).
 */

export type FontWeight = "normal" | "bold";

export type FontSource = {
  family: string;
  weight: FontWeight;
  /** Public URL of the TTF file. */
  src: string;
};

export const FONTS: readonly FontSource[] = [
  { family: "Inter", weight: "normal", src: "/fonts/Inter-Regular.ttf" },
  { family: "Inter", weight: "bold", src: "/fonts/Inter-Bold.ttf" },
  { family: "Oswald", weight: "normal", src: "/fonts/Oswald-Regular.ttf" },
  { family: "Oswald", weight: "bold", src: "/fonts/Oswald-Bold.ttf" },
  { family: "Playfair Display", weight: "normal", src: "/fonts/PlayfairDisplay-Regular.ttf" },
  { family: "Playfair Display", weight: "bold", src: "/fonts/PlayfairDisplay-Bold.ttf" },
];

export const DEFAULT_FONT_FAMILY = "Inter";

/**
 * Vertical metrics of each family, in em (font units ÷ unitsPerEm), the same for both
 * weights. Browsers use them to place canvas text in its line (the font's ascent +
 * descent box is centred in the line height), and react-pdf doesn't, so the PDF uses
 * them to put text at the same height. All three fonts set USE_TYPO_METRICS and have
 * equal hhea and typo values, so every browser and OS uses these numbers.
 * Checked against the TTF files by a unit test.
 */
export const FONT_METRICS: Record<string, { ascent: number; descent: number }> = {
  Inter: { ascent: 1984 / 2048, descent: 494 / 2048 },
  Oswald: { ascent: 1193 / 1000, descent: 289 / 1000 },
  "Playfair Display": { ascent: 1082 / 1000, descent: 251 / 1000 },
};

export const FONT_FAMILIES: readonly string[] = [...new Set(FONTS.map((f) => f.family))];

/**
 * Loads every registered font into the browser so Konva can measure and draw text with it.
 * Call once before the first canvas draw. Safe to call again; loaded fonts are cached.
 */
let loading: Promise<void> | undefined;

export function loadCanvasFonts(): Promise<void> {
  loading ??= Promise.all(
    FONTS.map(async ({ family, weight, src }) => {
      const face = new FontFace(family, `url(${src})`, {
        weight: weight === "bold" ? "700" : "400",
      });
      document.fonts.add(await face.load());
    }),
  ).then(
    () => undefined,
    (error: unknown) => {
      loading = undefined; // allow a retry after a network error
      throw error;
    },
  );
  return loading;
}
