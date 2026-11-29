"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `reset` whenever the page is shown again after leaving it:
 * - Next.js keeps pages alive in the background (cacheComponents) and re-runs their
 *   effects when you come back, but keeps their state;
 * - browsers may restore a page from the back/forward cache with its state frozen.
 * Use it for "busy" states set right before navigating away (e.g. "Opening…"), which
 * would otherwise still be set when the user returns.
 */
export function useResetOnReturn(reset: () => void) {
  const latest = useRef(reset);
  useEffect(() => {
    latest.current = reset;
  });

  useEffect(() => {
    latest.current(); // shown again by Next.js (effects re-run on return)
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) latest.current(); // restored from the back/forward cache
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
}
