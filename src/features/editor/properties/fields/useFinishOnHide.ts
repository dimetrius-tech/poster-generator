"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Runs `finish` (a field's "done editing": save the typed value, close its undo step)
 * if the page is hidden while the field has focus.
 *
 * Why: leaving with browser Back or Forward doesn't move focus, and Next.js hides the
 * page instead of removing it (cacheComponents). The field never hears it lost focus,
 * and blurring it ourselves at that moment doesn't help: React ignores events while
 * it hides the page. A layout effect's cleanup runs right then (and on unmount), while
 * the field still has focus, so it can call `finish` directly.
 */
export function useFinishOnHide(inputRef: RefObject<HTMLInputElement | null>, finish: () => void) {
  const latest = useRef(finish);
  useLayoutEffect(() => {
    latest.current = finish;
  });

  useLayoutEffect(() => {
    const input = inputRef.current;
    return () => {
      if (input && document.activeElement === input) latest.current();
    };
  }, [inputRef]);
}
