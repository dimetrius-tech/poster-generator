"use client";

import { Layer, Line } from "react-konva";

import { useUiStore } from "@/lib/store/uiStore";

import { GUIDE_COLOR, SpacingMarkerShape } from "./SpacingMarkerShape";

/**
 * Snap guides and spacing markers, drawn above everything and never clickable. Same
 * transform as the page layer, so positions are in points; sizes are divided by the
 * zoom so lines stay 1 px and labels stay readable at any zoom.
 */
export function GuidesLayer({ x, y, zoom }: { x: number; y: number; zoom: number }) {
  const guides = useUiStore((s) => s.guides);
  const spacing = useUiStore((s) => s.spacing);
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
      {spacing.map((m) => (
        <SpacingMarkerShape key={`${m.axis}-${m.from}-${m.to}-${m.at}`} marker={m} zoom={zoom} />
      ))}
    </Layer>
  );
}
