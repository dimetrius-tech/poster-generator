import { create } from "zustand";

import { createDocument, createElement } from "@/lib/document/factories";
import type { ElementType, PosterDocument, PosterElement } from "@/lib/document/schema";

/**
 * Fields that can be patched on an element. `id` and `type` never change.
 * Distributes over the union, so type-specific fields (e.g. `text`, `amount`) are allowed.
 */
export type ElementPatch = PosterElement extends infer E
  ? E extends PosterElement
    ? Partial<Omit<E, "id" | "type">>
    : never
  : never;

export type EditorState = {
  /** The poster. Only this part will be tracked by undo/redo (Phase 2). */
  document: PosterDocument;
  /** UI state, kept outside the document. */
  selectedId: string | null;

  /** Adds a new element with defaults, selects it, and returns its id. */
  addElement: (type: ElementType) => string;
  updateElement: (id: string, patch: ElementPatch) => void;
  selectElement: (id: string | null) => void;
};

export const useEditorStore = create<EditorState>()((set, get) => ({
  document: createDocument(),
  selectedId: null,

  addElement: (type) => {
    const { document } = get();
    const element = createElement(type, document.page, document.elements);
    set({
      document: { ...document, elements: [...document.elements, element] },
      selectedId: element.id,
    });
    return element.id;
  },

  updateElement: (id, patch) =>
    set(({ document }) => ({
      document: {
        ...document,
        elements: document.elements.map((el) =>
          // The cast is safe: the patch can't change `type`, so the element keeps its variant.
          el.id === id ? ({ ...el, ...patch } as PosterElement) : el,
        ),
      },
    })),

  selectElement: (id) => set({ selectedId: id }),
}));

/**
 * Elements in drawing order (lowest zIndex first). A plain helper, not a store selector:
 * it returns a new array, so call it inside `useMemo` on `document.elements`.
 */
export const sortByZIndex = (elements: readonly PosterElement[]): PosterElement[] =>
  [...elements].sort((a, b) => a.zIndex - b.zIndex);
