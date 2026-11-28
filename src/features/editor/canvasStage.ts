import type Konva from "konva";

/**
 * The editor's Konva stage, for features that need to render it outside React's
 * event flow (draft thumbnails now, PDF previews later). Set by Canvas on mount.
 */
let current: Konva.Stage | null = null;

export function setCanvasStage(stage: Konva.Stage | null) {
  current = stage;
}

const THUMBNAIL_WIDTH = 320;

/**
 * A small PNG of the page only: without the grey surroundings, selection handles or
 * snap guides. Synchronous on purpose: it's also called while the editor is closing,
 * when the canvas is about to be destroyed. Returns null if the canvas isn't there.
 */
export function captureThumbnail(): Blob | null {
  const stage = current;
  const page = stage?.findOne(".page");
  if (!stage || !page) return null;

  const rect = page.getClientRect({ skipShadow: true });
  const hidden = stage.find(".selection-transformer").filter((node) => node.visible());
  hidden.forEach((node) => node.visible(false));
  try {
    const dataUrl = stage.toDataURL({
      ...rect,
      pixelRatio: THUMBNAIL_WIDTH / rect.width,
      mimeType: "image/png",
    });
    return dataUrlToBlob(dataUrl);
  } catch {
    return null;
  } finally {
    hidden.forEach((node) => node.visible(true));
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64 = ""] = dataUrl.split(",");
  const type = /data:([^;]+)/.exec(header ?? "")?.[1] ?? "image/png";
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type });
}
