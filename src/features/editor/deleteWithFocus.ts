import { useEditorStore } from "@/lib/store/editorStore";

/** The canvas area; focusable (tabIndex -1) so focus can land there. */
export const CANVAS_REGION_ID = "poster-canvas";

const rowButtons = () =>
  [...document.querySelectorAll<HTMLButtonElement>("button[data-layer-id]")].filter(
    (row) => row.offsetParent !== null, // hidden on small screens
  );

/**
 * Deletes an element without losing keyboard focus. The control that had focus (the
 * element's layer row, or its Delete button) disappears with it, which would drop
 * focus to <body>: a keyboard user would have to start over from the top of the page.
 * Instead, focus moves to the layer row that takes its place, or to the canvas area
 * when the layers list is hidden.
 */
export function deleteWithFocus(id: string) {
  const index = rowButtons().findIndex((row) => row.dataset.layerId === id);
  useEditorStore.getState().deleteElement(id);

  // After React has removed the row and the element's panel.
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return; // focus is fine
    const rows = rowButtons();
    const target =
      rows[Math.min(Math.max(index, 0), rows.length - 1)] ??
      document.getElementById(CANVAS_REGION_ID);
    target?.focus();
  });
}
