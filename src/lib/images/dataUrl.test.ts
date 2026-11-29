import { describe, expect, it } from "vitest";

import { blobToDataUrl, dataUrlToBlob } from "./dataUrl";

describe("data URLs", () => {
  it("round-trips every byte value", async () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
    const url = await blobToDataUrl(new Blob([bytes], { type: "image/png" }));
    expect(url).toMatch(/^data:image\/png;base64,/);
    const back = dataUrlToBlob(url);
    expect(back.type).toBe("image/png");
    expect(new Uint8Array(await back.arrayBuffer())).toEqual(bytes);
  });

  it("handles large blobs without overflowing the stack", async () => {
    const bytes = new Uint8Array(3_000_000).fill(7);
    const url = await blobToDataUrl(new Blob([bytes]), "image/jpeg");
    expect(dataUrlToBlob(url).size).toBe(bytes.length);
  });
});
