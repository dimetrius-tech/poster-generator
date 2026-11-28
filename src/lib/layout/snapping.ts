import type { Box } from "./bounds";

/**
 * A line something can snap to, e.g. the left edge of another element.
 * `value` is the x (for vertical lines) or y (for horizontal lines) in points.
 * `span` is where the line's owner lies along the other axis; it decides how long
 * the guide is drawn.
 */
export type SnapLine = { value: number; span: readonly [number, number] };
export type SnapTargets = { x: SnapLine[]; y: SnapLine[] };

/** A guide to draw: a vertical line (axis "x") at x = `position`, from `start` to `end` in y. */
export type Guide = { axis: "x" | "y"; position: number; start: number; end: number };

/** How close (in screen pixels) something must be before it snaps. */
export const SNAP_DISTANCE_PX = 6;

/** Matching tolerance for "these edges are on the same line" after snapping. */
const EPSILON = 0.01;

/** Page edges and centre lines, plus the edges and centres of the other elements. */
export function snapTargets(page: { width: number; height: number }, others: Box[]): SnapTargets {
  const x: SnapLine[] = [0, page.width / 2, page.width].map((value) => ({
    value,
    span: [0, page.height] as const,
  }));
  const y: SnapLine[] = [0, page.height / 2, page.height].map((value) => ({
    value,
    span: [0, page.width] as const,
  }));
  for (const box of others) {
    const ySpan = [box.y, box.y + box.height] as const;
    const xSpan = [box.x, box.x + box.width] as const;
    for (const value of xEdges(box)) x.push({ value, span: ySpan });
    for (const value of yEdges(box)) y.push({ value, span: xSpan });
  }
  return { x, y };
}

const xEdges = (b: Box) => [b.x, b.x + b.width / 2, b.x + b.width];
const yEdges = (b: Box) => [b.y, b.y + b.height / 2, b.y + b.height];

/** The smallest offset that puts one of `edges` on one of `lines`, if within `threshold`. */
function nearestOffset(edges: number[], lines: SnapLine[], threshold: number): number | null {
  let best: number | null = null;
  for (const edge of edges) {
    for (const line of lines) {
      const offset = line.value - edge;
      if (Math.abs(offset) <= threshold && (best === null || Math.abs(offset) < Math.abs(best))) {
        best = offset;
      }
    }
  }
  return best;
}

/** Guides for every target line that one of the box's edges now sits on. */
function guidesFor(box: Box, targets: SnapTargets, snappedX: boolean, snappedY: boolean): Guide[] {
  const guides: Guide[] = [];
  if (snappedX) {
    for (const edge of xEdges(box)) {
      const lines = targets.x.filter((l) => Math.abs(l.value - edge) < EPSILON);
      if (lines.length === 0) continue;
      const start = Math.min(box.y, ...lines.map((l) => l.span[0]));
      const end = Math.max(box.y + box.height, ...lines.map((l) => l.span[1]));
      guides.push({ axis: "x", position: lines[0]!.value, start, end });
    }
  }
  if (snappedY) {
    for (const edge of yEdges(box)) {
      const lines = targets.y.filter((l) => Math.abs(l.value - edge) < EPSILON);
      if (lines.length === 0) continue;
      const start = Math.min(box.x, ...lines.map((l) => l.span[0]));
      const end = Math.max(box.x + box.width, ...lines.map((l) => l.span[1]));
      guides.push({ axis: "y", position: lines[0]!.value, start, end });
    }
  }
  return guides;
}

/**
 * Snaps a moving box: per axis, the closest of its left/centre/right (or top/middle/bottom)
 * to any target line wins, if it's within `threshold` (points). Returns the offset to
 * apply and the guides to draw.
 */
export function snapMove(
  box: Box,
  targets: SnapTargets,
  threshold: number,
): { dx: number; dy: number; guides: Guide[] } {
  const dx = nearestOffset(xEdges(box), targets.x, threshold);
  const dy = nearestOffset(yEdges(box), targets.y, threshold);
  const snapped = { ...box, x: box.x + (dx ?? 0), y: box.y + (dy ?? 0) };
  return {
    dx: dx ?? 0,
    dy: dy ?? 0,
    guides: guidesFor(snapped, targets, dx !== null, dy !== null),
  };
}

/**
 * Snaps one point (a resize handle) on the given axes. A side handle only moves on one
 * axis; a corner handle on both.
 */
export function snapPoint(
  point: { x: number; y: number },
  targets: SnapTargets,
  threshold: number,
  axes: { x: boolean; y: boolean },
): { x: number; y: number; guides: Guide[] } {
  const dx = axes.x ? nearestOffset([point.x], targets.x, threshold) : null;
  const dy = axes.y ? nearestOffset([point.y], targets.y, threshold) : null;
  const x = point.x + (dx ?? 0);
  const y = point.y + (dy ?? 0);
  const guides: Guide[] = [];
  if (dx !== null) {
    const lines = targets.x.filter((l) => Math.abs(l.value - x) < EPSILON);
    guides.push({
      axis: "x",
      position: x,
      start: Math.min(y, ...lines.map((l) => l.span[0])),
      end: Math.max(y, ...lines.map((l) => l.span[1])),
    });
  }
  if (dy !== null) {
    const lines = targets.y.filter((l) => Math.abs(l.value - y) < EPSILON);
    guides.push({
      axis: "y",
      position: y,
      start: Math.min(x, ...lines.map((l) => l.span[0])),
      end: Math.max(x, ...lines.map((l) => l.span[1])),
    });
  }
  return { x, y, guides };
}
