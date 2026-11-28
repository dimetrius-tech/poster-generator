/**
 * Undo-history grouping for zundo.
 *
 * zundo records one history entry per store change. Some user actions are many changes:
 * a resize fires on every animation frame, and typing a word changes the text per key.
 * Between `beginGesture()` and `endGesture()`, only the *first* change is recorded.
 * zundo stores the state from *before* that change, so one undo reverts the whole gesture.
 *
 * Each gesture has a `source`, so code can tell whose gesture is open. A gesture must
 * never swallow an unrelated action: e.g. a colour picker keeps focus (and its gesture)
 * after picking, so keyboard shortcuts end it before they run (see useEditorShortcuts).
 */

export type GestureSource = "canvas" | "field" | "nudge";

let activeSource: GestureSource | null = null;
let gestureRecorded = false;

export function beginGesture(source: GestureSource) {
  activeSource = source;
  gestureRecorded = false;
}

export function endGesture() {
  activeSource = null;
  gestureRecorded = false;
}

/** The source of the open gesture, or null if none is open. */
export const activeGesture = (): GestureSource | null => activeSource;

/** zundo `handleSet` option: drops every recording after the first within a gesture. */
export function groupGestures<Args extends unknown[]>(
  record: (...args: Args) => void,
): (...args: Args) => void {
  return (...args) => {
    if (activeSource) {
      if (gestureRecorded) return;
      gestureRecorded = true;
    }
    record(...args);
  };
}
