"use client";

import type Konva from "konva";
import { useLayoutEffect, type RefObject } from "react";

import type { PosterElement } from "@/lib/document/schema";
import { MIN_ELEMENT_SIZE } from "@/lib/document/transform";
import { useEditorStore } from "@/lib/store/editorStore";

const round = (n: number) => Math.max(MIN_ELEMENT_SIZE, Math.round(n * 100) / 100);

/**
 * Keeps the stored size equal to the size Konva measures for the text, so text is never
 * cut off and the PDF gets the same box. Konva measures a Text node's height (and, with
 * no width set, its width) from its content. Runs after every render, but only writes
 * when the measurement differs, so it settles after one extra render.
 * Measured sizes are derived data, so they stay out of undo history.
 */
export function useAutoSize(
  element: PosterElement,
  ref: RefObject<Konva.Text | null>,
  axes: { width: boolean; height: boolean },
) {
  const updateElement = useEditorStore((s) => s.updateElement);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const patch: { width?: number; height?: number } = {};
    const width = round(node.width());
    const height = round(node.height());
    if (axes.width && Math.abs(width - element.width) > 0.01) patch.width = width;
    if (axes.height && Math.abs(height - element.height) > 0.01) patch.height = height;
    if (patch.width !== undefined || patch.height !== undefined)
      updateElement(element.id, patch, { track: false });
  });
}
