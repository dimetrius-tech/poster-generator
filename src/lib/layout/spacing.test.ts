import { describe, expect, it } from "vitest";

import { combineSnaps, snapSpacing } from "./spacing";

const box = (x: number, width = 100, y = 100, height = 50) => ({ x, y, width, height });

describe("snapSpacing", () => {
  // A (50…150) and C (250…350) are 100 pt apart.
  const a = box(50);
  const c = box(250);

  it("extends a row at the same gap", () => {
    const moving = box(447); // 3 pt short of 450 (= C's right edge + 100)
    const result = snapSpacing(moving, [a, c], "x", 5);
    expect(result?.offset).toBeCloseTo(3);
    expect(result?.markers).toEqual([
      { axis: "x", from: 150, to: 250, at: 125, gap: 100 },
      { axis: "x", from: 350, to: 450, at: 125, gap: 100 },
    ]);
  });

  it("works before the row too", () => {
    const moving = box(-152); // 2 pt left of -150 (gap 100 before A)
    expect(snapSpacing(moving, [a, c], "x", 5)?.offset).toBeCloseTo(2);
  });

  it("centres between two neighbours", () => {
    const left = box(50); // ends at 150
    const right = box(350); // starts at 350
    const moving = box(203); // centred would be 200 (50 pt each side)
    const result = snapSpacing(moving, [left, right], "x", 5);
    expect(result?.offset).toBeCloseTo(-3);
    expect(result?.markers.map((m) => m.gap)).toEqual([50, 50]);
  });

  it("never places the box on top of a neighbour", () => {
    // Between A (…150) and C (250…) with a 100 pt gap elsewhere: "A + 100" would be C's spot.
    const far = box(550); // a third element so that A–C isn't the only gap
    const moving = box(248, 40); // inside the A–C gap, near x = 250
    const result = snapSpacing(moving, [a, c, far], "x", 5);
    // Snapping to x = 250 (A's right edge + the 100 pt gap) would sit on top of C.
    expect(result?.offset).not.toBeCloseTo(2);
  });

  it("ignores elements that aren't in the same row", () => {
    const moving = box(447, 100, 400); // far below A and C
    expect(snapSpacing(moving, [a, c], "x", 5)).toBeNull();
  });

  it("doesn't snap beyond the threshold", () => {
    expect(snapSpacing(box(440), [a, c], "x", 5)).toBeNull();
  });

  it("works vertically (columns)", () => {
    const top = { x: 100, y: 50, width: 50, height: 100 }; // 50…150
    const middle = { x: 100, y: 250, width: 50, height: 100 }; // 250…350
    const moving = { x: 100, y: 452, width: 50, height: 100 }; // 2 pt below 450
    const result = snapSpacing(moving, [top, middle], "y", 5);
    expect(result?.offset).toBeCloseTo(-2);
    expect(result?.markers[1]).toMatchObject({ axis: "y", from: 350, to: 450, gap: 100 });
  });
});

describe("combineSnaps", () => {
  const markers = [{ axis: "x" as const, from: 0, to: 10, at: 5, gap: 10 }];

  it("uses the edge snap when there's no spacing snap", () => {
    expect(combineSnaps({ offset: 2, snapped: true }, null)).toEqual({
      offset: 2,
      keepEdges: true,
      markers: [],
    });
  });

  it("uses spacing when no edge snapped", () => {
    expect(combineSnaps({ offset: 0, snapped: false }, { offset: -3, markers })).toMatchObject({
      offset: -3,
      markers,
    });
  });

  it("shows both when they agree (aligned and evenly spaced)", () => {
    expect(combineSnaps({ offset: 1.5, snapped: true }, { offset: 1.5, markers })).toEqual({
      offset: 1.5,
      keepEdges: true,
      markers,
    });
  });

  it("otherwise the smaller move wins", () => {
    expect(combineSnaps({ offset: 4, snapped: true }, { offset: 1, markers })).toEqual({
      offset: 1,
      keepEdges: false,
      markers,
    });
    expect(combineSnaps({ offset: 1, snapped: true }, { offset: 4, markers })).toEqual({
      offset: 1,
      keepEdges: true,
      markers: [],
    });
  });
});
