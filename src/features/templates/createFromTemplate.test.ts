import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ImageElement } from "@/lib/document/schema";
import { deleteAssets, getAsset, listAssetIds } from "@/lib/storage/assets";
import { getThumbnail, listDrafts, loadDraft } from "@/lib/storage/drafts";

import { createFromTemplate } from "./createFromTemplate";

// Decoding images needs a real browser (createImageBitmap), so store the file as is.
vi.mock("@/lib/images/prepareImage", () => ({
  prepareImage: async (file: File) => ({
    blob: file,
    width: 1200,
    height: 1200,
    type: "image/png",
  }),
}));

const fetchMock = vi.fn<typeof fetch>();

function respondWith(failing: string[] = []) {
  fetchMock.mockImplementation(async (input) => {
    const url = String(input);
    if (failing.some((part) => url.includes(part))) return new Response(null, { status: 404 });
    return new Response(new Blob([url], { type: "image/png" }));
  });
}

beforeEach(async () => {
  localStorage.clear();
  await deleteAssets(await listAssetIds());
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

describe("createFromTemplate", () => {
  it("saves a new draft that points at stored copies of the template's images", async () => {
    respondWith();
    const id = await createFromTemplate("electronics-deal");

    const result = loadDraft(id);
    if (!result.ok) throw new Error(result.message);
    expect(result.document.name).toBe("Electronics deal");
    expect(listDrafts().map((d) => d.id)).toEqual([id]);

    const image = result.document.elements.find((el): el is ImageElement => el.type === "image")!;
    expect(image.assetId).not.toMatch(/^template:/);
    expect(await getAsset(image.assetId!)).toMatchObject({ width: 1200, type: "image/png" });
    expect(await listAssetIds()).toEqual([image.assetId]);
    expect(fetchMock).toHaveBeenCalledWith("/templates/headphones.png");
  });

  it("uses the template preview as the first thumbnail", async () => {
    respondWith();
    const id = await createFromTemplate("cafe-special");
    expect(fetchMock).toHaveBeenCalledWith("/templates/previews/cafe-special.png");
    expect(await getThumbnail(id)).toBeDefined();
  });

  it("creates a separate draft each time", async () => {
    respondWith();
    const a = await createFromTemplate("fashion-collection");
    const b = await createFromTemplate("fashion-collection");
    expect(a).not.toBe(b);
    expect(listDrafts()).toHaveLength(2);
    expect(await listAssetIds()).toHaveLength(2);
  });

  it("still works without a preview", async () => {
    respondWith(["/previews/"]);
    const id = await createFromTemplate("cafe-special");
    expect(loadDraft(id).ok).toBe(true);
    expect(await getThumbnail(id)).toBeUndefined();
  });

  it("fails without leaving a draft or stray images when an image can't be loaded", async () => {
    respondWith(["coat.png"]);
    await expect(createFromTemplate("fashion-collection")).rejects.toThrow(/404/);
    expect(listDrafts()).toEqual([]);
    expect(await listAssetIds()).toEqual([]);
  });

  it("removes stored images when the draft can't be saved", async () => {
    respondWith();
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await expect(createFromTemplate("cafe-special")).rejects.toThrow("full");
    expect(await listAssetIds()).toEqual([]);
  });
});
