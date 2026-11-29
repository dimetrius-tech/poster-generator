import { Document, Page } from "@react-pdf/renderer";

import type { PosterDocument } from "@/lib/document/schema";

import { printableElements } from "./layout";
import { PdfElement } from "./PdfElement";
import type { ResolvedImages } from "./resolvedImages";

/**
 * The poster as a react-pdf document: the second renderer of the poster document.
 * A pure function of the document (and its images, loaded beforehand), like the
 * canvas; one page at the poster's size.
 */
export function PosterPdf({
  document,
  images = new Map(),
}: {
  document: PosterDocument;
  images?: ResolvedImages;
}) {
  const { page } = document;
  return (
    <Document title={document.name} creator="Poster Generator" producer="Poster Generator">
      <Page size={[page.width, page.height]} style={{ backgroundColor: page.background }}>
        {printableElements(document.elements).map((el) => (
          <PdfElement key={el.id} element={el} images={images} />
        ))}
      </Page>
    </Document>
  );
}
