import { Text, View } from "@react-pdf/renderer";

import { formatPrice } from "@/lib/document/formatPrice";
import type { PriceElement } from "@/lib/document/schema";

import { NO_WRAP_SLACK, pdfBox, pdfFontWeight, strikeLine, textOffsetY } from "./layout";
import { PdfRuns } from "./PdfRuns";

/** The formatted price on one line, like PriceNode, optionally struck through. */
export function PdfPrice({ element }: { element: PriceElement }) {
  const box = pdfBox(element, { fixedHeight: false });
  return (
    <View style={{ ...box, width: box.width + NO_WRAP_SLACK }}>
      <Text
        style={{
          marginTop: textOffsetY(element.fontFamily, element.fontSize, element.lineHeight),
          fontFamily: element.fontFamily,
          fontSize: element.fontSize,
          fontWeight: pdfFontWeight(element.fontWeight),
          color: element.fill,
          lineHeight: element.lineHeight,
        }}
      >
        <PdfRuns text={formatPrice(element.amount, element.currency, element.locale)} />
      </Text>
      {element.strikethrough && (
        <View
          style={{
            position: "absolute",
            ...strikeLine(element),
            backgroundColor: element.fill,
          }}
        />
      )}
    </View>
  );
}
