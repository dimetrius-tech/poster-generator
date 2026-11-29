import type { PosterElement } from "@/lib/document/schema";

import { PdfLabel } from "./PdfLabel";
import { PdfPrice } from "./PdfPrice";
import { PdfShape } from "./PdfShape";
import { PdfText } from "./PdfText";

/** Draws one element. Images and QR codes arrive in the next step; until then the
 * export is blocked for posters that have them (see exportProblems.ts). */
export function PdfElement({ element }: { element: PosterElement }) {
  switch (element.type) {
    case "text":
      return <PdfText element={element} />;
    case "price":
      return <PdfPrice element={element} />;
    case "label":
      return <PdfLabel element={element} />;
    case "shape":
      return <PdfShape element={element} />;
    case "image":
    case "qr":
      return null;
  }
}
