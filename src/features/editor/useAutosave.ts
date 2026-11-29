"use client";

import { useEffect } from "react";

import type { PosterDocument } from "@/lib/document/schema";
import { notifyDraftsChanged, notifyThumbnailChanged } from "@/features/drafts/useDrafts";
import { saveDraft, saveThumbnail } from "@/lib/storage/drafts";
import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

import { captureThumbnail } from "./canvasStage";

/** Wait this long after the last change before saving, so typing doesn't save per key. */
export const AUTOSAVE_DELAY_MS = 800;

/**
 * Saves the poster to the browser shortly after every change, and right away when the
 * tab is hidden or closed. A new poster is first saved on its first change; then the
 * URL gets `?draft=<id>` so a reload reopens it.
 */
export function useAutosave() {
  useEffect(() => {
    const ui = useUiStore.getState();
    let lastSaved: PosterDocument = useEditorStore.getState().document;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const save = () => {
      clearTimeout(timer);
      timer = undefined;
      const { document } = useEditorStore.getState();
      if (document === lastSaved) return;
      try {
        saveDraft(document);
        lastSaved = document;
        ui.setSaveStatus("saved");
        rememberDraftInUrl(document.id);
        // The drafts list may already be on screen (e.g. this save runs while leaving
        // the editor), so tell it to re-read.
        notifyDraftsChanged();
        // The thumbnail is a nice-to-have: failures are ignored. It must be captured
        // synchronously: the final save runs while the editor is closing, and an async
        // capture would find the canvas already destroyed. Writing it to IndexedDB can
        // finish in the background.
        const thumbnail = captureThumbnail();
        if (thumbnail) {
          void saveThumbnail(document.id, thumbnail)
            .then(() => notifyThumbnailChanged(document.id))
            .catch(() => undefined);
        }
      } catch (error) {
        console.error("Autosave failed", error);
        ui.setSaveStatus("error");
      }
    };

    const unsubscribe = useEditorStore.subscribe((state, previous) => {
      if (state.document === previous.document || state.document === lastSaved) return;
      ui.setSaveStatus("saving");
      clearTimeout(timer);
      timer = setTimeout(save, AUTOSAVE_DELAY_MS);
    });

    // Don't lose the last edits when the tab is closed or hidden.
    const flush = () => {
      if (timer !== undefined) save();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      flush();
      unsubscribe();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
}

/** Adds `?draft=<id>` to the address without a navigation, so a reload reopens the draft. */
function rememberDraftInUrl(id: string) {
  const url = new URL(window.location.href);
  // The final save runs while leaving, when the address may already be another page's.
  if (url.pathname !== "/editor") return;
  if (url.searchParams.get("draft") === id) return;
  url.searchParams.set("draft", id);
  window.history.replaceState(window.history.state, "", url);
}
