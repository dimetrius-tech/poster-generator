import { create } from "zustand";

import type { Guide } from "@/lib/layout/snapping";

/**
 * Editor UI state that isn't part of the poster: no undo history, not saved with the
 * document. (Kept apart from the editor store so guides changing on every drag frame
 * don't touch the document or its history.)
 */
type UiState = {
  snapEnabled: boolean;
  /** Snap guides to draw right now (during a drag or resize). */
  guides: Guide[];
  toggleSnap: () => void;
  setGuides: (guides: Guide[]) => void;
};

const sameGuides = (a: Guide[], b: Guide[]) =>
  a.length === b.length &&
  a.every(
    (g, i) =>
      g.axis === b[i]!.axis &&
      g.position === b[i]!.position &&
      g.start === b[i]!.start &&
      g.end === b[i]!.end,
  );

export const useUiStore = create<UiState>()((set, get) => ({
  snapEnabled: true,
  guides: [],
  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),
  // Skip identical updates: this runs on every drag frame.
  setGuides: (guides) => {
    if (!sameGuides(get().guides, guides)) set({ guides });
  },
}));
