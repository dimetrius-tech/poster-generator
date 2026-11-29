import type { PosterDocument } from "@/lib/document/schema";
import { buildPosterFile, posterFileName } from "@/lib/document/posterFile";
import { downloadFile } from "@/lib/downloadFile";
import { getAsset } from "@/lib/storage/assets";

/** Downloads the poster, with its images, as a `.poster.json` file. */
export async function exportPosterFile(document: PosterDocument): Promise<void> {
  const text = await buildPosterFile(document, getAsset);
  downloadFile(new Blob([text], { type: "application/json" }), posterFileName(document.name));
}
