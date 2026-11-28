import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { deleteAssets, getAsset, listAssetIds, putAsset } from "./assets";

describe("asset storage (IndexedDB)", () => {
  it("stores, reads and deletes image assets", async () => {
    const blob = new Blob(["png bytes"], { type: "image/png" });
    const id = await putAsset({ blob, width: 10, height: 20, type: "image/png" });

    const asset = await getAsset(id);
    expect(asset).toMatchObject({ width: 10, height: 20, type: "image/png" });
    expect(await listAssetIds()).toContain(id);

    await deleteAssets([id]);
    expect(await getAsset(id)).toBeUndefined();
  });
});
