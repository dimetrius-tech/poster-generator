"use client";

import { EyeIcon, EyeOffIcon, LockIcon, LockOpenIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { layerName } from "@/lib/document/layerName";
import type { PosterElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { ELEMENT_TYPE_INFO } from "../elementTypes";

const REVEAL_ON_HOVER = "opacity-0 group-hover:opacity-100 focus-visible:opacity-100";

export function LayerRow({ element, selected }: { element: PosterElement; selected: boolean }) {
  const selectElement = useEditorStore((s) => s.selectElement);
  const updateElement = useEditorStore((s) => s.updateElement);
  const rowRef = useRef<HTMLLIElement>(null);

  const name = layerName(element);
  const { icon: Icon, label: typeLabel } = ELEMENT_TYPE_INFO[element.type];

  // Keep the selected row visible when the selection changes from the canvas.
  useEffect(() => {
    if (selected) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <li
      ref={rowRef}
      className={cn(
        "group flex items-center gap-1 rounded-md pr-1 text-sm",
        selected ? "bg-accent text-accent-foreground" : "hover:bg-muted",
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${typeLabel}: ${name}`}
        data-layer-id={element.id}
        onClick={() => selectElement(element.id)}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 rounded-md py-1.5 pl-2 text-left outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring",
          element.hidden && "text-muted-foreground",
        )}
      >
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className={cn("truncate", element.hidden && "line-through")}>{name}</span>
      </button>

      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`${element.hidden ? "Show" : "Hide"} "${name}"`}
        onClick={() => updateElement(element.id, { hidden: !element.hidden })}
        // Active toggles and the selected row's toggles stay visible; the rest appear on
        // hover or keyboard focus, to keep the list calm.
        className={cn(!element.hidden && !selected && REVEAL_ON_HOVER)}
      >
        {element.hidden ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`${element.locked ? "Unlock" : "Lock"} "${name}"`}
        onClick={() => updateElement(element.id, { locked: !element.locked })}
        className={cn(!element.locked && !selected && REVEAL_ON_HOVER)}
      >
        {element.locked ? <LockIcon aria-hidden="true" /> : <LockOpenIcon aria-hidden="true" />}
      </Button>
    </li>
  );
}
