"use client";

import { Group, Text } from "react-konva";

import type { TextElement } from "@/lib/document/schema";

import { useNodeHandlers } from "./useNodeHandlers";

export function TextNode({ element }: { element: TextElement }) {
  const handlers = useNodeHandlers(element);
  return (
    <Group {...handlers}>
      <Text
        width={element.width}
        height={element.height}
        text={element.text}
        fontFamily={element.fontFamily}
        fontStyle={element.fontWeight}
        fontSize={element.fontSize}
        lineHeight={element.lineHeight}
        fill={element.fill}
        align={element.align}
        wrap="word"
      />
    </Group>
  );
}
