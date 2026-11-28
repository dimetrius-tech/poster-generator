"use client";

import { Group, Line, Rect, Text } from "react-konva";

import type { ImageElement } from "@/lib/document/schema";
import { DEFAULT_FONT_FAMILY } from "@/lib/fonts/registry";

import type { useNodeHandlers } from "./useNodeHandlers";

/** A grey box with a small mountain icon and a label. */
export function ImagePlaceholder({
  element,
  handlers,
  label,
}: {
  element: ImageElement;
  handlers: ReturnType<typeof useNodeHandlers>;
  label: string;
}) {
  const { width: w, height: h } = element;
  const icon = Math.min(w, h) * 0.25;
  const cx = w / 2;
  const cy = h / 2 - icon * 0.3;

  return (
    <Group {...handlers}>
      <Rect width={w} height={h} fill="#f3f4f6" stroke="#9ca3af" strokeWidth={1} dash={[6, 4]} />
      <Line
        points={[
          cx - icon / 2,
          cy + icon / 3,
          cx - icon / 6,
          cy - icon / 6,
          cx + icon / 12,
          cy + icon / 8,
          cx + icon / 4,
          cy,
          cx + icon / 2,
          cy + icon / 3,
        ]}
        closed
        fill="#d1d5db"
        listening={false}
      />
      <Text
        y={cy + icon / 2}
        width={w}
        text={label}
        align="center"
        fontFamily={DEFAULT_FONT_FAMILY}
        fontSize={Math.max(10, Math.min(18, icon * 0.4))}
        fill="#6b7280"
        listening={false}
      />
    </Group>
  );
}
