"use client";

import { ImageUpIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ImageElement } from "@/lib/document/schema";
import { ImageUploadError } from "@/lib/images/prepareImage";
import { uploadImage } from "@/lib/images/uploadImage";
import { useEditorStore } from "@/lib/store/editorStore";

import { SegmentedField } from "../fields/SegmentedField";
import { PanelSection } from "../PanelSection";
import { PRIMARY_FIELD_ID } from "../primaryField";

const FIT_OPTIONS = [
  { value: "contain", label: "Fit" },
  { value: "cover", label: "Fill" },
] as const;

export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif,.heic,.heif";

export function ImageProperties({ element }: { element: ImageElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { assetId } = await uploadImage(file);
      // One store update = one undo step. The box keeps its size; "Fit/Fill" decide the rest.
      updateElement(element.id, { assetId });
    } catch (e) {
      setError(e instanceof ImageUploadError ? e.message : "The image couldn't be uploaded.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = ""; // allow picking the same file again
    }
  };

  return (
    <PanelSection title="Image">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="image-file-input"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      <Button
        id={PRIMARY_FIELD_ID}
        variant="outline"
        size="sm"
        className="w-full"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <ImageUpIcon aria-hidden="true" />
        {busy ? "Uploading…" : element.assetId ? "Replace image" : "Upload image"}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <SegmentedField
        id="prop-image-fit"
        label="Scaling"
        value={element.fit}
        options={FIT_OPTIONS}
        onChange={(fit) => updateElement(element.id, { fit })}
      />
      <p className="text-xs text-muted-foreground">
        PNG, JPEG, WebP, GIF or AVIF, up to 25 MB. You can also drop an image onto the page.
      </p>
    </PanelSection>
  );
}
