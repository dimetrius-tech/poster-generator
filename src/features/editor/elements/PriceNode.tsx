"use client";

import { Group, Text } from "react-konva";

import { formatPrice } from "@/lib/document/formatPrice";
import type { PriceElement } from "@/lib/document/schema";

import { useNodeHandlers } from "./useNodeHandlers";

export function PriceNode({ element }: { element: PriceElement }) {
  const handlers = useNodeHandlers(element);
  return (
    <Group {...handlers}>
      <Text
        width={element.width}
        height={element.height}
        text={formatPrice(element.amount, element.currency, element.locale)}
        fontFamily={element.fontFamily}
        fontStyle={element.fontWeight}
        fontSize={element.fontSize}
        lineHeight={element.lineHeight}
        fill={element.fill}
        align={element.align}
        verticalAlign="middle"
        wrap="none"
      />
    </Group>
  );
}
