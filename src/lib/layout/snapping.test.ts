import { describe, expect, it } from "vitest";

import { snapMove, snapPoint, snapTargets } from "./snapping";

const page = { width: 600, height: 800 };
const other = { x: 100, y: 500, width: 200, height: 100 }; // left 100, centre 200, right 300

describe("snapTargets", () => {
  it("includes page edges and centres, and each element's edges and centre", () => {
    const targets = snapTargets(page, [other]);
    expect(targets.x.map((l) => l.value)).toEqual([0, 300, 600, 100, 200, 300]);
    expect(targets.y.map((l) => l.value)).toEqual([0, 400, 800, 500, 550, 600]);
  });
});

describe("snapMove", () => {
  const targets = snapTargets(page, [other]);

  it("snaps the box centre to the page centre and draws a full-height guide", () => {
    const box = { x: 197, y: 50, width: 200, height: 100 }; // centre x = 297, 3 pt off
    const result = snapMove(box, targets, 5);
    expect(result.dx).toBe(3);
    expect(result.dy).toBe(0);
    expect(result.guides).toContainEqual({ axis: "x", position: 300, start: 0, end: 800 });
  });

  it("picks the nearest line when several are in range", () => {
    // Left edge 103 is 3 pt from the other element's left (100); right edge 198 is 2 pt
    // from its centre (200). Both are in range; the nearer one wins.
    const box = { x: 103, y: 50, width: 95, height: 20 };
    expect(snapMove(box, targets, 5).dx).toBe(2);
  });

  it("doesn't snap beyond the threshold", () => {
    const box = { x: 106, y: 30, width: 50, height: 50 };
    const result = snapMove(box, targets, 5);
    expect(result).toEqual({ dx: 0, dy: 0, guides: [] });
  });

  it("snaps both axes and spans guides across the involved boxes", () => {
    // Bottom edge 498 → other's top 500; left edge 101 → other's left 100.
    const box = { x: 101, y: 448, width: 40, height: 50 };
    const result = snapMove(box, targets, 5);
    expect(result.dx).toBe(-1);
    expect(result.dy).toBe(2);
    expect(result.guides).toContainEqual({ axis: "x", position: 100, start: 450, end: 600 });
    expect(result.guides).toContainEqual({ axis: "y", position: 500, start: 100, end: 300 });
  });
});

describe("snapPoint", () => {
  const targets = snapTargets(page, [other]);

  it("only snaps the axes a handle can move on", () => {
    const point = { x: 302, y: 597 };
    expect(snapPoint(point, targets, 5, { x: true, y: false })).toMatchObject({ x: 300, y: 597 });
    expect(snapPoint(point, targets, 5, { x: false, y: true })).toMatchObject({ x: 302, y: 600 });
    const both = snapPoint(point, targets, 5, { x: true, y: true });
    expect(both).toMatchObject({ x: 300, y: 600 });
    expect(both.guides).toHaveLength(2);
  });
});
