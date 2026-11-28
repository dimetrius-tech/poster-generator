import { putAsset } from "@/lib/storage/assets";

import { prepareImage } from "./prepareImage";

/** Validates, converts and stores an uploaded file. Throws ImageUploadError for the user. */
export async function uploadImage(file: File) {
  const asset = await prepareImage(file);
  const assetId = await putAsset(asset);
  return { assetId, width: asset.width, height: asset.height };
}
