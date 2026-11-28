import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDocument } from "@/lib/document/factories";

import { loadDocument, redo, sortByZIndex, undo, useEditorStore } from "./editorStore";
import { beginGesture, endGesture } from "./history";

const store = useEditorStore;
const history = () => store.temporal.getState();
const elements = () => store.getState().document.elements;

beforeEach(() => {
  store.setState({ document: createDocument(), selectedId: null });
  history().clear();
});

afterEach(() => {
  endGesture();
  vi.restoreAllMocks();
});

describe("editorStore actions", () => {
  it("adds an element and selects it", () => {
    const id = store.getState().addElement("text");
    expect(elements()).toHaveLength(1);
    expect(elements()[0]).toMatchObject({ id, type: "text" });
    expect(store.getState().selectedId).toBe(id);
  });

  it("adds an image element sized to the image and centred where it was dropped", () => {
    const id = store
      .getState()
      .addImageElement({ assetId: "asset-1", width: 4000, height: 2000 }, { x: 200, y: 300 });
    const el = elements().find((e) => e.id === id)!;
    const page = store.getState().document.page;
    expect(el).toMatchObject({ type: "image", assetId: "asset-1" });
    expect(el.width).toBeCloseTo(page.width * 0.6, 1); // limited by 60 % of the page
    expect(el.width / el.height).toBeCloseTo(2, 2); // keeps the image's proportions
    expect(el.x + el.width / 2).toBeCloseTo(200, 1);
    expect(el.y + el.height / 2).toBeCloseTo(300, 1);
    expect(store.getState().selectedId).toBe(id);
  });

  it("updates only the targeted element", () => {
    const a = store.getState().addElement("shape");
    const b = store.getState().addElement("shape");
    store.getState().updateElement(a, { x: 5, rotation: 45 });
    const [elA, elB] = elements();
    expect(elA).toMatchObject({ id: a, x: 5, rotation: 45 });
    expect(elB?.id).toBe(b);
    expect(elB?.rotation).toBe(0);
  });

  it("can patch type-specific fields", () => {
    const id = store.getState().addElement("price");
    store.getState().updateElement(id, { amount: 9.5 });
    expect(elements()[0]).toMatchObject({ amount: 9.5 });
  });

  it("rejects updates that would make the element invalid", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const id = store.getState().addElement("shape");
    const before = elements()[0];
    store.getState().updateElement(id, { width: -10 });
    store.getState().updateElement(id, { fill: "red" }); // not a hex color
    expect(elements()[0]).toEqual(before);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("drops fields that belong to another element type", () => {
    const id = store.getState().addElement("text");
    // A price field on a text element: TypeScript allows it (union patch), validation drops it.
    store.getState().updateElement(id, { amount: 5, x: 3 } as never);
    expect(elements()[0]).not.toHaveProperty("amount");
    expect(elements()[0]?.x).toBe(3);
  });

  it("deletes an element and clears its selection", () => {
    const id = store.getState().addElement("qr");
    store.getState().deleteElement(id);
    expect(elements()).toHaveLength(0);
    expect(store.getState().selectedId).toBeNull();
  });

  it("duplicates an element on top and selects the copy", () => {
    const id = store.getState().addElement("label");
    const copyId = store.getState().duplicateElement(id);
    expect(elements()).toHaveLength(2);
    expect(store.getState().selectedId).toBe(copyId);
    expect(sortByZIndex(elements()).at(-1)?.id).toBe(copyId);
  });

  it("reorders elements", () => {
    const a = store.getState().addElement("shape");
    const b = store.getState().addElement("shape");
    store.getState().reorderElement(a, "front");
    expect(sortByZIndex(elements()).map((el) => el.id)).toEqual([b, a]);
  });

  it("sets the page background only to valid colors", () => {
    store.getState().setPageBackground("#ff0000");
    store.getState().setPageBackground("not-a-color");
    expect(store.getState().document.page.background).toBe("#ff0000");
  });

  it("renames the document, falling back to a default for blank names", () => {
    store.getState().renameDocument("  Summer sale  ");
    expect(store.getState().document.name).toBe("Summer sale");
    store.getState().renameDocument("   ");
    expect(store.getState().document.name).toBe("Untitled poster");
  });
});

describe("page size and alignment", () => {
  it("changes the page size, scales the design, and undoes in one step", () => {
    store.getState().addElement("shape");
    const before = elements()[0]!;
    store.getState().setPageSize("A3", "portrait");
    expect(store.getState().document.page.size).toBe("A3");
    expect(elements()[0]!.width).toBeGreaterThan(before.width);
    undo();
    expect(store.getState().document.page.size).toBe("A4");
    expect(elements()[0]).toEqual(before);
  });

  it("switching orientation or size and back restores the design exactly", () => {
    store.getState().addElement("shape");
    store.getState().addElement("text");
    const original = store.getState().document;

    for (let i = 0; i < 3; i++) {
      store.getState().setPageSize("A4", "landscape");
      // The canvas re-measures text after a resize (untracked); that must not break the chain.
      const text = elements().find((el) => el.type === "text")!;
      store.getState().updateElement(text.id, { height: text.height + 1 }, { track: false });
      store.getState().setPageSize("A4", "portrait");
    }
    store.getState().setPageSize("Letter", "portrait");
    store.getState().setPageSize("A3", "landscape");
    store.getState().setPageSize("A4", "portrait");

    expect(store.getState().document.elements).toEqual(original.elements);
  });

  it("a real edit in between keeps the edit and starts a new chain", () => {
    const id = store.getState().addElement("shape");
    store.getState().setPageSize("A4", "landscape");
    store.getState().updateElement(id, { x: 10 }); // the user edits the landscape version
    store.getState().setPageSize("A4", "portrait");
    // Scaled from the edited landscape version: x = 10 × factor (plus centring), not the old x.
    const factor = 595.28 / 841.89;
    expect(elements()[0]!.x).toBeCloseTo(10 * factor, 1);
  });

  it("ignores choosing the current size", () => {
    const steps = history().pastStates.length;
    store.getState().setPageSize("A4", "portrait");
    expect(history().pastStates.length).toBe(steps);
  });

  it("aligns an element to the page", () => {
    const id = store.getState().addElement("shape");
    store.getState().alignElement(id, "left");
    store.getState().alignElement(id, "bottom");
    const el = elements()[0]!;
    expect(el.x).toBe(0);
    expect(el.y + el.height).toBeCloseTo(store.getState().document.page.height, 2);
  });
});

describe("undo history", () => {
  it("undoes and redoes document changes", () => {
    const id = store.getState().addElement("shape");
    store.getState().updateElement(id, { x: 10 });
    undo();
    expect(elements()[0]?.x).not.toBe(10);
    redo();
    expect(elements()[0]?.x).toBe(10);
  });

  it("does not record selection changes", () => {
    const id = store.getState().addElement("shape");
    const steps = history().pastStates.length;
    store.getState().selectElement(null);
    store.getState().selectElement(id);
    expect(history().pastStates.length).toBe(steps);
  });

  it("records a whole gesture as one step", () => {
    const id = store.getState().addElement("shape");
    const startX = elements()[0]!.x;
    const steps = history().pastStates.length;

    beginGesture("canvas");
    for (let i = 1; i <= 20; i++) store.getState().updateElement(id, { x: startX + i });
    endGesture();

    expect(history().pastStates.length).toBe(steps + 1);
    undo();
    expect(elements()[0]?.x).toBe(startX);
  });

  it("keeps measured sizes out of history, so redo survives re-measuring", () => {
    const id = store.getState().addElement("text");
    store.getState().updateElement(id, { text: "Longer text" });
    undo();
    // The canvas re-measures after undo and writes the height untracked…
    store.getState().updateElement(id, { height: 99 }, { track: false });
    // …which must not wipe the redo history.
    expect(history().futureStates.length).toBe(1);
    redo();
    expect(elements()[0]).toMatchObject({ text: "Longer text" });
  });

  it("clears a selection that points at an element removed by undo", () => {
    store.getState().addElement("shape");
    undo();
    expect(elements()).toHaveLength(0);
    expect(store.getState().selectedId).toBeNull();
  });
});

describe("no-op changes create no undo steps", () => {
  it("skips updates that change nothing", () => {
    const id = store.getState().addElement("shape");
    const steps = history().pastStates.length;
    const { x } = elements()[0]!;
    store.getState().updateElement(id, { x });
    store.getState().reorderElement(id, "front"); // already on top
    store.getState().renameDocument("Untitled poster"); // current name
    store.getState().setPageBackground("#ffffff"); // current colour
    expect(history().pastStates.length).toBe(steps);
  });
});

describe("gestures never swallow unrelated actions", () => {
  it("undo closes an open gesture, so the next change is its own step", () => {
    const id = store.getState().addElement("shape");
    beginGesture("field"); // e.g. the colour picker keeps focus after picking
    store.getState().updateElement(id, { fill: "#ff0000" });
    undo();
    // Still "focused", but undo ended the gesture: this change must be recorded.
    store.getState().duplicateElement(id);
    expect(elements()).toHaveLength(2);
    undo();
    expect(elements()).toHaveLength(1); // only the duplicate is undone
  });
});

describe("loadDocument", () => {
  it("replaces the poster, clears the selection and the undo history", () => {
    store.getState().addElement("shape");
    const other = { ...createDocument(), name: "Opened draft" };
    loadDocument(other);
    expect(store.getState().document).toBe(other);
    expect(store.getState().selectedId).toBeNull();
    expect(history().pastStates).toHaveLength(0);
    undo(); // nothing to undo into
    expect(store.getState().document).toBe(other);
  });
});

describe("sortByZIndex", () => {
  it("orders by zIndex without mutating the input", () => {
    const ids = (["text", "shape", "qr"] as const).map((t) => store.getState().addElement(t));
    const list = elements().map((el, i) => ({ ...el, zIndex: [2, 0, 1][i]! }));
    expect(sortByZIndex(list).map((el) => el.id)).toEqual([ids[1], ids[2], ids[0]]);
    expect(list.map((el) => el.id)).toEqual(ids);
  });
});
