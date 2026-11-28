import { createStore, del, get, set, type UseStore } from "idb-keyval";
import { z } from "zod";

import { newId } from "@/lib/document/newId";
import { DocumentParseError, parseDocument } from "@/lib/document/migrations";
import type { PosterDocument } from "@/lib/document/schema";

import { deleteAssets } from "./assets";

/**
 * Drafts are saved in the browser (no account needed):
 * - localStorage holds the poster JSON (one key per draft) and a small index for the
 *   drafts list. Everything read back goes through parseDocument (migration + Zod).
 * - IndexedDB holds images (see assets.ts) and a small thumbnail per draft.
 * A draft's id is its document's id.
 */

const INDEX_KEY = "poster-generator:drafts";
const draftKey = (id: string) => `poster-generator:draft:${id}`;

const draftMetaSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  updatedAt: z.number(),
});
export type DraftMeta = z.infer<typeof draftMetaSchema>;

// idb-keyval allows one object store per database, so thumbnails get their own.
let thumbStore: UseStore | undefined;
const thumbnails = () => (thumbStore ??= createStore("poster-generator-thumbnails", "thumbnails"));

function readIndex(): DraftMeta[] {
  try {
    const parsed = z
      .array(draftMetaSchema)
      .safeParse(JSON.parse(localStorage.getItem(INDEX_KEY) ?? "[]"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function writeIndex(index: DraftMeta[]) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(index));
}

/** All drafts, most recently edited first. */
export function listDrafts(): DraftMeta[] {
  return readIndex().sort((a, b) => b.updatedAt - a.updatedAt);
}

export type LoadResult =
  | { ok: true; document: PosterDocument }
  | { ok: false; reason: "missing" | "invalid"; message: string };

/** Loads and validates a draft. Never throws: corrupt or old data becomes a clear result. */
export function loadDraft(id: string): LoadResult {
  const raw = localStorage.getItem(draftKey(id));
  if (raw === null) return { ok: false, reason: "missing", message: "This draft doesn't exist." };
  try {
    return { ok: true, document: parseDocument(JSON.parse(raw)) };
  } catch (error) {
    const message =
      error instanceof DocumentParseError
        ? error.message
        : "This draft is damaged and can't be opened.";
    return { ok: false, reason: "invalid", message };
  }
}

/**
 * Saves a draft and updates the index. Throws if the browser refuses (e.g. storage is
 * full or disabled); the editor shows that as "Couldn't save".
 */
export function saveDraft(document: PosterDocument, now = Date.now()) {
  localStorage.setItem(draftKey(document.id), JSON.stringify(document));
  const index = readIndex().filter((d) => d.id !== document.id);
  index.push({ id: document.id, name: document.name, updatedAt: now });
  writeIndex(index);
}

export function renameDraft(id: string, name: string) {
  const result = loadDraft(id);
  if (!result.ok) return;
  saveDraft({ ...result.document, name: name.trim() || "Untitled poster" });
}

/** Copies a draft (sharing its images) and returns the copy's id. */
export function duplicateDraft(id: string): string | null {
  const result = loadDraft(id);
  if (!result.ok) return null;
  const copy = { ...result.document, id: newId(), name: `${result.document.name} (copy)` };
  saveDraft(copy);
  return copy.id;
}

/** Image asset ids a document uses. */
export function assetIdsOf(document: PosterDocument): string[] {
  return document.elements.flatMap((el) => (el.type === "image" && el.assetId ? [el.assetId] : []));
}

/** Assets used by `removed` and by none of `remaining`, so they can be deleted. */
export function orphanedAssets(removed: PosterDocument, remaining: PosterDocument[]): string[] {
  const stillUsed = new Set(remaining.flatMap(assetIdsOf));
  return [...new Set(assetIdsOf(removed))].filter((id) => !stillUsed.has(id));
}

/** Deletes a draft, its thumbnail, and images no other draft uses. */
export async function deleteDraft(id: string): Promise<void> {
  const result = loadDraft(id);
  localStorage.removeItem(draftKey(id));
  writeIndex(readIndex().filter((d) => d.id !== id));
  await del(id, thumbnails()).catch(() => undefined);
  if (!result.ok) return;
  const others = listDrafts()
    .map((d) => loadDraft(d.id))
    .flatMap((r) => (r.ok ? [r.document] : []));
  await deleteAssets(orphanedAssets(result.document, others)).catch(() => undefined);
}

export async function saveThumbnail(id: string, blob: Blob): Promise<void> {
  await set(id, blob, thumbnails());
}

export async function getThumbnail(id: string): Promise<Blob | undefined> {
  return get<Blob>(id, thumbnails());
}
