import { beginGesture, endGesture } from "@/lib/store/history";

/**
 * Focus/blur handlers that turn everything done in one field into a single undo step:
 * typing a word, or dragging through colours in the native picker.
 */
export const gestureHandlers = {
  onFocus: () => beginGesture("field"),
  onBlur: endGesture,
} as const;
