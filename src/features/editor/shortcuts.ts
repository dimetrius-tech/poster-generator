import type { ReorderDirection } from "@/lib/document/zOrder";

export type EditorCommand =
  | { type: "undo" }
  | { type: "redo" }
  | { type: "delete" }
  | { type: "duplicate" }
  | { type: "deselect" }
  | { type: "nudge"; dx: number; dy: number }
  | { type: "reorder"; direction: ReorderDirection };

export type KeyInput = Pick<
  KeyboardEvent,
  "key" | "code" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey"
>;

/** Nudge distances in points. */
export const NUDGE = 1;
export const NUDGE_LARGE = 10;

/**
 * Maps a key press to an editor command, or null if it isn't a shortcut.
 * Letters and brackets use `code` (the physical key), so shortcuts also work with
 * non-Latin keyboard layouts, where Ctrl+Z reports `key: "я"`.
 * ⌘ (Mac) and Ctrl (Windows/Linux) are both accepted as the modifier.
 */
export function resolveShortcut(e: KeyInput): EditorCommand | null {
  const mod = e.metaKey || e.ctrlKey;
  if (e.altKey) return null;

  if (mod) {
    switch (e.code) {
      case "KeyZ":
        return e.shiftKey ? { type: "redo" } : { type: "undo" };
      case "KeyY":
        return e.shiftKey ? null : { type: "redo" };
      case "KeyD":
        return e.shiftKey ? null : { type: "duplicate" };
      case "BracketRight":
        return { type: "reorder", direction: e.shiftKey ? "front" : "forward" };
      case "BracketLeft":
        return { type: "reorder", direction: e.shiftKey ? "back" : "backward" };
      default:
        return null;
    }
  }

  const step = e.shiftKey ? NUDGE_LARGE : NUDGE;
  switch (e.key) {
    case "Delete":
    case "Backspace":
      return { type: "delete" };
    case "Escape":
      return { type: "deselect" };
    case "ArrowLeft":
      return { type: "nudge", dx: -step, dy: 0 };
    case "ArrowRight":
      return { type: "nudge", dx: step, dy: 0 };
    case "ArrowUp":
      return { type: "nudge", dx: 0, dy: -step };
    case "ArrowDown":
      return { type: "nudge", dx: 0, dy: step };
    default:
      return null;
  }
}

/** True when the key press belongs to a text field, which keeps its own editing keys. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    // Buttons-like inputs (checkbox, color, range…) don't take text.
    return !["checkbox", "radio", "button", "submit", "reset", "color", "range"].includes(
      target.type,
    );
  }
  return false;
}

/**
 * Places where the arrow keys belong to the controls, not to the poster: the properties
 * panel and header (toggle groups, selects and buttons use them to move focus) and
 * pop-ups (menus, lists, dialogs). Elsewhere (the canvas, the layers list, the tool
 * rail) the arrow keys move the selected element.
 */
const ARROW_KEY_OWNERS =
  '#properties, header, [role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]';

export function arrowKeysBelongToControls(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(ARROW_KEY_OWNERS) !== null;
}
