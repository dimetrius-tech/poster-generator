import { Document, Page } from "@react-pdf/renderer";

import type { PosterDocument } from "@/lib/document/schema";

import { printableElements } from "./layout";
import { PdfElement } from "./PdfElement";

/**
 * The poster as a react-pdf document: the second renderer of the poster document.
 * A pure function of the document, like the canvas; one page at the poster's size.
 */
export function PosterPdf({ document }: { document: PosterDocument }) {
  const { page } = document;
  return (
    <Document title={document.name} creator="Poster Generator" producer="Poster Generator">
      <Page size={[page.width, page.height]} style={{ backgroundColor: page.background }}>
        {printableElements(document.elements).map((el) => (
          <PdfElement key={el.id} element={el} />
        ))}
      </Page>
    </Document>
  );
}
