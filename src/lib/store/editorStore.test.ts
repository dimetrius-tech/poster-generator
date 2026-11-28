import { beforeEach, describe, expect, it } from "vitest";

import { createDocument } from "@/lib/document/factories";

import { sortByZIndex, useEditorStore } from "./editorStore";

const store = useEditorStore;

beforeEach(() => {
  store.setState({ document: createDocument(), selectedId: null });
});

describe("editorStore", () => {
  it("adds an element and selects it", () => {
    const id = store.getState().addElement("text");
    const { document, selectedId } = store.getState();
    expect(document.elements).toHaveLength(1);
    expect(document.elements[0]).toMatchObject({ id, type: "text" });
    expect(selectedId).toBe(id);
  });

  it("updates only the targeted element", () => {
    const a = store.getState().addElement("shape");
    const b = store.getState().addElement("shape");
    store.getState().updateElement(a, { x: 5, rotation: 45 });
    const [elA, elB] = store.getState().document.elements;
    expect(elA).toMatchObject({ id: a, x: 5, rotation: 45 });
    expect(elB?.id).toBe(b);
    expect(elB?.rotation).toBe(0);
  });

  it("can patch type-specific fields", () => {
    const id = store.getState().addElement("price");
    store.getState().updateElement(id, { amount: 9.5 });
    expect(store.getState().document.elements[0]).toMatchObject({ amount: 9.5 });
  });

  it("selects and deselects", () => {
    const id = store.getState().addElement("qr");
    store.getState().selectElement(null);
    expect(store.getState().selectedId).toBeNull();
    store.getState().selectElement(id);
    expect(store.getState().selectedId).toBe(id);
  });
});

describe("sortByZIndex", () => {
  it("orders by zIndex without mutating the input", () => {
    const ids = (["text", "shape", "qr"] as const).map((t) => store.getState().addElement(t));
    const elements = store.getState().document.elements.map((el, i) => ({
      ...el,
      zIndex: [2, 0, 1][i]!,
    }));
    expect(sortByZIndex(elements).map((el) => el.id)).toEqual([ids[1], ids[2], ids[0]]);
    expect(elements.map((el) => el.id)).toEqual(ids);
  });
});
