import { create } from "zustand";

import type { Guide } from "@/lib/layout/snapping";
import type { SpacingMarker } from "@/lib/layout/spacing";

/**
 * Editor UI state that isn't part of the poster: no undo history, not saved with the
 * document. (Kept apart from the editor store so guides changing on every drag frame
 * don't touch the document or its history.)
 */
/** "idle": nothing to save yet (a new, untouched poster). */
export type SaveStatus = "idle" | "saving" | "saved" | "error";

type UiState = {
  snapEnabled: boolean;
  /** Snap guides to draw right now (during a drag or resize). */
  guides: Guide[];
  /** Equal-spacing markers to draw right now (during a drag). */
  spacing: SpacingMarker[];
  /** Autosave state, shown in the header. */
  saveStatus: SaveStatus;
  /** A short message shown over the canvas (e.g. a rejected image drop), or null. */
  notice: string | null;
  /**
   * Set when a PDF export was blocked: the panel then lists what to fix, live, until it's
   * closed. `missingAssets` are image ids found missing from storage at that moment.
   */
  exportCheck: { missingAssets: string[] } | null;
  toggleSnap: () => void;
  setNotice: (notice: string | null) => void;
  setExportCheck: (check: { missingAssets: string[] } | null) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setGuides: (guides: Guide[], spacing?: SpacingMarker[]) => void;
};

/** Shallow equality for lists of flat objects (guides, markers). */
const sameList = <T extends Record<string, unknown>>(a: T[], b: T[]) =>
  a.length === b.length &&
  a.every((item, i) => Object.keys(item).every((key) => item[key] === b[i]![key]));

export const useUiStore = create<UiState>()((set, get) => ({
  snapEnabled: true,
  guides: [],
  spacing: [],
  notice: null,
  exportCheck: null,
  saveStatus: "idle",
  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),
  setNotice: (notice) => set({ notice }),
  setExportCheck: (exportCheck) => set({ exportCheck }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  // Skip identical updates: this runs on every drag frame.
  setGuides: (guides, spacing = []) => {
    const current = get();
    if (!sameList(current.guides, guides) || !sameList(current.spacing, spacing)) {
      set({ guides, spacing });
    }
  },
}));
