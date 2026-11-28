import { createDocument } from "@/lib/document/factories";
import { loadDraft } from "@/lib/storage/drafts";
import { loadDocument } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

export type Session = { status: "ready" } | { status: "not-found"; message: string };

/**
 * Decides what the editor opens, from the address:
 * - `?draft=<id>`: that draft, if this browser has it;
 * - nothing: a new poster, which is saved (and gets an id in the URL) on its first edit.
 * Reads `window.location` directly: the editor is client-only, and this avoids a
 * Suspense boundary that `useSearchParams` would need.
 *
 * The session is decided once per page load. A client-side navigation from one
 * `/editor?…` URL to another keeps the editor mounted, so links that switch to a
 * different poster from inside the editor must do a full page load (`<a href>` or
 * `window.location.assign`), never a Next.js `<Link>`.
 */
export function openSession(): Session {
  const id = new URLSearchParams(window.location.search).get("draft");
  const ui = useUiStore.getState();

  if (!id) {
    loadDocument(createDocument());
    ui.setSaveStatus("idle");
    return { status: "ready" };
  }

  const result = loadDraft(id);
  if (!result.ok) return { status: "not-found", message: result.message };
  loadDocument(result.document);
  ui.setSaveStatus("saved");
  return { status: "ready" };
}
