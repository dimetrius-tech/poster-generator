"use client";

import { RectangleHorizontalIcon, RectangleVerticalIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { PAGE_SIZES } from "@/lib/document/pageSizes";
import { pageSizeIdSchema } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { ColorField } from "./fields/ColorField";
import { FieldRow } from "./fields/FieldRow";
import { SegmentedField } from "./fields/SegmentedField";
import { SelectField } from "./fields/SelectField";
import { PanelSection } from "./PanelSection";

const SIZE_OPTIONS = pageSizeIdSchema.options.map((size) => ({
  value: size,
  label: `${PAGE_SIZES[size].label} · ${PAGE_SIZES[size].paper}`,
}));
const ORIENTATION_OPTIONS = [
  { value: "portrait", label: "Portrait", icon: RectangleVerticalIcon },
  { value: "landscape", label: "Landscape", icon: RectangleHorizontalIcon },
] as const;

/** Shown when nothing is selected: poster name and page settings. */
export function PageProperties() {
  const document = useEditorStore((s) => s.document);
  const renameDocument = useEditorStore((s) => s.renameDocument);
  const setPageBackground = useEditorStore((s) => s.setPageBackground);
  const setPageSize = useEditorStore((s) => s.setPageSize);
  // A draft exists only while the name field is focused, so undo/redo of a rename
  // shows up immediately (same pattern as NumberField).
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const cancelled = useRef(false);

  const { page } = document;
  return (
    <>
      <PanelSection title="Poster">
        <FieldRow id="prop-document-name" label="Name">
          <Input
            id="prop-document-name"
            className="h-7 text-sm"
            value={nameDraft ?? document.name}
            onFocus={() => setNameDraft(document.name)}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => {
              if (nameDraft !== null && !cancelled.current) renameDocument(nameDraft);
              cancelled.current = false;
              setNameDraft(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                cancelled.current = true;
                e.currentTarget.blur();
              }
            }}
          />
        </FieldRow>
      </PanelSection>
      <PanelSection title="Page">
        <SelectField
          id="prop-page-size"
          label="Size"
          value={page.size}
          options={SIZE_OPTIONS}
          onChange={(size) => setPageSize(size, page.orientation)}
        />
        <SegmentedField
          id="prop-page-orientation"
          label="Orientation"
          value={page.orientation}
          options={ORIENTATION_OPTIONS}
          onChange={(orientation) => setPageSize(page.size, orientation)}
        />
        <p className="text-xs text-muted-foreground">
          {Math.round(page.width)} × {Math.round(page.height)} pt. Changing the size scales the
          design to fit.
        </p>
        <ColorField
          id="prop-page-background"
          label="Background"
          value={page.background}
          onChange={setPageBackground}
        />
      </PanelSection>
      <p className="px-3 py-3 text-xs text-muted-foreground">
        Select an element on the canvas
        {/* The layers list is hidden below 1024 px (see EditorWorkspace). */}
        <span className="hidden lg:inline"> or in the layers list</span> to edit it.
      </p>
    </>
  );
}
