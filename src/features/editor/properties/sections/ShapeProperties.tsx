"use client";

import { CircleIcon, SquareIcon } from "lucide-react";

import type { ShapeElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { ColorField } from "../fields/ColorField";
import { NumberField } from "../fields/NumberField";
import { SegmentedField } from "../fields/SegmentedField";
import { PanelSection } from "../PanelSection";

const SHAPE_OPTIONS = [
  { value: "rect", label: "Rectangle", icon: SquareIcon },
  { value: "ellipse", label: "Ellipse", icon: CircleIcon },
] as const;

export function ShapeProperties({ element }: { element: ShapeElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  return (
    <PanelSection title="Shape">
      <SegmentedField
        id="prop-shape"
        label="Shape"
        value={element.shape}
        options={SHAPE_OPTIONS}
        onChange={(shape) => updateElement(element.id, { shape })}
      />
      <ColorField
        id="prop-fill"
        label="Fill"
        value={element.fill}
        onChange={(fill) => updateElement(element.id, { fill })}
      />
      <ColorField
        id="prop-stroke"
        label="Border"
        value={element.stroke}
        onChange={(stroke) => updateElement(element.id, { stroke })}
      />
      <NumberField
        id="prop-stroke-width"
        label="Border width"
        unit="pt"
        value={element.strokeWidth}
        min={0}
        max={100}
        precision={1}
        onCommit={(strokeWidth) => updateElement(element.id, { strokeWidth })}
      />
      {element.shape === "rect" && (
        <NumberField
          id="prop-corner-radius"
          label="Corners"
          unit="pt"
          value={element.cornerRadius}
          min={0}
          max={1000}
          precision={1}
          onCommit={(cornerRadius) => updateElement(element.id, { cornerRadius })}
        />
      )}
    </PanelSection>
  );
}
