import { newId } from "@/lib/document/newId";
import { parseDocument } from "@/lib/document/migrations";
import type { PosterDocument } from "@/lib/document/schema";
import { uploadImage } from "@/lib/images/uploadImage";
import { deleteAssets } from "@/lib/storage/assets";
import { assetIdsOf, saveDraft, saveThumbnail } from "@/lib/storage/drafts";
import { TEMPLATE_SOURCES } from "@/templates";

import { templatePreviewUrl, type TemplateId } from "./catalog";

/**
 * Creates a new draft from a starter template and returns its id:
 * 1. the template's images are fetched and stored like uploads (so they survive
 *    offline and work in the PDF export the same way);
 * 2. the document gets a new id and points at the stored images;
 * 3. the template's preview becomes the draft's first thumbnail.
 * If anything fails, images stored so far are removed and the error is thrown.
 */
export async function createFromTemplate(templateId: TemplateId): Promise<string> {
  const source = TEMPLATE_SOURCES[templateId];
  const template = parseDocument(source.document);

  const stored: string[] = [];
  try {
    const assetMap = new Map<string, string>();
    for (const key of new Set(assetIdsOf(template))) {
      const url = source.assets[key];
      if (!url) throw new Error(`Template image "${key}" has no file.`);
      const { assetId } = await uploadImage(await fetchFile(url));
      stored.push(assetId);
      assetMap.set(key, assetId);
    }

    const document: PosterDocument = {
      ...template,
      id: newId(),
      elements: template.elements.map((el) =>
        el.type === "image" && el.assetId ? { ...el, assetId: assetMap.get(el.assetId)! } : el,
      ),
    };
    saveDraft(document);
    // Awaited so the write isn't cut off by the navigation that follows.
    await fetchFile(templatePreviewUrl(templateId))
      .then((file) => saveThumbnail(document.id, file))
      .catch(() => undefined); // only a nice-to-have
    return document.id;
  } catch (error) {
    await deleteAssets(stored).catch(() => undefined);
    throw error;
  }
}

async function fetchFile(url: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Couldn't load ${url} (${response.status}).`);
  const blob = await response.blob();
  const name = url.split("/").pop() ?? "image.png";
  return new File([blob], name, { type: blob.type || "image/png" });
}
