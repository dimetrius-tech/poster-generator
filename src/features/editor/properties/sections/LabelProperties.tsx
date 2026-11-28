"use client";

import type { LabelElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { ColorField } from "../fields/ColorField";
import { NumberField } from "../fields/NumberField";
import { TextField } from "../fields/TextField";
import { PanelSection } from "../PanelSection";
import { PRIMARY_FIELD_ID } from "../primaryField";
import { TypographyFields } from "./TypographyFields";

export function LabelProperties({ element }: { element: LabelElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  return (
    <PanelSection title="Label">
      <TextField
        id={PRIMARY_FIELD_ID}
        label="Text"
        value={element.text}
        onChange={(text) => updateElement(element.id, { text })}
      />
      <TypographyFields element={element} showLineHeight={false} />
      <ColorField
        id="prop-label-background"
        label="Background"
        value={element.backgroundColor}
        onChange={(backgroundColor) => updateElement(element.id, { backgroundColor })}
      />
      <NumberField
        id="prop-corner-radius"
        label="Corners"
        unit="pt"
        value={element.cornerRadius}
        min={0}
        max={500}
        precision={1}
        onCommit={(cornerRadius) => updateElement(element.id, { cornerRadius })}
      />
      <NumberField
        id="prop-padding"
        label="Padding"
        unit="pt"
        value={element.padding}
        min={0}
        max={200}
        precision={1}
        onCommit={(padding) => updateElement(element.id, { padding })}
      />
    </PanelSection>
  );
}
