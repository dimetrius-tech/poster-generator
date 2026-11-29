"use client";

import { useMemo } from "react";

import { sortByZIndex, useEditorStore } from "@/lib/store/editorStore";

import { LayerRow } from "./LayerRow";

/** Every element, top layer first (like Figma), with show/hide and lock toggles. */
export function LayersPanel() {
  const elements = useEditorStore((s) => s.document.elements);
  const selectedId = useEditorStore((s) => s.selectedId);
  const topFirst = useMemo(() => sortByZIndex(elements).reverse(), [elements]);

  return (
    <aside
      id="layers"
      tabIndex={-1}
      aria-labelledby="layers-heading"
      className="hidden w-56 shrink-0 flex-col border-r outline-none lg:flex"
    >
      <h2
        id="layers-heading"
        className="flex h-10 shrink-0 items-center justify-between border-b px-3 text-sm font-medium"
      >
        Layers
        <span className="text-xs font-normal text-muted-foreground">{elements.length}</span>
      </h2>
      {topFirst.length === 0 ? (
        <p className="p-3 text-sm text-muted-foreground">
          No elements yet. Add one from the toolbar.
        </p>
      ) : (
        <ul aria-label="Layers, top first" className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
          {topFirst.map((element) => (
            <LayerRow key={element.id} element={element} selected={element.id === selectedId} />
          ))}
        </ul>
      )}
    </aside>
  );
}
