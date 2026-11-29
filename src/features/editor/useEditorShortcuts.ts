"use client";

import { useEffect } from "react";

import { redo, undo, useEditorStore } from "@/lib/store/editorStore";
import { activeGesture, beginGesture, endGesture } from "@/lib/store/history";

import { deleteWithFocus } from "./deleteWithFocus";
import { arrowKeysBelongToControls, isTypingTarget, resolveShortcut } from "./shortcuts";

const ARROW_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

/** Global editor shortcuts. Ignored while the user types in a form field. */
export function useEditorShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const command = resolveShortcut(e);
      if (!command) return;

      // A field can keep focus (and its open undo gesture) after editing, e.g. the colour
      // picker. Close that gesture first, so this command becomes its own undo step
      // instead of being merged into the field's. A held arrow key keeps its own gesture.
      if (command.type === "nudge" && arrowKeysBelongToControls(e.target)) return;
      if (command.type === "nudge") {
        if (activeGesture() !== "nudge") {
          endGesture();
          beginGesture("nudge");
        }
      } else {
        endGesture();
      }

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
          deleteWithFocus(selected.id);
          break;
        case "nudge":
          if (!selected || selected.locked) return;
          // Holding an arrow key repeats it; the whole hold is one undo step.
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
      if (ARROW_KEYS.has(e.key) && activeGesture() === "nudge") endGesture();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);
}
