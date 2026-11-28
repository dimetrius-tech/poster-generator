"use client";

import { useEffect, useState } from "react";

import { loadCanvasFonts } from "@/lib/fonts/registry";

import { EditorSkeleton } from "./EditorSkeleton";
import { EditorWorkspace } from "./EditorWorkspace";

export function Editor() {
  const fontsReady = useFontsReady();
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
