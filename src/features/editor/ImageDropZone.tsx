"use client";

import { useState, type DragEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { ImageUploadError } from "@/lib/images/prepareImage";
import { uploadImage } from "@/lib/images/uploadImage";
import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

/**
 * Lets the user drop an image file anywhere on the canvas. It becomes an image element
 * centred on the drop point. `toPage` converts a screen position to page points.
 */
export function ImageDropZone({
  toPage,
  children,
}: {
  toPage: (clientX: number, clientY: number) => { x: number; y: number };
  children: ReactNode;
}) {
  const [over, setOver] = useState(false);

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const at = toPage(e.clientX, e.clientY);
    const { setNotice } = useUiStore.getState();
    setNotice(null);
    try {
      const asset = await uploadImage(file);
      useEditorStore.getState().addImageElement(asset, at);
    } catch (error) {
      setNotice(
        error instanceof ImageUploadError ? error.message : "The image couldn't be uploaded.",
      );
    }
  };

  return (
    <div
      className={cn(
        "relative",
        over && "outline-2 -outline-offset-2 outline-primary outline-dashed",
      )}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault(); // allow dropping
        e.dataTransfer.dropEffect = "copy";
        setOver(true);
      }}
      onDragLeave={(e) => {
        // dragleave also fires when moving onto a child (the canvas); only react to
        // really leaving the drop zone, or the outline flickers.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => void onDrop(e)}
    >
      {children}
    </div>
  );
}
