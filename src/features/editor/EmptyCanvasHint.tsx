"use client";

import Link from "next/link";

import { useEditorStore } from "@/lib/store/editorStore";

/**
 * Guidance on an empty poster. Plain HTML over the canvas (not drawn by Konva), so
 * screen readers read it too. Clicks pass through to the canvas, except on the link.
 */
export function EmptyCanvasHint() {
  const isEmpty = useEditorStore((s) => s.document.elements.length === 0);
  if (!isEmpty) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center p-6">
      <div className="max-w-xs rounded-lg bg-background/90 p-4 text-center text-sm shadow-sm backdrop-blur-sm">
        <p className="font-medium">This poster is empty</p>
        <p className="mt-1 text-muted-foreground">
          Add text, an image, a price, a label, a QR code or a shape from the toolbar on the left,
          or{" "}
          <Link
            href="/#start"
            className="pointer-events-auto font-medium text-foreground underline underline-offset-4"
          >
            start from a template
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
