import type { PosterDocument } from "@/lib/document/schema";
import { buildPosterFile, posterFileName } from "@/lib/document/posterFile";
import { getAsset } from "@/lib/storage/assets";

/** Downloads the poster, with its images, as a `.poster.json` file. */
export async function exportPosterFile(document: PosterDocument): Promise<void> {
  const text = await buildPosterFile(document, getAsset);
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  try {
    const link = window.document.createElement("a");
    link.href = url;
    link.download = posterFileName(document.name);
    link.click();
  } finally {
    // Revoke after the click has started the download.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
