"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { useEffect, useMemo, useRef } from "react";
import { Group, Layer, Rect, Stage } from "react-konva";

import { sortByZIndex, useEditorStore } from "@/lib/store/editorStore";

import { clearCanvasStage, setCanvasStage } from "./canvasStage";
import { GuidesLayer } from "./GuidesLayer";
import { ImageDropZone } from "./ImageDropZone";
import { exposeTestHooks } from "./testHooks";
import { ElementNode } from "./elements/ElementNode";
import { SelectionTransformer } from "./SelectionTransformer";

export const CANVAS_PADDING = 40;

type CanvasProps = {
  /** Visible size of the canvas area, in screen pixels. */
  viewport: { width: number; height: number };
  zoom: number;
};

/**
 * Draws the document with Konva. The layer is scaled by `zoom`, so everything inside
 * it is in PDF points, exactly as stored. When zoomed in, the stage grows past the
 * viewport and the surrounding container scrolls.
 */
export function Canvas({ viewport, zoom }: CanvasProps) {
  const page = useEditorStore((s) => s.document.page);
  const elements = useEditorStore((s) => s.document.elements);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectElement = useEditorStore((s) => s.selectElement);
  const stageRef = useRef<Konva.Stage>(null);

  const visible = useMemo(() => sortByZIndex(elements).filter((el) => !el.hidden), [elements]);
  const selected = visible.find((el) => el.id === selectedId) ?? null;

  const pageWidth = page.width * zoom;
  const pageHeight = page.height * zoom;
  const stageWidth = Math.max(viewport.width, pageWidth + CANVAS_PADDING * 2);
  const stageHeight = Math.max(viewport.height, pageHeight + CANVAS_PADDING * 2);
  const offsetX = (stageWidth - pageWidth) / 2;
  const offsetY = (stageHeight - pageHeight) / 2;

  useEffect(() => exposeTestHooks(stageRef.current), []);
  useEffect(() => {
    const stage = stageRef.current;
    setCanvasStage(stage);
    return () => clearCanvasStage(stage);
  }, []);

  // Clicking empty space (outside the page, or the page background) clears the selection.
  const handlePointerDown = (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
    const target = e.target;
    if (target === target.getStage() || target.hasName("page")) selectElement(null);
  };

  // Screen position → page points, for dropping image files.
  const toPage = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.container().getBoundingClientRect();
    if (!rect) return { x: page.width / 2, y: page.height / 2 };
    return { x: (clientX - rect.left - offsetX) / zoom, y: (clientY - rect.top - offsetY) / zoom };
  };

  return (
    <ImageDropZone toPage={toPage}>
      <Stage
        ref={stageRef}
        width={stageWidth}
        height={stageHeight}
        onMouseDown={handlePointerDown}
        onTouchStart={handlePointerDown}
      >
        <Layer x={offsetX} y={offsetY} scaleX={zoom} scaleY={zoom}>
          <Rect
            name="page"
            width={page.width}
            height={page.height}
            fill={page.background}
            shadowColor="#000000"
            shadowOpacity={0.15}
            shadowBlur={12 / zoom}
            shadowOffsetY={2 / zoom}
          />
          {/* Clip to the page, like the PDF. The selection handles stay outside the clip,
            so an element hanging off the edge can still be grabbed and moved back. */}
          <Group clipX={0} clipY={0} clipWidth={page.width} clipHeight={page.height}>
            {visible.map((element) => (
              <ElementNode key={element.id} element={element} />
            ))}
          </Group>
          <SelectionTransformer selected={selected} zoom={zoom} />
        </Layer>
        <GuidesLayer x={offsetX} y={offsetY} zoom={zoom} />
      </Stage>
    </ImageDropZone>
  );
}
