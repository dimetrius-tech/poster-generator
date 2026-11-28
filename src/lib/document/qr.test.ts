import { describe, expect, it } from "vitest";

import { getQrMatrix } from "./qr";

describe("getQrMatrix", () => {
  it("returns a square module grid with the three finder patterns", () => {
    const { size, isDark } = getQrMatrix("https://example.com");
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
    const short = getQrMatrix("hi").size;
    const long = getQrMatrix("https://example.com/" + "x".repeat(200)).size;
    expect(long).toBeGreaterThan(short);
  });
});
