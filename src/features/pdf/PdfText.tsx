import { Text, View } from "@react-pdf/renderer";

import type { TextElement } from "@/lib/document/schema";

import { pdfBox, pdfFontWeight, textOffsetY } from "./layout";
import { PdfRuns } from "./PdfRuns";

/** Wrapped text in a fixed-width box, like TextNode. */
export function PdfText({ element }: { element: TextElement }) {
  return (
    <View style={pdfBox(element, { fixedHeight: false })}>
      <Text
        style={{
          marginTop: textOffsetY(element.fontFamily, element.fontSize, element.lineHeight),
          fontFamily: element.fontFamily,
          fontSize: element.fontSize,
          fontWeight: pdfFontWeight(element.fontWeight),
          color: element.fill,
          textAlign: element.align,
          lineHeight: element.lineHeight,
        }}
      >
        <PdfRuns text={element.text} />
      </Text>
    </View>
  );
}
