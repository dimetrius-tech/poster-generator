import { pdf } from "@react-pdf/renderer";

import { assetIdsOf } from "@/lib/document/assetIds";
import { fileSlug } from "@/lib/document/fileSlug";
import type { PosterDocument } from "@/lib/document/schema";
import { downloadFile } from "@/lib/downloadFile";
import { blobToDataUrl } from "@/lib/images/dataUrl";
import { getAsset } from "@/lib/storage/assets";

import { findExportProblems, type ExportProblem } from "./exportProblems";
import { registerPdfFonts } from "./fonts";
import { PosterPdf } from "./PosterPdf";
import type { ResolvedImage } from "./resolvedImages";

/**
 * Loads the images the document uses, as data URLs for react-pdf (which can't read
 * IndexedDB). Ids that are no longer in storage come back as `missing`.
 */
export async function resolveImages(document: PosterDocument) {
  const images = new Map<string, ResolvedImage>();
  const missing = new Set<string>();
  for (const id of assetIdsOf(document)) {
    const asset = await getAsset(id).catch(() => undefined);
    if (!asset) {
      missing.add(id);
      continue;
    }
    const src = await blobToDataUrl(asset.blob, asset.type);
    images.set(id, { src, width: asset.width, height: asset.height });
  }
  return { images, missing };
}

export type ExportResult =
  { ok: true } | { ok: false; problems: ExportProblem[]; missingAssets: Set<string> };

/**
 * Checks the poster, then renders it with react-pdf and downloads it as
 * "<poster-name>.pdf". Runs in the browser: this module (and react-pdf, which is
 * large) is loaded only when someone exports.
 */
export async function exportPdf(document: PosterDocument): Promise<ExportResult> {
  const { images, missing } = await resolveImages(document);
  const problems = findExportProblems(document, (id) => !missing.has(id));
  if (problems.length > 0) return { ok: false, problems, missingAssets: missing };

  registerPdfFonts((src) => new URL(src, window.location.origin).href);
  const blob = await pdf(<PosterPdf document={document} images={images} />).toBlob();
  downloadFile(blob, `${fileSlug(document.name)}.pdf`);
  return { ok: true };
}
