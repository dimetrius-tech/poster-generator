import { describe, expect, it } from "vitest";

import { fitZoom, MAX_ZOOM, MIN_ZOOM, zoomIn, zoomOut } from "./zoom";

const a4 = { width: 595.28, height: 841.89 };

describe("fitZoom", () => {
  it("fits a tall page by height", () => {
    const zoom = fitZoom({ width: 1200, height: 900 }, a4, 50);
    expect(zoom).toBeCloseTo(800 / a4.height);
  });

  it("fits a wide page by width", () => {
    const wide = { width: a4.height, height: a4.width };
    const zoom = fitZoom({ width: 700, height: 2000 }, wide, 50);
    expect(zoom).toBeCloseTo(600 / wide.width);
  });

  it("clamps to the allowed range", () => {
    expect(fitZoom({ width: 50, height: 50 }, a4, 32)).toBe(MIN_ZOOM);
    expect(fitZoom({ width: 100_000, height: 100_000 }, a4)).toBe(MAX_ZOOM);
  });
});

describe("zoomIn / zoomOut", () => {
  it("steps and stays in range", () => {
    expect(zoomIn(1)).toBe(1.25);
    expect(zoomOut(1.25)).toBe(1);
    expect(zoomIn(MAX_ZOOM)).toBe(MAX_ZOOM);
    expect(zoomOut(MIN_ZOOM)).toBe(MIN_ZOOM);
  });
});
