import { layerName } from "@/lib/document/layerName";
import { getQrMatrix } from "@/lib/document/qr";
import type { PosterDocument } from "@/lib/document/schema";

export type ExportProblem = { elementId: string; message: string };

/**
 * Element types the PDF can't draw yet. Temporary: images and QR codes are added in
 * the next step of PDF export, and this list goes away then.
 */
const NOT_SUPPORTED_YET = new Set(["image", "qr"]);

/**
 * Visible elements that can't be printed as they are, in layer order (top first, like
 * the layers panel). The export is blocked until this list is empty, so a PDF never
 * silently misses part of the poster. `hasAsset` says whether an image is still stored.
 */
export function findExportProblems(
  document: PosterDocument,
  hasAsset: (assetId: string) => boolean,
): ExportProblem[] {
  const problems: ExportProblem[] = [];
  const elements = document.elements.filter((el) => !el.hidden).sort((a, b) => b.zIndex - a.zIndex);

  for (const el of elements) {
    const problem = (message: string) =>
      problems.push({ elementId: el.id, message: `${layerName(el)}: ${message}` });

    if (el.type === "image") {
      if (!el.assetId) problem("no image yet");
      else if (!hasAsset(el.assetId)) problem("the image is missing, please upload it again");
      else if (NOT_SUPPORTED_YET.has(el.type)) problem("images can't be exported to PDF yet");
    } else if (el.type === "qr") {
      const qr = getQrMatrix(el.value);
      if (!qr.ok) {
        problem(
          qr.reason === "empty"
            ? "add a link or text"
            : qr.reason === "too-long"
              ? "the text is too long for a QR code"
              : "this text can't be encoded",
        );
      } else if (NOT_SUPPORTED_YET.has(el.type)) {
        problem("QR codes can't be exported to PDF yet");
      }
    }
  }
  return problems;
}
