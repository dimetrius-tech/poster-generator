"use client";

import type { ImageElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { SegmentedField } from "../fields/SegmentedField";
import { PanelSection } from "../PanelSection";

const FIT_OPTIONS = [
  { value: "contain", label: "Fit" },
  { value: "cover", label: "Fill" },
] as const;

export function ImageProperties({ element }: { element: ImageElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  return (
    <PanelSection title="Image">
      <SegmentedField
        id="prop-image-fit"
        label="Scaling"
        value={element.fit}
        options={FIT_OPTIONS}
        onChange={(fit) => updateElement(element.id, { fit })}
      />
      <p className="text-xs text-muted-foreground">
        This is a placeholder. Uploading product photos is coming soon.
      </p>
    </PanelSection>
  );
}
