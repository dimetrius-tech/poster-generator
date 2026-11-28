"use client";

import type Konva from "konva";
import { useRef } from "react";
import { Group, Text } from "react-konva";

import type { TextElement } from "@/lib/document/schema";

import { useAutoSize } from "./useAutoSize";
import { useNodeHandlers } from "./useNodeHandlers";

/** Fixed width, height grows with the content (no `height` prop, so Konva measures it). */
export function TextNode({ element }: { element: TextElement }) {
  const handlers = useNodeHandlers(element);
  const textRef = useRef<Konva.Text>(null);
  useAutoSize(element, textRef, { width: false, height: true });

  return (
    <Group {...handlers}>
      <Text
        ref={textRef}
        width={element.width}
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
