import { pdf } from "@react-pdf/renderer";

import { assetIdsOf } from "@/lib/document/assetIds";
import { fileSlug } from "@/lib/document/fileSlug";
import type { PosterDocument } from "@/lib/document/schema";
import { downloadFile } from "@/lib/downloadFile";
import { getAsset } from "@/lib/storage/assets";

import { findExportProblems, type ExportProblem } from "./exportProblems";
import { registerPdfFonts } from "./fonts";
import { PosterPdf } from "./PosterPdf";

/** Asset ids the document uses that are no longer in storage. */
export async function findMissingAssets(document: PosterDocument): Promise<Set<string>> {
  const missing = new Set<string>();
  for (const id of assetIdsOf(document)) {
    if (!(await getAsset(id).catch(() => undefined))) missing.add(id);
  }
  return missing;
}

export type ExportResult =
  { ok: true } | { ok: false; problems: ExportProblem[]; missingAssets: Set<string> };

/**
 * Checks the poster, then renders it with react-pdf and downloads it as
 * "<poster-name>.pdf". Runs in the browser: this module (and react-pdf, which is
 * large) is loaded only when someone exports.
 */
export async function exportPdf(document: PosterDocument): Promise<ExportResult> {
  const missingAssets = await findMissingAssets(document);
  const problems = findExportProblems(document, (id) => !missingAssets.has(id));
  if (problems.length > 0) return { ok: false, problems, missingAssets };

  registerPdfFonts((src) => new URL(src, window.location.origin).href);
  const blob = await pdf(<PosterPdf document={document} />).toBlob();
  downloadFile(blob, `${fileSlug(document.name)}.pdf`);
  return { ok: true };
}
