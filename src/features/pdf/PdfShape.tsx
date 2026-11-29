import { Ellipse, Rect, Svg, View } from "@react-pdf/renderer";

import type { ShapeElement } from "@/lib/document/schema";

import { clampRadius, pdfBox } from "./layout";

/**
 * A rectangle or ellipse, like ShapeNode. As in Konva, the stroke is centred on the
 * outline, so half of it lies outside the box: the drawing area is grown by the stroke
 * width so that half isn't cut off.
 */
export function PdfShape({ element }: { element: ShapeElement }) {
  const { width, height } = element;
  const sw = element.strokeWidth;
  const stroke = sw > 0 ? { stroke: element.stroke, strokeWidth: sw } : {};

  return (
    <View style={pdfBox(element)}>
      <Svg
        width={width + sw}
        height={height + sw}
        viewBox={`0 0 ${width + sw} ${height + sw}`}
        style={{ position: "absolute", left: -sw / 2, top: -sw / 2 }}
      >
        {element.shape === "ellipse" ? (
          <Ellipse
            cx={sw / 2 + width / 2}
            cy={sw / 2 + height / 2}
            rx={width / 2}
            ry={height / 2}
            fill={element.fill}
            {...stroke}
          />
        ) : (
          <Rect
            x={sw / 2}
            y={sw / 2}
            width={width}
            height={height}
            rx={clampRadius(element.cornerRadius, width, height)}
            fill={element.fill}
            {...stroke}
          />
        )}
      </Svg>
    </View>
  );
}
