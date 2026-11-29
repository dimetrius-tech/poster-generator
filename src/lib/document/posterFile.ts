import { z } from "zod";

import { blobToDataUrl, dataUrlToBlob } from "@/lib/images/dataUrl";

import { assetIdsOf, remapAssetIds } from "./assetIds";
import { DocumentParseError, parseDocument } from "./migrations";
import type { PosterDocument } from "./schema";

/**
 * A poster file (`.poster.json`) moves a poster between browsers: the document plus
 * its images as data URLs, so a single file is all you need.
 *
 *   { format: "poster-generator", version: 1, document: {…}, assets: { <assetId>: "data:…" } }
 *
 * `version` is the version of this wrapper; the document has its own version and is
 * migrated by parseDocument like any stored poster.
 */
export const POSTER_FILE_FORMAT = "poster-generator";
export const POSTER_FILE_VERSION = 1;
export const POSTER_FILE_EXTENSION = ".poster.json";
/** Bigger files are refused before reading them, to protect memory. */
export const MAX_POSTER_FILE_BYTES = 100 * 1024 * 1024;

export class PosterFileError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "PosterFileError";
  }
}

const imageDataUrl = z.string().regex(/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]*={0,2}$/);

const posterFileSchema = z.object({
  format: z.literal(POSTER_FILE_FORMAT),
  version: z.number().int().positive(),
  document: z.unknown(),
  assets: z.record(z.string().min(1), imageDataUrl),
});

/**
 * Builds the file's JSON text. `loadAsset` returns an image's blob, or undefined if it's
 * gone; a missing image is left out, and shows as an empty image box after import.
 */
export async function buildPosterFile(
  document: PosterDocument,
  loadAsset: (id: string) => Promise<{ blob: Blob; type: string } | undefined>,
): Promise<string> {
  const assets: Record<string, string> = {};
  for (const id of assetIdsOf(document)) {
    const asset = await loadAsset(id);
    if (asset) assets[id] = await blobToDataUrl(asset.blob, asset.type);
  }
  return JSON.stringify({
    format: POSTER_FILE_FORMAT,
    version: POSTER_FILE_VERSION,
    document,
    assets,
  });
}

export type ParsedPosterFile = {
  document: PosterDocument;
  /** The images the document uses, by the asset id the document refers to. */
  assets: Map<string, Blob>;
};

/**
 * Reads a poster file's text. Throws PosterFileError with a message meant for the user
 * if it isn't a poster file, is damaged, or comes from a newer app version.
 */
export function parsePosterFile(text: string): ParsedPosterFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new PosterFileError("This isn't a poster file.");
  }

  // Check the format first, so any other JSON file gets a clear message.
  const format = z.object({ format: z.literal(POSTER_FILE_FORMAT) }).safeParse(json);
  if (!format.success) throw new PosterFileError("This isn't a poster file.");

  const version = (json as { version?: unknown }).version;
  if (typeof version === "number" && version > POSTER_FILE_VERSION) {
    throw new PosterFileError("This poster file was made with a newer version of the app.");
  }

  const file = posterFileSchema.safeParse(json);
  if (!file.success) {
    throw new PosterFileError("This poster file is damaged.", { cause: file.error });
  }

  let document: PosterDocument;
  try {
    document = parseDocument(file.data.document);
  } catch (error) {
    const message =
      error instanceof DocumentParseError && /newer version/.test(error.message)
        ? "This poster file was made with a newer version of the app."
        : "This poster file is damaged.";
    throw new PosterFileError(message, { cause: error });
  }

  const assets = new Map<string, Blob>();
  for (const id of assetIdsOf(document)) {
    const dataUrl = file.data.assets[id];
    if (dataUrl) assets.set(id, dataUrlToBlob(dataUrl));
  }
  // Images whose data is missing become empty image boxes instead of broken links.
  const kept = new Map([...assets.keys()].map((id) => [id, id]));
  return { document: remapAssetIds(document, kept), assets };
}

/** A safe file name for a poster, e.g. "Summer sale!" → "summer-sale.poster.json". */
export function posterFileName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // accents: "Café" → "Cafe"
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "poster"}${POSTER_FILE_EXTENSION}`;
}
