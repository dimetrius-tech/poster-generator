"use client";

import type { TextElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { TextField } from "../fields/TextField";
import { PanelSection } from "../PanelSection";
import { PRIMARY_FIELD_ID } from "../primaryField";
import { TypographyFields } from "./TypographyFields";

export function TextProperties({ element }: { element: TextElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  return (
    <PanelSection title="Text">
      <TextField
        id={PRIMARY_FIELD_ID}
        label="Content"
        multiline
        value={element.text}
        onChange={(text) => updateElement(element.id, { text })}
      />
      <TypographyFields element={element} />
    </PanelSection>
  );
}
