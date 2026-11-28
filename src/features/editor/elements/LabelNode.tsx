"use client";

import type Konva from "konva";
import { useRef } from "react";
import { Group, Rect, Text } from "react-konva";

import type { LabelElement } from "@/lib/document/schema";

import { useAutoSize } from "./useAutoSize";
import { useNodeHandlers } from "./useNodeHandlers";

/** Fixed width; the height (text + padding) grows with the content, like TextNode. */
export function LabelNode({ element }: { element: LabelElement }) {
  const handlers = useNodeHandlers(element);
  const textRef = useRef<Konva.Text>(null);
  useAutoSize(element, textRef, { width: false, height: true });

  return (
    <Group {...handlers}>
      <Rect
        width={element.width}
        height={element.height}
        fill={element.backgroundColor}
        cornerRadius={element.cornerRadius}
      />
      <Text
        ref={textRef}
        width={element.width}
        padding={element.padding}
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
