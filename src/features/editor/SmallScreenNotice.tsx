"use client";

import { MonitorIcon, XIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

/**
 * Below this width the editor hides panels to make room for the poster: the layers
 * list below 1024 px, the properties panel below 768 px (Tailwind's lg and md).
 */
const SMALL_SCREEN = "(max-width: 1023px)";
const DISMISSED_KEY = "poster-generator:small-screen-notice-dismissed";
const DISMISSED_EVENT = "poster-generator:small-screen-notice";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(SMALL_SCREEN);
  query.addEventListener("change", onChange);
  window.addEventListener(DISMISSED_EVENT, onChange);
  return () => {
    query.removeEventListener("change", onChange);
    window.removeEventListener(DISMISSED_EVENT, onChange);
  };
}

function shouldShow() {
  return window.matchMedia(SMALL_SCREEN).matches && sessionStorage.getItem(DISMISSED_KEY) !== "1";
}

/**
 * Explains the hidden panels on small screens. Once dismissed it stays away for this
 * browser session.
 */
export function SmallScreenNotice() {
  // Never shown during server rendering or hydration (window isn't known there).
  const show = useSyncExternalStore(subscribe, shouldShow, () => false);
  if (!show) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Storage disabled: it just comes back on the next visit.
    }
    window.dispatchEvent(new Event(DISMISSED_EVENT));
  };

  return (
    <div
      role="region"
      aria-label="Screen size notice"
      className="flex items-start gap-2 border-b bg-amber-50 px-3 py-2 text-sm text-amber-950"
    >
      <MonitorIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p className="flex-1">
        Some panels are hidden on this screen size. For full editing (text, settings and layers),
        use a laptop or desktop.
      </p>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss" onClick={dismiss}>
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
