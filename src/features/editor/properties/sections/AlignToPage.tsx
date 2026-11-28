"use client";

import {
  AlignCenterHorizontalIcon,
  AlignCenterVerticalIcon,
  AlignEndHorizontalIcon,
  AlignEndVerticalIcon,
  AlignStartHorizontalIcon,
  AlignStartVerticalIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PageAlignment } from "@/lib/layout/align";
import { useEditorStore } from "@/lib/store/editorStore";

const ALIGNMENTS: readonly { alignment: PageAlignment; label: string; icon: LucideIcon }[] = [
  { alignment: "left", label: "Align left", icon: AlignStartVerticalIcon },
  { alignment: "hcenter", label: "Center horizontally", icon: AlignCenterVerticalIcon },
  { alignment: "right", label: "Align right", icon: AlignEndVerticalIcon },
  { alignment: "top", label: "Align top", icon: AlignStartHorizontalIcon },
  { alignment: "vcenter", label: "Center vertically", icon: AlignCenterHorizontalIcon },
  { alignment: "bottom", label: "Align bottom", icon: AlignEndHorizontalIcon },
];

/** Six buttons that move the element to a page edge or centre line. */
export function AlignToPage({ elementId }: { elementId: string }) {
  const alignElement = useEditorStore((s) => s.alignElement);
  return (
    <div className="flex gap-1" role="group" aria-label="Align to page">
      {ALIGNMENTS.map(({ alignment, label, icon: Icon }) => (
        <Button
          key={alignment}
          variant="outline"
          size="icon-sm"
          aria-label={`${label} on page`}
          title={`${label} on page`}
          onClick={() => alignElement(elementId, alignment)}
        >
          <Icon aria-hidden="true" />
        </Button>
      ))}
    </div>
  );
}
