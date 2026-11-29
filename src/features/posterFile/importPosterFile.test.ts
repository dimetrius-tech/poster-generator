import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDocument, createElement } from "@/lib/document/factories";
import { buildPosterFile, PosterFileError } from "@/lib/document/posterFile";
import type { ImageElement, PosterDocument } from "@/lib/document/schema";
import { ImageUploadError } from "@/lib/images/prepareImage";
import { deleteAssets, listAssetIds } from "@/lib/storage/assets";
import { listDrafts, loadDraft, saveDraft } from "@/lib/storage/drafts";

import { importPosterFile } from "./importPosterFile";

// Decoding images needs a real browser (createImageBitmap). The fake accepts anything
// except blobs containing "broken".
const prepareImage = vi.fn(async (file: File) => {
  if ((await file.text()).includes("broken")) throw new ImageUploadError("bad image");
  return { blob: file, width: 10, height: 10, type: "image/png" as const };
});
vi.mock("@/lib/images/prepareImage", async (original) => ({
  ...(await original<typeof import("@/lib/images/prepareImage")>()),
  prepareImage: (file: File) => prepareImage(file),
}));

function poster(...assetIds: string[]): PosterDocument {
  const doc = createDocument("Imported");
  for (const assetId of assetIds) {
    const el = createElement("image", doc.page, doc.elements) as ImageElement;
    doc.elements.push({ ...el, assetId });
  }
  return doc;
}

async function fileFor(doc: PosterDocument, content: Record<string, string> = {}) {
  const text = await buildPosterFile(doc, async (id) => ({
    blob: new Blob([content[id] ?? `image ${id}`], { type: "image/png" }),
    type: "image/png",
  }));
  return new File([text], "imported.poster.json", { type: "application/json" });
}

beforeEach(async () => {
  localStorage.clear();
  await deleteAssets(await listAssetIds());
});
afterEach(() => vi.restoreAllMocks());

describe("importPosterFile", () => {
  it("saves a new draft with new ids for the poster and its images", async () => {
    const doc = poster("a", "b", "a");
    const id = await importPosterFile(await fileFor(doc));

    expect(id).not.toBe(doc.id);
    const result = loadDraft(id);
    if (!result.ok) throw new Error(result.message);
    const ids = result.document.elements.map((el) => el.type === "image" && el.assetId);
    expect(ids[0]).toBe(ids[2]); // still shared
    expect(ids[0]).not.toBe("a");
    expect(new Set(await listAssetIds())).toEqual(new Set([ids[0], ids[1]]));
    expect(result.document.elements.map((el) => ({ ...el, assetId: null }))).toEqual(
      doc.elements.map((el) => ({ ...el, assetId: null })),
    );
  });

  it("never overwrites an existing draft, even when imported into the same browser", async () => {
    const doc = poster();
    saveDraft(doc);
    const file = await fileFor({ ...doc, name: "Changed" });
    await importPosterFile(file);
    await importPosterFile(file);
    expect(listDrafts()).toHaveLength(3);
    const original = loadDraft(doc.id);
    expect(original.ok && original.document.name).toBe("Imported");
  });

  it("refuses files that are too large before reading them", async () => {
    const file = new File(["{}"], "huge.poster.json");
    Object.defineProperty(file, "size", { value: 200 * 1024 * 1024 });
    const text = vi.spyOn(file, "text");
    await expect(importPosterFile(file)).rejects.toThrow(/too large/);
    expect(text).not.toHaveBeenCalled();
  });

  it("rejects a file with an unreadable image and leaves nothing behind", async () => {
    const file = await fileFor(poster("good", "bad"), { bad: "broken" });
    await expect(importPosterFile(file)).rejects.toThrow(
      new PosterFileError("An image in this poster file couldn't be read."),
    );
    expect(listDrafts()).toEqual([]);
    expect(await listAssetIds()).toEqual([]);
  });

  it("cleans up images when the draft can't be saved", async () => {
    const file = await fileFor(poster("a"));
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await expect(importPosterFile(file)).rejects.toThrow(/storage may be full/);
    expect(await listAssetIds()).toEqual([]);
  });
});
