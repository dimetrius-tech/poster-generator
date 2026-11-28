"use client";

import { buttonVariants } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useEditorStore } from "@/lib/store/editorStore";

import { ELEMENT_TYPE_INFO, TOOL_ORDER } from "./elementTypes";

export function ToolRail() {
  const addElement = useEditorStore((s) => s.addElement);

  return (
    <TooltipProvider>
      <nav aria-label="Add element" className="flex w-14 flex-col items-center gap-1 border-r py-2">
        {TOOL_ORDER.map((type) => {
          const { label, icon: Icon } = ELEMENT_TYPE_INFO[type];
          return (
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
          );
        })}
      </nav>
    </TooltipProvider>
  );
}
