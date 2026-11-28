"use client";

import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useUiStore } from "@/lib/store/uiStore";

/** A dismissible message over the canvas, e.g. why a dropped file was rejected. */
export function CanvasNotice() {
  const notice = useUiStore((s) => s.notice);
  const setNotice = useUiStore((s) => s.setNotice);
  if (!notice) return null;
  return (
    <div
      role="alert"
      className="absolute top-3 left-1/2 z-10 flex max-w-md -translate-x-1/2 items-start gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-md"
    >
      <p>{notice}</p>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss" onClick={() => setNotice(null)}>
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
