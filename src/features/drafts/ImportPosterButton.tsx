"use client";

import { FileUpIcon, Loader2Icon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { usePosterFileImport } from "@/features/posterFile/usePosterFileImport";
import { useResetOnReturn } from "@/lib/useResetOnReturn";

/** Imports a `.poster.json` file (e.g. saved in another browser) as a new poster. */
export function ImportPosterButton() {
  const [error, setError] = useState<string | null>(null);
  const { pick, importing, inputProps } = usePosterFileImport(setError);
  // The start screen is kept alive while you're in the editor: an old error must not
  // still be there when you come back.
  useResetOnReturn(() => setError(null));

  return (
    <div className="flex flex-col items-end gap-1">
      <input {...inputProps} />
      <Button variant="outline" size="sm" onClick={pick} disabled={importing}>
        {importing ? (
          <Loader2Icon aria-hidden="true" className="animate-spin" />
        ) : (
          <FileUpIcon aria-hidden="true" />
        )}
        {importing ? "Importing…" : "Import poster file"}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
