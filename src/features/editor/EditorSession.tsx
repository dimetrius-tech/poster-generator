"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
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
 * Picks which poster the editor shows, from `?draft=`, and starts a fresh editor for
 * each visit to /editor, and whenever the address names a different poster.
 *
 * Why: Next.js keeps a page alive in the background after you navigate away
 * (cacheComponents), so returning to /editor would reuse the old editor, which opens
 * its poster only once. A fresh editor per visit always shows what's saved, even if
 * the poster was renamed or deleted on the start screen (or changed in another tab).
 * Undo history doesn't survive leaving the editor.
 *
 * While hidden, this still re-renders with the other page's address (no `?draft=`).
 * It then only notes that we left, instead of opening a blank poster in the background.
 *
 * One exception: a new poster gets its id in the address on its first save. That's
 * still the same poster, so the editor (and its undo history) is kept.
 */
export function EditorSession() {
  // Read from the router, not window.location: after a client-side navigation, this
  // renders before the browser's address is updated.
  const onEditor = usePathname() === "/editor";
  const draftId = useSearchParams().get("draft");
  const [session, setSession] = useState({ key: 0, draftId, away: false });

  // Adjusting state during render is React's pattern for state derived from props.
  if (!onEditor) {
    if (!session.away) setSession({ ...session, away: true });
  } else if (session.away || draftId !== session.draftId) {
    const samePoster =
      !session.away && draftId !== null && draftId === useEditorStore.getState().document.id;
    setSession({ key: samePoster ? session.key : session.key + 1, draftId, away: false });
  }

  return <Editor key={session.key} draftId={session.draftId} />;
}
