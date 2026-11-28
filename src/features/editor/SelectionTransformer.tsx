"use client";

import type Konva from "konva";
import { useEffect, useRef, useState } from "react";
import { Transformer } from "react-konva";

import { MIN_ELEMENT_SIZE } from "@/lib/document/transform";
import type { PosterElement } from "@/lib/document/schema";

import { RESIZE_RULES } from "./resizeRules";
import { snapAnchor } from "./snapSession";

const ROTATION_SNAPS = Array.from({ length: 24 }, (_, i) => i * 15);
const SELECTION_COLOR = "#2563eb";

/**
 * Resize and rotate handles around the selected element. Konva finds the node by id.
 * Locked elements get a border only, without handles.
 */
export function SelectionTransformer({
  selected,
  zoom,
}: {
  selected: PosterElement | null;
  zoom: number;
}) {
  const ref = useRef<Konva.Transformer>(null);
  const shiftHeld = useShiftKey();

  useEffect(() => {
    const transformer = ref.current;
    if (!transformer) return;
    const node = selected ? transformer.getStage()?.findOne(`#${selected.id}`) : undefined;
    transformer.nodes(node ? [node] : []);
    // The node's size can change without Konva noticing (e.g. a new width from the store).
    transformer.forceUpdate();
    transformer.getLayer()?.batchDraw();
  }, [selected]);

  const locked = selected?.locked ?? false;
  const rule = selected ? RESIZE_RULES[selected.type] : undefined;

  return (
    <Transformer
      ref={ref}
      name="selection-transformer"
      rotateEnabled={!locked}
      resizeEnabled={!locked}
      enabledAnchors={rule?.anchors}
      keepRatio={rule?.keepRatio ?? false}
      // Holding Shift snaps rotation to 15° steps. A tolerance of half a step always snaps.
      rotationSnaps={shiftHeld ? ROTATION_SNAPS : []}
      rotationSnapTolerance={7.5}
      borderStroke={SELECTION_COLOR}
      anchorStroke={SELECTION_COLOR}
      anchorSize={9}
      anchorCornerRadius={2}
      ignoreStroke
      flipEnabled={false}
      // Resize handles snap to the page and other elements (Alt/Option skips it).
      anchorDragBoundFunc={(_old, position, evt: { altKey?: boolean } | undefined) =>
        ref.current ? snapAnchor(ref.current, selected, position, Boolean(evt?.altKey)) : position
      }
      boundBoxFunc={(oldBox, newBox) =>
        // Box sizes here are in screen pixels; compare against the minimum in points.
        Math.abs(newBox.width) < MIN_ELEMENT_SIZE * zoom ||
        Math.abs(newBox.height) < MIN_ELEMENT_SIZE * zoom
          ? oldBox
          : newBox
      }
    />
  );
}

function useShiftKey(): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const update = (e: KeyboardEvent) => setHeld(e.shiftKey);
    const reset = () => setHeld(false);
    window.addEventListener("keydown", update);
    window.addEventListener("keyup", update);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", update);
      window.removeEventListener("keyup", update);
      window.removeEventListener("blur", reset);
    };
  }, []);
  return held;
}
