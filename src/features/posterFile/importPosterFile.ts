import { remapAssetIds } from "@/lib/document/assetIds";
import { newId } from "@/lib/document/newId";
import { MAX_POSTER_FILE_BYTES, parsePosterFile, PosterFileError } from "@/lib/document/posterFile";
import { ImageUploadError } from "@/lib/images/prepareImage";
import { uploadImage } from "@/lib/images/uploadImage";
import { deleteAssets } from "@/lib/storage/assets";
import { saveDraft } from "@/lib/storage/drafts";

/**
 * Imports a `.poster.json` file as a new draft and returns its id. The images get new
 * ids (so they never clash with images already in this browser) and are checked like
 * uploads. Throws PosterFileError with a message for the user; on failure nothing is
 * left behind.
 */
export async function importPosterFile(file: File): Promise<string> {
  if (file.size > MAX_POSTER_FILE_BYTES) {
    throw new PosterFileError("This file is too large to be a poster file.");
  }
  const { document, assets } = parsePosterFile(await file.text());

  const stored: string[] = [];
  try {
    const assetMap = new Map<string, string>();
    for (const [key, blob] of assets) {
      const ext = blob.type === "image/png" ? "png" : "jpg";
      try {
        const { assetId } = await uploadImage(
          new File([blob], `image.${ext}`, { type: blob.type }),
        );
        stored.push(assetId);
        assetMap.set(key, assetId);
      } catch (error) {
        if (error instanceof ImageUploadError) {
          throw new PosterFileError("An image in this poster file couldn't be read.", {
            cause: error,
          });
        }
        throw error;
      }
    }
    // A new id, so importing the same file twice (or into the browser it came from)
    // never overwrites an existing draft.
    const imported = { ...remapAssetIds(document, assetMap), id: newId() };
    try {
      saveDraft(imported);
    } catch (error) {
      throw new PosterFileError(
        "Couldn't save the poster. Your browser storage may be full or disabled.",
        { cause: error },
      );
    }
    return imported.id;
  } catch (error) {
    await deleteAssets(stored).catch(() => undefined);
    throw error;
  }
}
