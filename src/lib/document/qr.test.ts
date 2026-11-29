import { describe, expect, it } from "vitest";

import { getQrMatrix, QR_QUIET_ZONE, qrLayout, qrRuns, type QrMatrix } from "./qr";

function matrixOf(value: string): QrMatrix {
  const result = getQrMatrix(value);
  if (!result.ok) throw new Error(`expected a QR matrix, got "${result.reason}"`);
  return result.matrix;
}

describe("getQrMatrix", () => {
  it("returns a square module grid with the three finder patterns", () => {
    const { size, isDark } = matrixOf("https://example.com");
    // QR versions are 21, 25, 29 … modules per side.
    expect((size - 21) % 4).toBe(0);
    // Each corner finder pattern starts with a dark module.
    expect(isDark(0, 0)).toBe(true);
    expect(isDark(0, size - 1)).toBe(true);
    expect(isDark(size - 1, 0)).toBe(true);
    // The light separator ring around the top-left finder pattern.
    expect(isDark(7, 7)).toBe(false);
  });

  it("uses a bigger grid for longer content", () => {
    const short = matrixOf("hi").size;
    const long = matrixOf("https://example.com/" + "x".repeat(200)).size;
    expect(long).toBeGreaterThan(short);
  });

  it("reports empty and oversized values instead of throwing", () => {
    expect(getQrMatrix("")).toEqual({ ok: false, reason: "empty" });
    expect(getQrMatrix("x".repeat(3000))).toEqual({ ok: false, reason: "too-long" });
  });
});

describe("qrLayout", () => {
  const matrix = matrixOf("https://example.com"); // 25 modules + 2 × 2 quiet zone = 29

  it("fills a square box, leaving the quiet zone around the code", () => {
    const layout = qrLayout({ width: 116, height: 116 }, matrix);
    expect(layout.moduleSize).toBeCloseTo(116 / (matrix.size + 2 * QR_QUIET_ZONE));
    expect(layout.offsetX).toBeCloseTo(QR_QUIET_ZONE * layout.moduleSize);
    expect(layout.offsetY).toBeCloseTo(layout.offsetX);
  });

  it("keeps modules square and centres the code in a wide box", () => {
    const layout = qrLayout({ width: 200, height: 116 }, matrix);
    expect(layout.moduleSize).toBeCloseTo(116 / (matrix.size + 2 * QR_QUIET_ZONE));
    expect(layout.offsetX).toBeCloseTo(42 + QR_QUIET_ZONE * layout.moduleSize);
  });
});

describe("qrRuns", () => {
  it("covers exactly the dark modules, merging neighbours in a row", () => {
    const matrix = matrixOf("https://example.com/menu");
    const runs = qrRuns(matrix);
    const covered = new Set(
      runs.flatMap((r) => Array.from({ length: r.length }, (_, i) => `${r.row},${r.col + i}`)),
    );
    for (let row = 0; row < matrix.size; row++) {
      for (let col = 0; col < matrix.size; col++) {
        expect(covered.has(`${row},${col}`)).toBe(matrix.isDark(row, col));
      }
    }
    // The 7-module top edge of the top-left finder pattern is a single run.
    expect(runs[0]).toEqual({ row: 0, col: 0, length: 7 });
  });

  it("handles a run that reaches the last column", () => {
    const matrix: QrMatrix = { size: 3, isDark: (row, col) => row === 1 && col > 0 };
    expect(qrRuns(matrix)).toEqual([{ row: 1, col: 1, length: 2 }]);
  });
});
