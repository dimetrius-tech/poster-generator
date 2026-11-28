import { createStore, del, delMany, get, keys, set, type UseStore } from "idb-keyval";

import { newId } from "@/lib/document/newId";

/**
 * Image blobs live in IndexedDB (via idb-keyval), never in localStorage: photos are
 * large, and localStorage holds only ~5 MB of text. The poster document refers to an
 * asset by its id.
 */
export type Asset = {
  blob: Blob;
  /** Natural size in pixels, needed to fit the image into its box. */
  width: number;
  height: number;
  /** MIME type: always image/png or image/jpeg (other formats are converted on upload). */
  type: "image/png" | "image/jpeg";
};

let store: UseStore | undefined;
// Created lazily: IndexedDB only exists in the browser.
const assetStore = () => (store ??= createStore("poster-generator", "assets"));

export async function putAsset(asset: Asset): Promise<string> {
  const id = newId();
  await set(id, asset, assetStore());
  return id;
}

export async function getAsset(id: string): Promise<Asset | undefined> {
  return get<Asset>(id, assetStore());
}

export async function deleteAsset(id: string): Promise<void> {
  await del(id, assetStore());
}

export async function deleteAssets(ids: readonly string[]): Promise<void> {
  if (ids.length > 0) await delMany([...ids], assetStore());
}

export async function listAssetIds(): Promise<string[]> {
  return (await keys(assetStore())).map(String);
}
