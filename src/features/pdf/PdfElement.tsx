import type { PosterElement } from "@/lib/document/schema";

import { PdfImage } from "./PdfImage";
import { PdfLabel } from "./PdfLabel";
import { PdfPrice } from "./PdfPrice";
import { PdfQr } from "./PdfQr";
import { PdfShape } from "./PdfShape";
import { PdfText } from "./PdfText";
import type { ResolvedImages } from "./resolvedImages";

/**
 * Draws one element. An image box without a stored image draws nothing; the export is
 * blocked before that can happen (see exportProblems.ts).
 */
export function PdfElement({
  element,
  images,
}: {
  element: PosterElement;
  images: ResolvedImages;
}) {
  switch (element.type) {
    case "text":
      return <PdfText element={element} />;
    case "price":
      return <PdfPrice element={element} />;
    case "label":
      return <PdfLabel element={element} />;
    case "shape":
      return <PdfShape element={element} />;
    case "qr":
      return <PdfQr element={element} />;
    case "image": {
      const image = element.assetId ? images.get(element.assetId) : undefined;
      return image ? <PdfImage element={element} image={image} /> : null;
    }
  }
}
