"use client";

import { useEffect } from "react";

import { redo, undo, useEditorStore } from "@/lib/store/editorStore";
import { beginGesture, endGesture, isGestureActive } from "@/lib/store/history";

import { isTypingTarget, resolveShortcut } from "./shortcuts";

const ARROW_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

/** Global editor shortcuts. Ignored while the user types in a form field. */
export function useEditorShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const command = resolveShortcut(e);
      if (!command) return;

      const store = useEditorStore.getState();
      const selected = store.document.elements.find((el) => el.id === store.selectedId);

      switch (command.type) {
        case "undo":
          undo();
          break;
        case "redo":
          redo();
          break;
        case "deselect":
          store.selectElement(null);
          break;
        case "duplicate":
          if (selected) store.duplicateElement(selected.id);
          break;
        case "reorder":
          if (selected) store.reorderElement(selected.id, command.direction);
          break;
        case "delete":
          if (!selected || selected.locked) return;
          store.deleteElement(selected.id);
          break;
        case "nudge":
          if (!selected || selected.locked) return;
          // Holding an arrow key repeats it; the whole hold is one undo step.
          if (!isGestureActive()) beginGesture();
          store.updateElement(selected.id, {
            x: selected.x + command.dx,
            y: selected.y + command.dy,
          });
          break;
      }
      // Our shortcut wins over the browser's (e.g. ⌘D bookmarks, arrows scroll the canvas).
      e.preventDefault();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (ARROW_KEYS.has(e.key) && isGestureActive()) endGesture();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);
}
