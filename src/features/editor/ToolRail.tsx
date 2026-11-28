"use client";

import {
  ImageIcon,
  QrCodeIcon,
  ShapesIcon,
  TagIcon,
  TypeIcon,
  type LucideIcon,
  BadgeEuroIcon,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { ElementType } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

const TOOLS: readonly { type: ElementType; label: string; icon: LucideIcon }[] = [
  { type: "text", label: "Text", icon: TypeIcon },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "price", label: "Price", icon: BadgeEuroIcon },
  { type: "label", label: "Label", icon: TagIcon },
  { type: "qr", label: "QR code", icon: QrCodeIcon },
  { type: "shape", label: "Shape", icon: ShapesIcon },
];

export function ToolRail() {
  const addElement = useEditorStore((s) => s.addElement);

  return (
    <TooltipProvider>
      <nav aria-label="Add element" className="flex w-14 flex-col items-center gap-1 border-r py-2">
        {TOOLS.map(({ type, label, icon: Icon }) => (
          <Tooltip key={type}>
            <TooltipTrigger
              aria-label={`Add ${label.toLowerCase()}`}
              className={buttonVariants({ variant: "ghost", size: "icon-lg" })}
              onClick={() => addElement(type)}
            >
              <Icon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="right">Add {label.toLowerCase()}</TooltipContent>
          </Tooltip>
        ))}
      </nav>
    </TooltipProvider>
  );
}
