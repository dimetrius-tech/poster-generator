import type Konva from "konva";

import { dataUrlToBlob } from "@/lib/images/dataUrl";

/**
 * The editor's Konva stage, for features that need to render it outside React's
 * event flow (draft thumbnails now, PDF previews later). Set by Canvas on mount.
 */
let current: Konva.Stage | null = null;

export function setCanvasStage(stage: Konva.Stage | null) {
  current = stage;
}

/**
 * Forgets `stage` if it's still the registered one. Another editor instance (the
 * editor gets a new one per poster, see EditorSession) may have registered since.
 */
export function clearCanvasStage(stage: Konva.Stage | null) {
  if (current === stage) current = null;
}

const THUMBNAIL_WIDTH = 320;

/**
 * The page only (no surroundings, handles or guides) as a PNG data URL, `width` pixels
 * wide. Konva draws it afresh at that size, so it's sharp at any width.
 */
export function capturePage(width: number): string | null {
  const stage = current;
  const page = stage?.findOne(".page");
  if (!stage || !page) return null;

  const rect = page.getClientRect({ skipShadow: true });
  const hidden = stage.find(".selection-transformer").filter((node) => node.visible());
  hidden.forEach((node) => node.visible(false));
  try {
    return stage.toDataURL({ ...rect, pixelRatio: width / rect.width, mimeType: "image/png" });
  } catch {
    return null;
  } finally {
    hidden.forEach((node) => node.visible(true));
  }
}

/**
 * A small PNG of the page only: without the grey surroundings, selection handles or
 * snap guides. Synchronous on purpose: it's also called while the editor is closing,
 * when the canvas is about to be destroyed. Returns null if the canvas isn't there.
 */
export function captureThumbnail(): Blob | null {
  const dataUrl = capturePage(THUMBNAIL_WIDTH);
  return dataUrl ? dataUrlToBlob(dataUrl) : null;
}
