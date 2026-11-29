import { Font } from "@react-pdf/renderer";

import { FONT_FAMILIES, FONTS } from "@/lib/fonts/registry";

let registered = false;

/**
 * Registers the shared fonts (the same TTF files the canvas uses) with react-pdf, once.
 * `resolveSrc` turns the public path ("/fonts/Inter-Regular.ttf") into something
 * react-pdf can load: a full URL in the browser, a file path in Node tests.
 */
export function registerPdfFonts(resolveSrc: (src: string) => string) {
  if (registered) return;
  for (const family of FONT_FAMILIES) {
    Font.register({
      family,
      fonts: FONTS.filter((f) => f.family === family).map((f) => ({
        src: resolveSrc(f.src),
        fontWeight: f.weight === "bold" ? 700 : 400,
      })),
    });
  }
  // Konva never hyphenates, so neither may the PDF: words wrap whole, as on screen.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
