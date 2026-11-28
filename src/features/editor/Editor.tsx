"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { loadCanvasFonts } from "@/lib/fonts/registry";

import { DraftNotFound } from "./DraftNotFound";
import { EditorSkeleton } from "./EditorSkeleton";
import { EditorWorkspace } from "./EditorWorkspace";
import { openSession } from "./openSession";

export function Editor() {
  // Read from the router, not window.location: after a client-side navigation (e.g. a
  // draft card's <Link>), this renders before the browser's address is updated.
  const draftId = useSearchParams().get("draft");
  // Decided once per visit: which draft to open (or a new poster).
  const [session] = useState(() => openSession(draftId));
  const fontsReady = useFontsReady();

  if (session.status === "not-found") return <DraftNotFound message={session.message} />;
  return fontsReady ? <EditorWorkspace /> : <EditorSkeleton />;
}

/** Waits for the shared fonts, so Konva never measures text with a fallback font. */
function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    loadCanvasFonts()
      .catch((error: unknown) => {
        // Still open the editor; text falls back to a system font until reload.
        console.error("Could not load fonts", error);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}
