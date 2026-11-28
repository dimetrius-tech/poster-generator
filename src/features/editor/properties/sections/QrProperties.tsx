"use client";

import { useMemo } from "react";

import { getQrMatrix, QR_ERROR_MESSAGES } from "@/lib/document/qr";
import type { QrElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { ColorField } from "../fields/ColorField";
import { TextField } from "../fields/TextField";
import { PanelSection } from "../PanelSection";
import { PRIMARY_FIELD_ID } from "../primaryField";

export function QrProperties({ element }: { element: QrElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  const result = useMemo(() => getQrMatrix(element.value), [element.value]);

  return (
    <PanelSection title="QR code">
      <TextField
        id={PRIMARY_FIELD_ID}
        label="Link or text"
        placeholder="https://…"
        value={element.value}
        onChange={(value) => updateElement(element.id, { value })}
        hint={result.ok ? undefined : QR_ERROR_MESSAGES[result.reason]}
      />
      <ColorField
        id="prop-qr-foreground"
        label="Code color"
        value={element.foreground}
        onChange={(foreground) => updateElement(element.id, { foreground })}
      />
      <ColorField
        id="prop-qr-background"
        label="Background"
        value={element.background}
        onChange={(background) => updateElement(element.id, { background })}
      />
    </PanelSection>
  );
}
