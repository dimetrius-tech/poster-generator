"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  BringToFrontIcon,
  CopyIcon,
  SendToBackIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PosterElement } from "@/lib/document/schema";
import { canReorder, type ReorderDirection } from "@/lib/document/zOrder";
import { useEditorStore } from "@/lib/store/editorStore";

import { PanelSection } from "../PanelSection";
import { AlignToPage } from "./AlignToPage";

const ARRANGE: readonly {
  direction: ReorderDirection;
  label: string;
  shortcut: string;
  icon: LucideIcon;
}[] = [
  { direction: "front", label: "Bring to front", shortcut: "⇧⌘]", icon: BringToFrontIcon },
  { direction: "forward", label: "Bring forward", shortcut: "⌘]", icon: ArrowUpIcon },
  { direction: "backward", label: "Send backward", shortcut: "⌘[", icon: ArrowDownIcon },
  { direction: "back", label: "Send to back", shortcut: "⇧⌘[", icon: SendToBackIcon },
];

export function ArrangeActions({ element }: { element: PosterElement }) {
  const elements = useEditorStore((s) => s.document.elements);
  const reorderElement = useEditorStore((s) => s.reorderElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);

  return (
    <PanelSection title="Arrange">
      <AlignToPage elementId={element.id} />
      <div className="flex gap-1" role="group" aria-label="Layer order">
        {ARRANGE.map(({ direction, label, shortcut, icon: Icon }) => (
          <Button
            key={direction}
            variant="outline"
            size="icon-sm"
            aria-label={label}
            title={`${label} (${shortcut})`}
            disabled={!canReorder(elements, element.id, direction)}
            onClick={() => reorderElement(element.id, direction)}
          >
            <Icon aria-hidden="true" />
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => duplicateElement(element.id)}>
          <CopyIcon aria-hidden="true" /> Duplicate
        </Button>
        <Button variant="destructive" size="sm" onClick={() => deleteElement(element.id)}>
          <Trash2Icon aria-hidden="true" /> Delete
        </Button>
      </div>
    </PanelSection>
  );
}
