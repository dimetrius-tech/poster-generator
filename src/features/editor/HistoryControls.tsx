"use client";

import { Redo2Icon, Undo2Icon } from "lucide-react";
import { useStore } from "zustand";

import { Button } from "@/components/ui/button";
import { redo, undo, useEditorStore } from "@/lib/store/editorStore";

export function HistoryControls() {
  const canUndo = useStore(useEditorStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useEditorStore.temporal, (s) => s.futureStates.length > 0);

  return (
    <div className="flex items-center gap-1" role="group" aria-label="History">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Undo"
        title="Undo (⌘Z / Ctrl+Z)"
        onClick={undo}
        disabled={!canUndo}
      >
        <Undo2Icon aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Redo"
        title="Redo (⇧⌘Z / Ctrl+Y)"
        onClick={redo}
        disabled={!canRedo}
      >
        <Redo2Icon aria-hidden="true" />
      </Button>
    </div>
  );
}
