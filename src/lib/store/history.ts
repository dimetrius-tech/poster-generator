/**
 * Undo-history grouping for zundo.
 *
 * zundo records one history entry per store change. Some user actions are many changes:
 * a resize fires on every animation frame, and typing a word changes the text per key.
 * Between `beginGesture()` and `endGesture()`, only the *first* change is recorded.
 * zundo stores the state from *before* that change, so one undo reverts the whole gesture.
 */

let gestureActive = false;
let gestureRecorded = false;

export function beginGesture() {
  gestureActive = true;
  gestureRecorded = false;
}

export function endGesture() {
  gestureActive = false;
  gestureRecorded = false;
}

export const isGestureActive = () => gestureActive;

/** zundo `handleSet` option: drops every recording after the first within a gesture. */
export function groupGestures<Args extends unknown[]>(
  record: (...args: Args) => void,
): (...args: Args) => void {
  return (...args) => {
    if (gestureActive) {
      if (gestureRecorded) return;
      gestureRecorded = true;
    }
    record(...args);
  };
}
