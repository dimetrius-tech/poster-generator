// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * react-pdf shapes text with fontkit. fontkit 3.0.0 applies a lookup as often as a font
 * lists it, and Inter lists its kerning lookups twice in one feature, so pairs like
 * "9." were kerned double compared with browsers (HarfBuzz). patches/fontkit@3.0.0.patch
 * applies each lookup once. This test fails if the patch is lost (e.g. after an
 * upgrade): check the new fontkit first, then update or drop the patch.
 */
async function loadFontkit() {
  const require = createRequire(import.meta.url);
  // Resolve fontkit the way react-pdf does (it isn't one of our direct dependencies).
  const renderer = require.resolve("@react-pdf/renderer");
  const font = require.resolve("@react-pdf/font", { paths: [path.dirname(renderer)] });
  const fontkit = require.resolve("fontkit", { paths: [path.dirname(font)] });
  const mod = (await import(pathToFileURL(fontkit).href)) as {
    default?: unknown;
    create?: unknown;
  };
  return (mod.default ?? mod) as {
    create: (buffer: Buffer) => {
      unitsPerEm: number;
      layout: (text: string, features?: Record<string, boolean>) => { advanceWidth: number };
    };
  };
}

describe("fontkit (patched)", () => {
  it("kerns Inter like browsers do: each kerning lookup once", async () => {
    const fontkit = await loadFontkit();
    const inter = fontkit.create(
      readFileSync(path.join(process.cwd(), "public/fonts/Inter-Bold.ttf")),
    );
    const kerning = (pair: string) =>
      inter.layout(pair).advanceWidth - inter.layout(pair, { kern: false }).advanceWidth;

    // Values measured in Chrome (canvas measureText, kerning on vs off), in font units.
    expect(kerning("9.")).toBe(-60);
    expect(kerning(".9")).toBe(-26);
    expect(kerning("AV")).toBe(-162);
  });
});
