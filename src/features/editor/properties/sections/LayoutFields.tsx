"use client";

import type { PosterElement } from "@/lib/document/schema";
import { MIN_ELEMENT_SIZE, normalizeRotation } from "@/lib/document/transform";
import { useEditorStore } from "@/lib/store/editorStore";

import { NumberField } from "../fields/NumberField";
import { PanelSection } from "../PanelSection";

const POSITION_LIMIT = 10_000;
const SIZE_LIMIT = 10_000;

/** Position, size and rotation in points. Sizes measured from text are read-only. */
export function LayoutFields({ element }: { element: PosterElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);
  const update = (
    patch: Partial<Pick<PosterElement, "x" | "y" | "width" | "height" | "rotation">>,
  ) => updateElement(element.id, patch);

  const autoHeight =
    element.type === "text" || element.type === "label" || element.type === "price";
  const autoWidth = element.type === "price";

  return (
    <PanelSection title="Layout">
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 [&>div]:grid-cols-[1.25rem_1fr]">
        <NumberField
          id="prop-x"
          label="X"
          value={element.x}
          min={-POSITION_LIMIT}
          max={POSITION_LIMIT}
          precision={2}
          onCommit={(x) => update({ x })}
        />
        <NumberField
          id="prop-y"
          label="Y"
          value={element.y}
          min={-POSITION_LIMIT}
          max={POSITION_LIMIT}
          precision={2}
          onCommit={(y) => update({ y })}
        />
        <NumberField
          id="prop-width"
          label="W"
          value={element.width}
          min={MIN_ELEMENT_SIZE}
          max={SIZE_LIMIT}
          precision={2}
          disabled={autoWidth}
          onCommit={(width) => update({ width })}
        />
        <NumberField
          id="prop-height"
          label="H"
          value={element.height}
          min={MIN_ELEMENT_SIZE}
          max={SIZE_LIMIT}
          precision={2}
          disabled={autoHeight}
          onCommit={(height) => update({ height })}
        />
      </div>
      <NumberField
        id="prop-rotation"
        label="Rotation"
        unit="°"
        value={element.rotation}
        min={-360}
        max={360}
        precision={2}
        onCommit={(rotation) => update({ rotation: normalizeRotation(rotation) })}
      />
      {autoHeight && (
        <p className="text-xs text-muted-foreground">
          {autoWidth ? "The size follows the price and font size." : "The height follows the text."}
        </p>
      )}
    </PanelSection>
  );
}
