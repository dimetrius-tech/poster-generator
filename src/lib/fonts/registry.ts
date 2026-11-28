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
