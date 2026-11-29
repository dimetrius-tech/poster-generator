"use client";

import { TriangleAlertIcon, XIcon } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

import { findExportProblems } from "./exportProblems";

/**
 * Shown over the canvas after a blocked PDF export: what to fix, with a button that
 * selects each element. The list updates as the user fixes things and closes itself
 * when nothing is left.
 */
export function ExportProblemsPanel() {
  const check = useUiStore((s) => s.exportCheck);
  const setExportCheck = useUiStore((s) => s.setExportCheck);
  const document = useEditorStore((s) => s.document);
  const selectElement = useEditorStore((s) => s.selectElement);

  const problems = useMemo(() => {
    if (!check) return [];
    const missing = new Set(check.missingAssets);
    return findExportProblems(document, (id) => !missing.has(id));
  }, [check, document]);

  if (!check || problems.length === 0) return null;
  return (
    <section
      role="alert"
      aria-labelledby="export-problems-title"
      className="w-full max-w-md rounded-lg border bg-background p-3 text-sm shadow-md"
    >
      <div className="flex items-start gap-2">
        <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <h2 id="export-problems-title" className="flex-1 font-medium">
          Fix {problems.length === 1 ? "this" : `these ${problems.length} things`} before
          downloading the PDF
        </h2>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Close"
          onClick={() => setExportCheck(null)}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      <ul className="mt-2 space-y-1">
        {problems.map((p) => (
          <li key={p.elementId} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-muted-foreground" title={p.message}>
              {p.message}
            </span>
            <Button variant="outline" size="xs" onClick={() => selectElement(p.elementId)}>
              Show
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
