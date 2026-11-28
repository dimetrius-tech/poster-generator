"use client";

import { Ellipse, Group, Rect } from "react-konva";

import type { ShapeElement } from "@/lib/document/schema";

import { useNodeHandlers } from "./useNodeHandlers";

export function ShapeNode({ element }: { element: ShapeElement }) {
  const handlers = useNodeHandlers(element);
  const stroke = element.strokeWidth > 0 ? element.stroke : undefined;

  return (
    <Group {...handlers}>
      {element.shape === "ellipse" ? (
        <Ellipse
          x={element.width / 2}
          y={element.height / 2}
          radiusX={element.width / 2}
          radiusY={element.height / 2}
          fill={element.fill}
          stroke={stroke}
          strokeWidth={element.strokeWidth}
        />
      ) : (
        <Rect
          width={element.width}
          height={element.height}
          fill={element.fill}
          stroke={stroke}
          strokeWidth={element.strokeWidth}
          cornerRadius={element.cornerRadius}
        />
      )}
    </Group>
  );
}
