"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";

import type { PosterElement } from "@/lib/document/schema";
import { transformElement } from "@/lib/document/transform";
import { useEditorStore } from "@/lib/store/editorStore";
import { beginGesture, endGesture } from "@/lib/store/history";

import { focusPrimaryField } from "../properties/primaryField";
import { endSnapSession, snapDrag, startSnapSession } from "../snapSession";

/**
 * Props shared by every element's root Konva Group: position, selection, drag, and
 * resize/rotate. Size is never kept as Konva scale. During a transform, the scale is
 * folded into the element on every frame (see `transformElement` for the per-type
 * rules), so text and strokes never look stretched.
 *
 * Each drag or transform is wrapped in a gesture, so it becomes one undo step.
 */
export function useNodeHandlers(element: PosterElement) {
  const updateElement = useEditorStore((s) => s.updateElement);
  const selectElement = useEditorStore((s) => s.selectElement);

  const commitNode = (node: Konva.Node) => {
    // Read the latest size from the store, not from this render: several transform
    // frames can fire before React re-renders, and each one resets the node's scale.
    const current = useEditorStore.getState().document.elements.find((el) => el.id === element.id);
    if (!current) return;
    const patch = transformElement(current, {
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      scaleX: node.scaleX(),
      scaleY: node.scaleY(),
    });
    node.scale({ x: 1, y: 1 });
    updateElement(element.id, patch);
  };

  return {
    id: element.id,
    name: "element",
    x: element.x,
    y: element.y,
    rotation: element.rotation,
    draggable: !element.locked,
    onMouseDown: () => selectElement(element.id),
    onTouchStart: () => selectElement(element.id),
    // Double-click jumps to the element's main field (text, amount, QR link) in the panel.
    onDblClick: focusPrimaryField,
    onDblTap: focusPrimaryField,
    onDragStart: () => {
      beginGesture("canvas");
      startSnapSession(element.id);
    },
    // Snap to the page and other elements while dragging (Alt/Option skips it).
    onDragMove: (e: KonvaEventObject<DragEvent>) => snapDrag(e.target, element, e.evt.altKey),
    onDragEnd: (e: KonvaEventObject<DragEvent>) => {
      commitNode(e.target);
      endSnapSession();
      endGesture();
    },
    onTransformStart: () => {
      beginGesture("canvas");
      startSnapSession(element.id);
    },
    onTransform: (e: KonvaEventObject<Event>) => commitNode(e.target),
    onTransformEnd: (e: KonvaEventObject<Event>) => {
      commitNode(e.target);
      endSnapSession();
      endGesture();
    },
  };
}
