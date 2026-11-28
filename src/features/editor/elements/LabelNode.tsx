"use client";

import { Group, Rect, Text } from "react-konva";

import type { LabelElement } from "@/lib/document/schema";

import { useNodeHandlers } from "./useNodeHandlers";

export function LabelNode({ element }: { element: LabelElement }) {
  const handlers = useNodeHandlers(element);
  return (
    <Group {...handlers}>
      <Rect
        width={element.width}
        height={element.height}
        fill={element.backgroundColor}
        cornerRadius={element.cornerRadius}
      />
      <Text
        width={element.width}
        height={element.height}
        padding={element.padding}
        text={element.text}
        fontFamily={element.fontFamily}
        fontStyle={element.fontWeight}
        fontSize={element.fontSize}
        lineHeight={element.lineHeight}
        fill={element.fill}
        align={element.align}
        verticalAlign="middle"
        wrap="none"
        ellipsis
      />
    </Group>
  );
}
