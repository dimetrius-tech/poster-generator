"use client";

import { useMemo } from "react";
import { Group, Rect, Shape, Text } from "react-konva";

import { getQrMatrix, QR_ERROR_MESSAGES } from "@/lib/document/qr";
import type { QrElement } from "@/lib/document/schema";
import { DEFAULT_FONT_FAMILY } from "@/lib/fonts/registry";

import { useNodeHandlers } from "./useNodeHandlers";

/** Light margin around the code, in modules. The QR spec asks for 4; 2 is the usual minimum in print. */
const QUIET_ZONE = 2;

export function QrNode({ element }: { element: QrElement }) {
  const handlers = useNodeHandlers(element);
  const result = useMemo(() => getQrMatrix(element.value), [element.value]);

  if (!result.ok) {
    // A value that can't be encoded shows a message in place of the code, never crashes.
    return (
      <Group {...handlers}>
        <Rect
          width={element.width}
          height={element.height}
          fill="#fef2f2"
          stroke="#dc2626"
          strokeWidth={1}
          dash={[4, 3]}
        />
        <Text
          width={element.width}
          height={element.height}
          padding={6}
          text={QR_ERROR_MESSAGES[result.reason]}
          align="center"
          verticalAlign="middle"
          fontFamily={DEFAULT_FONT_FAMILY}
          fontSize={Math.max(8, Math.min(14, element.width / 9))}
          fill="#b91c1c"
          listening={false}
        />
      </Group>
    );
  }

  const { matrix } = result;
  // Keep modules square: fit the code into the smaller side and centre it.
  const side = Math.min(element.width, element.height);
  const moduleSize = side / (matrix.size + QUIET_ZONE * 2);
  const offsetX = (element.width - side) / 2 + QUIET_ZONE * moduleSize;
  const offsetY = (element.height - side) / 2 + QUIET_ZONE * moduleSize;

  return (
    <Group {...handlers}>
      <Rect width={element.width} height={element.height} fill={element.background} />
      <Shape
        fill={element.foreground}
        listening={false}
        sceneFunc={(ctx, shape) => {
          ctx.beginPath();
          for (let row = 0; row < matrix.size; row++) {
            for (let col = 0; col < matrix.size; col++) {
              if (matrix.isDark(row, col)) {
                // Tiny overlap avoids hairline gaps between modules when zoomed.
                ctx.rect(
                  offsetX + col * moduleSize,
                  offsetY + row * moduleSize,
                  moduleSize + 0.05,
                  moduleSize + 0.05,
                );
              }
            }
          }
          ctx.fillShape(shape);
        }}
      />
    </Group>
  );
}
