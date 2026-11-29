"use client";

import { useEditorStore } from "@/lib/store/editorStore";

import { ElementProperties } from "./ElementProperties";
import { PageProperties } from "./PageProperties";

export function PropertiesPanel() {
  // Hidden elements are included: they can be selected from the layers panel and edited.
  const selected = useEditorStore(
    (s) => s.document.elements.find((el) => el.id === s.selectedId) ?? null,
  );

  return (
    <aside
      id="properties"
      tabIndex={-1}
      aria-labelledby="properties-heading"
      className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l outline-none md:flex"
    >
      <h2
        id="properties-heading"
        className="flex h-10 shrink-0 items-center border-b px-3 text-sm font-medium"
      >
        {selected ? "Element" : "Page"}
      </h2>
      {selected ? <ElementProperties element={selected} /> : <PageProperties />}
    </aside>
  );
}
