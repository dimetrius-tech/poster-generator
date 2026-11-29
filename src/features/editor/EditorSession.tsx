"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { useEditorStore } from "@/lib/store/editorStore";

import { EditorSkeleton } from "./EditorSkeleton";

/**
 * Konva needs `window` and a real <canvas>, so the editor is browser-only.
 * Next.js 16 only allows `ssr: false` inside a Client Component. Loading it this way
 * also keeps Konva out of the start screen's JavaScript.
 */
const Editor = dynamic(() => import("./Editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => <EditorSkeleton />,
});

/**
 * Picks which poster the editor shows, from `?draft=`, and starts a fresh editor
 * whenever that changes to a different poster.
 *
 * Why a fresh editor: Next.js keeps a page alive in the background after you navigate
 * away (cacheComponents), so returning to /editor reuses the same editor, which opens
 * its poster only once. Without the `key`, picking a second template showed the first.
 *
 * One exception: a new poster gets its id in the address on its first save. That's
 * still the same poster, so the editor (and its undo history) is kept.
 */
export function EditorSession() {
  // Read from the router, not window.location: after a client-side navigation, this
  // renders before the browser's address is updated.
  const draftId = useSearchParams().get("draft");
  const [session, setSession] = useState({ key: 0, draftId });

  if (draftId !== session.draftId) {
    const samePoster = draftId !== null && draftId === useEditorStore.getState().document.id;
    // Adjusting state during render is React's pattern for state derived from props.
    setSession({ key: samePoster ? session.key : session.key + 1, draftId });
  }

  return <Editor key={session.key} draftId={draftId} />;
}
