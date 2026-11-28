"use client";

import { Layer, Line } from "react-konva";

import { useUiStore } from "@/lib/store/uiStore";

const GUIDE_COLOR = "#ec4899";

/**
 * Snap guides, drawn above everything and never clickable. Same transform as the page
 * layer, so guides are in points; the stroke is divided by the zoom to stay 1 px wide.
 */
export function GuidesLayer({ x, y, zoom }: { x: number; y: number; zoom: number }) {
  const guides = useUiStore((s) => s.guides);
  return (
    <Layer x={x} y={y} scaleX={zoom} scaleY={zoom} listening={false}>
      {guides.map((g) => (
        <Line
          key={`${g.axis}-${g.position}-${g.start}-${g.end}`}
          points={
            g.axis === "x"
              ? [g.position, g.start, g.position, g.end]
              : [g.start, g.position, g.end, g.position]
          }
          stroke={GUIDE_COLOR}
          strokeWidth={1 / zoom}
        />
      ))}
    </Layer>
  );
}
