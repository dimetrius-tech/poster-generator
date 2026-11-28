import { temporal } from "zundo";
import { create } from "zustand";

import { duplicate } from "@/lib/document/duplicate";
import { createDocument, createElement } from "@/lib/document/factories";
import {
  pageSchema,
  posterElementSchema,
  type ElementType,
  type Orientation,
  type PageSizeId,
  type PosterDocument,
  type PosterElement,
} from "@/lib/document/schema";
import { reorder, type ReorderDirection } from "@/lib/document/zOrder";
import { initialImageSize } from "@/lib/images/imageFit";
import { alignToPage, type PageAlignment } from "@/lib/layout/align";
import { resizeDesign } from "@/lib/layout/resizePage";

import { endGesture, groupGestures } from "./history";

/**
 * Fields that can be patched on an element. `id` and `type` never change.
 * Distributes over the union, so type-specific fields (e.g. `text`, `amount`) are allowed.
 */
export type ElementPatch = PosterElement extends infer E
  ? E extends PosterElement
    ? Partial<Omit<E, "id" | "type">>
    : never
  : never;

export type UpdateOptions = {
  /**
   * `false` keeps the change out of undo history. Used for sizes Konva measures from
   * text: re-measuring after an undo must not erase the redo history.
   */
  track?: boolean;
};

export type EditorState = {
  /** The poster. The only part tracked by undo/redo. */
  document: PosterDocument;
  /** UI state, kept outside the document (not part of undo history). */
  selectedId: string | null;

  /** Adds a new element with defaults, selects it, and returns its id. */
  addElement: (type: ElementType) => string;
  /**
   * Adds an image element for a stored asset, sized to the image's proportions (at most
   * 60 % of the page) and centred on `at` (or the page). Selects it and returns its id.
   */
  addImageElement: (
    asset: { assetId: string; width: number; height: number },
    at?: { x: number; y: number },
  ) => string;
  /** Merges `patch` into an element. Ignored (with a dev warning) if the result is invalid. */
  updateElement: (id: string, patch: ElementPatch, options?: UpdateOptions) => void;
  deleteElement: (id: string) => void;
  /** Copies an element on top of the stack, selects the copy, and returns its id. */
  duplicateElement: (id: string) => string | null;
  reorderElement: (id: string, direction: ReorderDirection) => void;
  setPageBackground: (color: string) => void;
  /** Changes the page size/orientation and scales the design to fit (one undo step). */
  setPageSize: (size: PageSizeId, orientation: Orientation) => void;
  /** Moves an element so its visible box touches a page edge or centre line. */
  alignElement: (id: string, alignment: PageAlignment) => void;
  renameDocument: (name: string) => void;
  selectElement: (id: string | null) => void;
};

type TrackedState = Pick<EditorState, "document">;

/**
 * Counts recorded history steps (plus undo/redo). It changes on every real edit, but
 * not on untracked writes such as sizes measured from text.
 */
let historyVersion = 0;

/**
 * The design before a chain of page-size changes. Each change is computed from this
 * original instead of the previous result, so switching to landscape and back (or
 * A4 → Letter → A4) restores the design exactly instead of shrinking it each time.
 * Any real edit or undo/redo in between ends the chain.
 */
let resizeChain: { original: PosterDocument; version: number } | null = null;

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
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

      addImageElement: ({ assetId, width, height }, at) => {
        const { document } = get();
        const { page } = document;
        const base = createElement("image", page, document.elements);
        const size = initialImageSize(
          { width, height },
          { width: page.width * 0.6, height: page.height * 0.6 },
        );
        const center = at ?? { x: page.width / 2, y: page.height / 2 };
        const element = {
          ...base,
          ...size,
          x: Math.round((center.x - size.width / 2) * 100) / 100,
          y: Math.round((center.y - size.height / 2) * 100) / 100,
          assetId,
        };
        set({
          document: { ...document, elements: [...document.elements, element] },
          selectedId: element.id,
        });
        return element.id;
      },

      updateElement: (id, patch, options) => {
        const { document } = get();
        const current = document.elements.find((el) => el.id === id);
        if (!current) return;

        // Validate the merged element, so the document can never become invalid.
        // Parsing also drops fields that don't belong to this element type.
        const result = posterElementSchema.safeParse({ ...current, ...patch });
        if (!result.success) {
          if (process.env.NODE_ENV !== "production") {
            console.warn("Ignored invalid element update", patch, result.error.issues);
          }
          return;
        }
        // Nothing actually changed: don't create a new document (and an empty undo step).
        if (shallowEqual(result.data, current)) return;

        const apply = () =>
          set({
            document: {
              ...document,
              elements: document.elements.map((el) => (el.id === id ? result.data : el)),
            },
          });

        if (options?.track === false) {
          const history = useEditorStore.temporal.getState();
          const wasTracking = history.isTracking;
          history.pause();
          apply();
          if (wasTracking) history.resume();
        } else {
          apply();
        }
      },

      deleteElement: (id) =>
        set(({ document, selectedId }) => ({
          document: { ...document, elements: document.elements.filter((el) => el.id !== id) },
          selectedId: selectedId === id ? null : selectedId,
        })),

      duplicateElement: (id) => {
        const { document } = get();
        const original = document.elements.find((el) => el.id === id);
        if (!original) return null;
        const copy = duplicate(original, document.elements);
        set({
          document: { ...document, elements: [...document.elements, copy] },
          selectedId: copy.id,
        });
        return copy.id;
      },

      reorderElement: (id, direction) => {
        const { document } = get();
        const elements = reorder(document.elements, id, direction);
        // reorder() keeps unchanged elements as the same objects, so this detects a no-op
        // (e.g. "bring forward" on the top element).
        if (elements.every((el, i) => el === document.elements[i])) return;
        set({ document: { ...document, elements } });
      },

      setPageBackground: (color) => {
        const { document } = get();
        const page = pageSchema.safeParse({ ...document.page, background: color });
        if (!page.success || page.data.background === document.page.background) return;
        set({ document: { ...document, page: page.data } });
      },

      setPageSize: (size, orientation) => {
        const { document } = get();
        if (document.page.size === size && document.page.orientation === orientation) return;

        const original =
          resizeChain && resizeChain.version === historyVersion ? resizeChain.original : document;
        const backToOriginal =
          original.page.size === size && original.page.orientation === orientation;
        set({ document: backToOriginal ? original : resizeDesign(original, size, orientation) });
        // Read the version after `set`: recording this change bumps it.
        resizeChain = { original, version: historyVersion };
      },

      alignElement: (id, alignment) => {
        const { document, updateElement } = get();
        const element = document.elements.find((el) => el.id === id);
        if (element) updateElement(id, alignToPage(element, document.page, alignment));
      },

      renameDocument: (name) => {
        const { document } = get();
        const next = name.trim() || "Untitled poster";
        if (next === document.name) return;
        set({ document: { ...document, name: next } });
      },

      selectElement: (id) => set({ selectedId: id }),
    }),
    {
      // Only the document is history; selection changes never create undo steps.
      partialize: (state): TrackedState => ({ document: state.document }),
      equality: (past, current) => past.document === current.document,
      limit: 100,
      handleSet: (record) => groupGestures(record),
      onSave: () => {
        historyVersion++;
      },
    },
  ),
);

/**
 * Undo/redo, plus clearing a selection that points at an element that no longer exists.
 * Any open gesture is closed first, so the next change starts a fresh undo step.
 */
export function undo() {
  endGesture();
  historyVersion++;
  useEditorStore.temporal.getState().undo();
  dropStaleSelection();
}

export function redo() {
  endGesture();
  historyVersion++;
  useEditorStore.temporal.getState().redo();
  dropStaleSelection();
}

function dropStaleSelection() {
  const { document, selectedId, selectElement } = useEditorStore.getState();
  if (selectedId && !document.elements.some((el) => el.id === selectedId)) selectElement(null);
}

/** Elements are flat objects of primitives, so a shallow comparison is exact. */
function shallowEqual(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

/**
 * Elements in drawing order (lowest zIndex first). A plain helper, not a store selector:
 * it returns a new array, so call it inside `useMemo` on `document.elements`.
 */
export const sortByZIndex = (elements: readonly PosterElement[]): PosterElement[] =>
  [...elements].sort((a, b) => a.zIndex - b.zIndex);

/**
 * Replaces the poster (opening a draft or starting a new one). Not an undoable change:
 * the undo history is cleared, so undo can't jump back into a different poster.
 */
export function loadDocument(document: PosterDocument) {
  endGesture();
  const history = useEditorStore.temporal.getState();
  history.pause();
  useEditorStore.setState({ document, selectedId: null });
  history.resume();
  history.clear();
  resizeChain = null;
}
