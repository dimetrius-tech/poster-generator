"use client";

import { Suspense } from "react";

import { EditorSession } from "./EditorSession";
import { EditorSkeleton } from "./EditorSkeleton";

export function EditorLoader() {
  // The editor reads `?draft=` with useSearchParams, which Next.js wants inside Suspense.
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <EditorSession />
    </Suspense>
  );
}
