import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { createDocument, createElement } from "@/lib/document/factories";
import type { ImageElement, PosterDocument } from "@/lib/document/schema";

import { getAsset, putAsset } from "./assets";
import {
  deleteDraft,
  duplicateDraft,
  getThumbnail,
  listDrafts,
  loadDraft,
  orphanedAssets,
  renameDraft,
  saveDraft,
  saveThumbnail,
} from "./drafts";

function image(assetId: string | null, id?: string): ImageElement {
  const el = createElement("image", { width: 500, height: 500 });
  if (el.type !== "image") throw new Error("expected an image element");
  return { ...el, assetId, ...(id ? { id } : {}) };
}

function posterWithImage(assetId: string | null): PosterDocument {
  return { ...createDocument(), elements: [image(assetId)] };
}

beforeEach(() => {
  localStorage.clear();
});

describe("drafts", () => {
  it("saves, lists (newest first) and loads drafts", () => {
    const a = { ...createDocument(), name: "Old" };
    const b = { ...createDocument(), name: "New" };
    saveDraft(a, 1000);
    saveDraft(b, 2000);
    expect(listDrafts().map((d) => d.name)).toEqual(["New", "Old"]);
    expect(loadDraft(a.id)).toEqual({ ok: true, document: a });
  });

  it("updates the index entry when a draft is saved again", () => {
    const doc = createDocument();
    saveDraft(doc, 1000);
    saveDraft({ ...doc, name: "Renamed" }, 3000);
    expect(listDrafts()).toEqual([{ id: doc.id, name: "Renamed", updatedAt: 3000 }]);
  });

  it("reports missing and damaged drafts instead of throwing", () => {
    expect(loadDraft("nope")).toMatchObject({ ok: false, reason: "missing" });
    localStorage.setItem("poster-generator:draft:bad", "{not json");
    expect(loadDraft("bad")).toMatchObject({ ok: false, reason: "invalid" });
    localStorage.setItem("poster-generator:draft:old", JSON.stringify({ version: 99 }));
    expect(loadDraft("old")).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("survives a corrupted index", () => {
    localStorage.setItem("poster-generator:drafts", "garbage");
    expect(listDrafts()).toEqual([]);
  });

  it("renames and duplicates", () => {
    const doc = { ...createDocument(), name: "Sale" };
    saveDraft(doc);
    renameDraft(doc.id, "  Summer sale ");
    const copyId = duplicateDraft(doc.id)!;
    expect(loadDraft(doc.id)).toMatchObject({ ok: true, document: { name: "Summer sale" } });
    expect(loadDraft(copyId)).toMatchObject({ ok: true, document: { name: "Summer sale (copy)" } });
    expect(copyId).not.toBe(doc.id);
  });
});

describe("deleting drafts cleans up images", () => {
  it("finds images no other draft uses", () => {
    const removed = posterWithImage("a");
    removed.elements.push(image("b", "x"));
    expect(orphanedAssets(removed, [posterWithImage("b")])).toEqual(["a"]);
  });

  it("deletes the draft, its thumbnail and its unshared images", async () => {
    const blob = new Blob(["img"], { type: "image/png" });
    const shared = await putAsset({ blob, width: 1, height: 1, type: "image/png" });
    const own = await putAsset({ blob, width: 1, height: 1, type: "image/png" });

    const doomed = posterWithImage(own);
    doomed.elements.push(image(shared, "second"));
    const keeper = posterWithImage(shared);
    saveDraft(doomed);
    saveDraft(keeper);
    await saveThumbnail(doomed.id, new Blob(["thumb"]));

    await deleteDraft(doomed.id);

    expect(loadDraft(doomed.id)).toMatchObject({ ok: false, reason: "missing" });
    expect(listDrafts().map((d) => d.id)).toEqual([keeper.id]);
    expect(await getThumbnail(doomed.id)).toBeUndefined();
    expect(await getAsset(own)).toBeUndefined(); // only the deleted draft used it
    expect(await getAsset(shared)).toBeDefined(); // the other draft still needs it
  });
});
