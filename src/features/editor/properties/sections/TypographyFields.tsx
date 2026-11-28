"use client";

import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon } from "lucide-react";

import type { TextElement } from "@/lib/document/schema";
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from "@/lib/document/transform";
import { FONT_FAMILIES } from "@/lib/fonts/registry";
import { useEditorStore } from "@/lib/store/editorStore";

import { ColorField } from "../fields/ColorField";
import { NumberField } from "../fields/NumberField";
import { SegmentedField } from "../fields/SegmentedField";
import { SelectField } from "../fields/SelectField";

type TextStyle = Pick<
  TextElement,
  "id" | "fontFamily" | "fontSize" | "fontWeight" | "fill" | "align" | "lineHeight"
>;

const FAMILY_OPTIONS = FONT_FAMILIES.map((family) => ({ value: family, label: family }));
const WEIGHT_OPTIONS = [
  { value: "normal", label: "Regular" },
  { value: "bold", label: "Bold" },
] as const;
const ALIGN_OPTIONS = [
  { value: "left", label: "Align left", icon: AlignLeftIcon },
  { value: "center", label: "Align center", icon: AlignCenterIcon },
  { value: "right", label: "Align right", icon: AlignRightIcon },
] as const;

/** Font, size, weight, colour, and optionally alignment and line height. */
export function TypographyFields({
  element,
  colorLabel = "Text color",
  showAlign = true,
  showLineHeight = true,
}: {
  element: TextStyle;
  colorLabel?: string;
  showAlign?: boolean;
  showLineHeight?: boolean;
}) {
  const updateElement = useEditorStore((s) => s.updateElement);
  const update = (patch: Partial<Omit<TextStyle, "id">>) => updateElement(element.id, patch);

  return (
    <>
      <SelectField
        id="prop-font-family"
        label="Font"
        value={element.fontFamily}
        options={FAMILY_OPTIONS}
        onChange={(fontFamily) => update({ fontFamily })}
        optionStyle={(family) => ({ fontFamily: family })}
      />
      <NumberField
        id="prop-font-size"
        label="Size"
        unit="pt"
        value={element.fontSize}
        min={MIN_FONT_SIZE}
        max={MAX_FONT_SIZE}
        precision={1}
        onCommit={(fontSize) => update({ fontSize })}
      />
      <SegmentedField
        id="prop-font-weight"
        label="Weight"
        value={element.fontWeight}
        options={WEIGHT_OPTIONS}
        onChange={(fontWeight) => update({ fontWeight })}
      />
      {showAlign && (
        <SegmentedField
          id="prop-align"
          label="Align"
          value={element.align}
          options={ALIGN_OPTIONS}
          onChange={(align) => update({ align })}
        />
      )}
      {showLineHeight && (
        <NumberField
          id="prop-line-height"
          label="Line height"
          value={element.lineHeight}
          min={0.5}
          max={3}
          step={0.1}
          precision={2}
          onCommit={(lineHeight) => update({ lineHeight })}
        />
      )}
      <ColorField
        id="prop-text-color"
        label={colorLabel}
        value={element.fill}
        onChange={(fill) => update({ fill })}
      />
    </>
  );
}
