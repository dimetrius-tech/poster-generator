"use client";

import { Group, Label, Layer, Line, Tag, Text } from "react-konva";

import { DEFAULT_FONT_FAMILY } from "@/lib/fonts/registry";
import type { SpacingMarker } from "@/lib/layout/spacing";
import { useUiStore } from "@/lib/store/uiStore";

const GUIDE_COLOR = "#ec4899";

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

/** A gap: a line with end ticks and a "24 pt" label in the middle. */
function SpacingMarkerShape({ marker: m, zoom }: { marker: SpacingMarker; zoom: number }) {
  const tick = 4 / zoom;
  const horizontal = m.axis === "x";
  const point = (along: number, across: number) =>
    horizontal ? [along, m.at + across] : [m.at + across, along];
  const mid = (m.from + m.to) / 2;
  const [labelX, labelY] = point(mid, 0) as [number, number];
  const text = `${Math.round(m.gap)} pt`;
  // Centre the label on the marker. An estimate is enough: 11 px Inter is ~6 px per character.
  const labelWidth = text.length * 6 + 6;
  const labelHeight = 17;

  return (
    <Group>
      <Line
        points={[...point(m.from, 0), ...point(m.to, 0)]}
        stroke={GUIDE_COLOR}
        strokeWidth={1 / zoom}
      />
      <Line
        points={[...point(m.from, -tick), ...point(m.from, tick)]}
        stroke={GUIDE_COLOR}
        strokeWidth={1 / zoom}
      />
      <Line
        points={[...point(m.to, -tick), ...point(m.to, tick)]}
        stroke={GUIDE_COLOR}
        strokeWidth={1 / zoom}
      />
      <Label
        x={labelX}
        y={labelY}
        offsetX={labelWidth / 2}
        offsetY={labelHeight / 2}
        scaleX={1 / zoom}
        scaleY={1 / zoom}
      >
        <Tag fill={GUIDE_COLOR} cornerRadius={3} pointerDirection="none" />
        <Text
          text={text}
          fontFamily={DEFAULT_FONT_FAMILY}
          fontSize={11}
          padding={3}
          fill="#ffffff"
        />
      </Label>
    </Group>
  );
}
