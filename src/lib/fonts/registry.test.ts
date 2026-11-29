import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { FONT_FAMILIES, FONT_METRICS, FONTS } from "./registry";

/** Reads unitsPerEm and the hhea / OS/2 typo vertical metrics straight from a TTF. */
function readMetrics(file: string) {
  const buf = readFileSync(path.join(process.cwd(), "public", file));
  const tables: Record<string, number> = {};
  for (let i = 0; i < buf.readUInt16BE(4); i++) {
    const o = 12 + i * 16;
    tables[buf.toString("ascii", o, o + 4)] = buf.readUInt32BE(o + 8);
  }
  const unitsPerEm = buf.readUInt16BE(tables.head! + 18);
  const os2 = tables["OS/2"]!;
  return {
    unitsPerEm,
    hhea: {
      ascent: buf.readInt16BE(tables.hhea! + 4),
      descent: -buf.readInt16BE(tables.hhea! + 6),
    },
    typo: { ascent: buf.readInt16BE(os2 + 68), descent: -buf.readInt16BE(os2 + 70) },
    useTypoMetrics: (buf.readUInt16BE(os2 + 62) & 0x80) !== 0,
  };
}

describe("FONT_METRICS", () => {
  it("has an entry for every family", () => {
    expect(Object.keys(FONT_METRICS).sort()).toEqual([...FONT_FAMILIES].sort());
  });

  it.each(FONTS)("matches the $family $weight TTF file", ({ family, src }) => {
    const m = readMetrics(src);
    // Browsers on every OS use these numbers only when both tables agree and the font
    // asks for typo metrics; otherwise canvas text could sit differently per platform.
    expect(m.useTypoMetrics).toBe(true);
    expect(m.typo).toEqual(m.hhea);
    expect(FONT_METRICS[family]!.ascent).toBeCloseTo(m.hhea.ascent / m.unitsPerEm, 10);
    expect(FONT_METRICS[family]!.descent).toBeCloseTo(m.hhea.descent / m.unitsPerEm, 10);
  });
});
