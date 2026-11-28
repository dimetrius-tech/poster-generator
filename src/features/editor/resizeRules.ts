import type { ElementType } from "@/lib/document/schema";

const ALL_ANCHORS = [
  "top-left",
  "top-center",
  "top-right",
  "middle-right",
  "bottom-right",
  "bottom-center",
  "bottom-left",
  "middle-left",
];
const CORNERS = ["top-left", "top-right", "bottom-right", "bottom-left"];
const SIDES = ["middle-left", "middle-right"];

export type ResizeRule = { anchors: string[]; keepRatio: boolean };

/**
 * Which Transformer handles each element type gets (see `transformElement` for what a
 * resize does to it). Text and labels grow in height with their content, so only the
 * width can be dragged. A price hugs its number, so corners scale it evenly.
 */
export const RESIZE_RULES: Record<ElementType, ResizeRule> = {
  text: { anchors: SIDES, keepRatio: false },
  label: { anchors: SIDES, keepRatio: false },
  price: { anchors: CORNERS, keepRatio: true },
  image: { anchors: ALL_ANCHORS, keepRatio: false },
  qr: { anchors: ALL_ANCHORS, keepRatio: false },
  shape: { anchors: ALL_ANCHORS, keepRatio: false },
};
