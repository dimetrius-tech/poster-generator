import type Konva from "konva";

import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

import { capturePage } from "./canvasStage";
import { imagesLoaded } from "./elements/useAssetImage";

/**
 * Konva draws to a <canvas>, so end-to-end tests can't find elements in the DOM.
 * When the app is built with NEXT_PUBLIC_E2E=1 (only the Playwright build), we expose
 * the store and a few geometry helpers on `window`. Normal builds never include this:
 * Next.js inlines the env var at build time, so the branch is removed as dead code.
 */
export type EditorTestHooks = {
  store: typeof useEditorStore;
  /** UI state: snapping toggle and the guides currently drawn. */
  ui: typeof useUiStore;
  /** Bounding box of an element in page (CSS pixel) coordinates. */
  getElementRect: (id: string) => { x: number; y: number; width: number; height: number } | null;
  /** The page's bounding box in page coordinates. */
  getPageRect: () => { x: number; y: number; width: number; height: number } | null;
  /** Centre of a Transformer handle, e.g. "bottom-right" or "rotater", in page coordinates. */
  getHandlePosition: (name: string) => { x: number; y: number } | null;
  /** Resolves when every image on the canvas has loaded and been drawn. */
  canvasSettled: () => Promise<void>;
  /** The page drawn by Konva as a PNG data URL, `width` pixels wide. */
  capturePage: (width: number) => string | null;
};

declare global {
  interface Window {
    __editor?: EditorTestHooks;
  }
}

export function exposeTestHooks(stage: Konva.Stage | null): (() => void) | undefined {
  if (process.env.NEXT_PUBLIC_E2E !== "1" || !stage) return undefined;

  const toPage = (x: number, y: number) => {
    const box = stage.container().getBoundingClientRect();
    return { x: box.left + x, y: box.top + y };
  };

  const hooks: EditorTestHooks = {
    store: useEditorStore,
    ui: useUiStore,
    getElementRect: (id) => {
      const node = stage.findOne(`#${id}`);
      if (!node) return null;
      const rect = node.getClientRect();
      return { ...toPage(rect.x, rect.y), width: rect.width, height: rect.height };
    },
    getPageRect: () => {
      const node = stage.findOne(".page");
      if (!node) return null;
      const rect = node.getClientRect({ skipShadow: true });
      return { ...toPage(rect.x, rect.y), width: rect.width, height: rect.height };
    },
    capturePage,
    canvasSettled: async () => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      // Two frames: React renders the loaded images, then Konva draws them.
      await frame();
      await imagesLoaded();
      await frame();
      await frame();
      stage.draw();
    },
    getHandlePosition: (name) => {
      const transformer = stage.findOne<Konva.Transformer>(".selection-transformer");
      const handle = transformer?.findOne(`.${name}`);
      if (!handle) return null;
      const rect = handle.getClientRect();
      return toPage(rect.x + rect.width / 2, rect.y + rect.height / 2);
    },
  };
  window.__editor = hooks;
  return () => {
    // Only remove our own hooks, in case another editor instance has installed its own
    // in the meantime (the editor gets a new instance per poster, see EditorSession).
    if (window.__editor === hooks) delete window.__editor;
  };
}
