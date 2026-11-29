"use client";

import { useRef, useState, type ChangeEvent } from "react";

import { POSTER_FILE_EXTENSION, PosterFileError } from "@/lib/document/posterFile";
import { useResetOnReturn } from "@/lib/useResetOnReturn";

/**
 * Picks a `.poster.json` file and imports it as a new draft. Render a hidden
 * `<input {...inputProps} />` and call `pick()` from a button or menu item.
 * `onError` gets a message for the user (or null when a new import starts).
 * Opens the new draft with a full page load: the editor decides which poster it shows
 * once per page load (see openSession.ts), so a client-side navigation wouldn't switch.
 */
export function usePosterFileImport(onError: (message: string | null) => void) {
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [importing, setImporting] = useState(false);
  // A full page load follows a successful import; if the browser later restores this
  // page from its back/forward cache, it must not still be "Importing…".
  useResetOnReturn(() => {
    busy.current = false;
    setImporting(false);
  });

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // picking the same file again should fire again
    if (!file || busy.current) return;
    busy.current = true;
    setImporting(true);
    onError(null);
    try {
      // Loaded on demand: only needed when someone imports.
      const { importPosterFile } = await import("./importPosterFile");
      const id = await importPosterFile(file);
      // A full load on purpose (see above), so not router.push.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/editor?draft=${encodeURIComponent(id)}`);
    } catch (err) {
      console.error("Import failed", err);
      onError(
        err instanceof PosterFileError
          ? err.message
          : "Couldn't import this file. Please try again.",
      );
      busy.current = false;
      setImporting(false);
    }
  };

  return {
    pick: () => inputRef.current?.click(),
    importing,
    inputProps: {
      ref: inputRef,
      type: "file" as const,
      accept: `${POSTER_FILE_EXTENSION},.json,application/json`,
      className: "hidden",
      "aria-label": "Poster file to import",
      onChange,
    },
  };
}
