"use client";

import { layerName } from "@/lib/document/layerName";
import type { PosterElement } from "@/lib/document/schema";

import { ELEMENT_TYPE_INFO } from "../elementTypes";
import { ArrangeActions } from "./sections/ArrangeActions";
import { LayoutFields } from "./sections/LayoutFields";
import { TypeProperties } from "./sections/TypeProperties";

export function ElementProperties({ element }: { element: PosterElement }) {
  const { icon: Icon, label } = ELEMENT_TYPE_INFO[element.type];
  return (
    <>
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <p className="truncate text-sm font-medium" title={layerName(element)}>
          {label}
          <span className="font-normal text-muted-foreground"> · {layerName(element)}</span>
        </p>
      </div>
      {/* `key` resets field drafts when another element is selected. */}
      <TypeProperties key={element.id} element={element} />
      <LayoutFields key={`layout-${element.id}`} element={element} />
      <ArrangeActions element={element} />
    </>
  );
}
