import { Text, View } from "@react-pdf/renderer";

import type { LabelElement } from "@/lib/document/schema";

import { clampRadius, pdfBox, pdfFontWeight, textOffsetY } from "./layout";
import { PdfRuns } from "./PdfRuns";

/** Text on a rounded background with padding, like LabelNode. */
export function PdfLabel({ element }: { element: LabelElement }) {
  return (
    <View style={pdfBox(element)}>
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: element.width,
          height: element.height,
          backgroundColor: element.backgroundColor,
          borderRadius: clampRadius(element.cornerRadius, element.width, element.height),
        }}
      />
      <Text
        style={{
          position: "absolute",
          left: element.padding,
          top:
            element.padding + textOffsetY(element.fontFamily, element.fontSize, element.lineHeight),
          width: element.width - 2 * element.padding,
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
