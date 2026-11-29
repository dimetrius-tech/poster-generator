"use client";

import type Konva from "konva";
import { useRef } from "react";
import { Group, Text } from "react-konva";

import { formatPrice } from "@/lib/document/formatPrice";
import type { PriceElement } from "@/lib/document/schema";

import { useAutoSize } from "./useAutoSize";
import { useNodeHandlers } from "./useNodeHandlers";

/** The box hugs the formatted number: Konva measures both width and height. */
export function PriceNode({ element }: { element: PriceElement }) {
  const handlers = useNodeHandlers(element);
  const textRef = useRef<Konva.Text>(null);
  useAutoSize(element, textRef, { width: true, height: true });

  return (
    <Group {...handlers}>
      <Text
        ref={textRef}
        text={formatPrice(element.amount, element.currency, element.locale)}
        fontFamily={element.fontFamily}
        fontStyle={element.fontWeight}
        fontSize={element.fontSize}
        lineHeight={element.lineHeight}
        fill={element.fill}
        textDecoration={element.strikethrough ? "line-through" : ""}
        wrap="none"
      />
    </Group>
  );
}
