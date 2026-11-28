"use client";

import { MagnetIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/lib/store/uiStore";

export function SnapToggle() {
  const snapEnabled = useUiStore((s) => s.snapEnabled);
  const toggleSnap = useUiStore((s) => s.toggleSnap);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Snapping"
      aria-pressed={snapEnabled}
      title={`Snapping ${snapEnabled ? "on" : "off"} (hold Alt/Option while dragging to skip)`}
      onClick={toggleSnap}
      className={cn(snapEnabled && "bg-muted text-foreground")}
    >
      <MagnetIcon aria-hidden="true" />
    </Button>
  );
}
