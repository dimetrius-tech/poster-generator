import { Path, Rect, Svg, View } from "@react-pdf/renderer";

import { getQrMatrix, qrLayout, qrRuns } from "@/lib/document/qr";
import type { QrElement } from "@/lib/document/schema";

import { pdfBox } from "./layout";

/**
 * The QR code as vector shapes, from the same module grid and layout as QrNode. An
 * unreadable value draws nothing: the export is blocked before that can happen.
 */
export function PdfQr({ element }: { element: QrElement }) {
  const result = getQrMatrix(element.value);
  if (!result.ok) return null;

  const { moduleSize: m, offsetX, offsetY } = qrLayout(element, result.matrix);
  const d = qrRuns(result.matrix)
    .map(
      ({ row, col, length }) =>
        `M${offsetX + col * m} ${offsetY + row * m}h${length * m}v${m}h${-length * m}Z`,
    )
    .join("");

  return (
    <View style={pdfBox(element)}>
      <Svg
        width={element.width}
        height={element.height}
        viewBox={`0 0 ${element.width} ${element.height}`}
      >
        <Rect x={0} y={0} width={element.width} height={element.height} fill={element.background} />
        <Path d={d} fill={element.foreground} />
      </Svg>
    </View>
  );
}
