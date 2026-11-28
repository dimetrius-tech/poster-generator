"use client";

import { Group, Label, Line, Tag, Text } from "react-konva";

import { DEFAULT_FONT_FAMILY } from "@/lib/fonts/registry";
import type { SpacingMarker } from "@/lib/layout/spacing";

export const GUIDE_COLOR = "#ec4899";

/** A gap: a line with end ticks and a "24 pt" label in the middle. */
export function SpacingMarkerShape({ marker: m, zoom }: { marker: SpacingMarker; zoom: number }) {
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
