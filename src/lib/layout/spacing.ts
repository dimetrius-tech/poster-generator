import type { Box } from "./bounds";

/**
 * A distance marker: a gap drawn as a line from `from` to `to` along `axis`, at the
 * cross-axis position `at`. For axis "x" it's a horizontal line between x = from…to at y = at.
 */
export type SpacingMarker = { axis: "x" | "y"; from: number; to: number; at: number; gap: number };

export type SpacingSnap = { offset: number; markers: SpacingMarker[] };

const EPSILON = 0.01;

/** The axis-specific view of a box: start/end along the axis, start/end across it. */
type Span = { start: number; end: number; crossStart: number; crossEnd: number };

const toSpan = (b: Box, axis: "x" | "y"): Span =>
  axis === "x"
    ? { start: b.x, end: b.x + b.width, crossStart: b.y, crossEnd: b.y + b.height }
    : { start: b.y, end: b.y + b.height, crossStart: b.x, crossEnd: b.x + b.width };

const crossOverlap = (a: Span, b: Span) => a.crossStart < b.crossEnd && b.crossStart < a.crossEnd;

/** A marker between two spans, drawn at the middle of where they overlap across the axis. */
function marker(axis: "x" | "y", left: Span, right: Span): SpacingMarker {
  const crossFrom = Math.max(left.crossStart, right.crossStart);
  const crossTo = Math.min(left.crossEnd, right.crossEnd);
  return {
    axis,
    from: left.end,
    to: right.start,
    at: (crossFrom + crossTo) / 2,
    gap: right.start - left.end,
  };
}

/**
 * Equal-spacing snap along one axis for a moving box. "Neighbours" are the other boxes
 * in the same row (axis "x") or column (axis "y"), i.e. overlapping it across the axis.
 * Candidates:
 * - after the nearest neighbour on one side, at the same gap as two other neighbours
 *   already have (e.g. extending a row of evenly spaced items);
 * - exactly centred between the nearest neighbours on both sides.
 * The candidate nearest to the current position wins, if within `threshold` points.
 */
export function snapSpacing(
  moving: Box,
  others: Box[],
  axis: "x" | "y",
  threshold: number,
): SpacingSnap | null {
  const box = toSpan(moving, axis);
  const row = others.map((o) => toSpan(o, axis)).filter((o) => crossOverlap(o, box));
  if (row.length === 0) return null;

  // Nearest neighbours on each side (allowing for the snap distance).
  const before = row.filter((o) => o.end <= box.start + threshold).sort((a, b) => b.end - a.end)[0];
  const after = row
    .filter((o) => o.start >= box.end - threshold)
    .sort((a, b) => a.start - b.start)[0];

  // Existing gaps between neighbours that sit next to each other in the row.
  const sorted = [...row].sort((a, b) => a.start - b.start);
  const pairs: [Span, Span][] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1]!;
    if (b.start - a.end > EPSILON && crossOverlap(a, b)) pairs.push([a, b]);
  }

  const size = box.end - box.start;
  const candidates: { start: number; markers: (start: number) => SpacingMarker[] }[] = [];

  for (const [a, b] of pairs) {
    const gap = b.start - a.end;
    const existing = marker(axis, a, b);
    if (before) {
      candidates.push({
        start: before.end + gap,
        markers: (start) => [existing, marker(axis, before, { ...box, start, end: start + size })],
      });
    }
    if (after) {
      candidates.push({
        start: after.start - gap - size,
        markers: (start) => [existing, marker(axis, { ...box, start, end: start + size }, after)],
      });
    }
  }

  if (before && after) {
    const free = after.start - before.end - size;
    if (free >= 0) {
      candidates.push({
        start: before.end + free / 2,
        markers: (start) => {
          const moved = { ...box, start, end: start + size };
          return [marker(axis, before, moved), marker(axis, moved, after)];
        },
      });
    }
  }

  // A candidate must not overlap anything in the row (e.g. "same gap after the left
  // neighbour" can land right on top of the next element).
  const fits = (start: number) =>
    row.every((o) => start + size <= o.start + EPSILON || start >= o.end - EPSILON);

  let best: { offset: number; markers: SpacingMarker[] } | null = null;
  for (const candidate of candidates) {
    if (!fits(candidate.start)) continue;
    const offset = candidate.start - box.start;
    if (Math.abs(offset) <= threshold && (!best || Math.abs(offset) < Math.abs(best.offset))) {
      best = { offset, markers: candidate.markers(candidate.start) };
    }
  }
  return best;
}

/**
 * Combines the edge snap and the spacing snap for one axis:
 * - whichever needs the smaller move wins;
 * - if both ask for the same move (the element is aligned *and* evenly spaced),
 *   both are shown: alignment guides and distance markers.
 */
export function combineSnaps(
  edge: { offset: number; snapped: boolean },
  spacing: SpacingSnap | null,
): { offset: number; keepEdges: boolean; markers: SpacingMarker[] } {
  if (!spacing) return { offset: edge.offset, keepEdges: true, markers: [] };
  if (!edge.snapped) return { offset: spacing.offset, keepEdges: true, markers: spacing.markers };
  if (Math.abs(spacing.offset - edge.offset) < EPSILON) {
    return { offset: edge.offset, keepEdges: true, markers: spacing.markers };
  }
  return Math.abs(spacing.offset) < Math.abs(edge.offset)
    ? { offset: spacing.offset, keepEdges: false, markers: spacing.markers }
    : { offset: edge.offset, keepEdges: true, markers: [] };
}
