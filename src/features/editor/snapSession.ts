import type Konva from "konva";

import type { PosterElement } from "@/lib/document/schema";
import { elementBounds } from "@/lib/layout/bounds";
import {
  SNAP_DISTANCE_PX,
  snapMove,
  snapPoint,
  snapTargets,
  type SnapTargets,
} from "@/lib/layout/snapping";
import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

/**
 * Connects the pure snapping engine to Konva. A session starts when a drag or resize
 * starts: the targets (page + every other visible element) are computed once, since
 * they don't move while one element is being moved.
 */
let session: { elementId: string; targets: SnapTargets } | null = null;

export function startSnapSession(elementId: string) {
  const { document } = useEditorStore.getState();
  const others = document.elements
    .filter((el) => el.id !== elementId && !el.hidden)
    .map(elementBounds);
  session = { elementId, targets: snapTargets(document.page, others) };
}

export function endSnapSession() {
  session = null;
  useUiStore.getState().setGuides([]);
}

/** Snapping is skipped when switched off, or while Alt/Option is held. */
const snapActive = (altKey: boolean) => useUiStore.getState().snapEnabled && !altKey;

/** The layer's scale is the zoom; the threshold is a fixed number of *screen* pixels. */
const threshold = (node: Konva.Node) => SNAP_DISTANCE_PX / (node.getLayer()?.scaleX() ?? 1);

/** Called on every drag frame: nudges the dragged node onto nearby lines. */
export function snapDrag(node: Konva.Node, element: PosterElement, altKey: boolean) {
  if (!session || session.elementId !== element.id || !snapActive(altKey)) {
    useUiStore.getState().setGuides([]);
    return;
  }
  const box = elementBounds({ ...element, x: node.x(), y: node.y() });
  const { dx, dy, guides } = snapMove(box, session.targets, threshold(node));
  if (dx !== 0 || dy !== 0) node.position({ x: node.x() + dx, y: node.y() + dy });
  useUiStore.getState().setGuides(guides);
}

const ANCHOR_AXES: Record<string, { x: boolean; y: boolean }> = {
  "top-left": { x: true, y: true },
  "top-right": { x: true, y: true },
  "bottom-left": { x: true, y: true },
  "bottom-right": { x: true, y: true },
  "middle-left": { x: true, y: false },
  "middle-right": { x: true, y: false },
  "top-center": { x: false, y: true },
  "bottom-center": { x: false, y: true },
};

/**
 * Transformer `anchorDragBoundFunc`: snaps the dragged resize handle. Positions are
 * absolute (stage pixels), so they're converted to page points and back. Only for
 * unrotated elements: on a rotated one the handle moves along tilted axes.
 */
export function snapAnchor(
  transformer: Konva.Transformer,
  element: PosterElement | null,
  position: { x: number; y: number },
  altKey: boolean,
): { x: number; y: number } {
  const anchor = transformer.getActiveAnchor();
  const axes = anchor ? ANCHOR_AXES[anchor] : undefined;
  const layer = transformer.getLayer();
  if (
    !session ||
    !element ||
    session.elementId !== element.id ||
    element.rotation % 360 !== 0 ||
    !axes ||
    !layer ||
    !snapActive(altKey)
  ) {
    useUiStore.getState().setGuides([]);
    return position;
  }
  const toPage = layer.getAbsoluteTransform().copy().invert();
  const toStage = layer.getAbsoluteTransform();
  const point = toPage.point(position);
  const snapped = snapPoint(point, session.targets, SNAP_DISTANCE_PX / layer.scaleX(), axes);
  useUiStore.getState().setGuides(snapped.guides);
  return toStage.point(snapped);
}
