import type { PosterDocument } from "./schema";

/** The image asset ids a document uses, each once, in element order. */
export function assetIdsOf(document: PosterDocument): string[] {
  const ids = document.elements.flatMap((el) =>
    el.type === "image" && el.assetId ? [el.assetId] : [],
  );
  return [...new Set(ids)];
}

/** A copy of the document with image asset ids replaced via `map` (unknown ids → null). */
export function remapAssetIds(
  document: PosterDocument,
  map: ReadonlyMap<string, string>,
): PosterDocument {
  return {
    ...document,
    elements: document.elements.map((el) =>
      el.type === "image" && el.assetId ? { ...el, assetId: map.get(el.assetId) ?? null } : el,
    ),
  };
}
