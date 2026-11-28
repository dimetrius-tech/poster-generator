"use client";

import { useSyncExternalStore } from "react";

import { listDrafts, type DraftMeta } from "@/lib/storage/drafts";

const CHANGED_EVENT = "poster-generator:drafts-changed";
const THUMBNAIL_EVENT = "poster-generator:thumbnail-changed";

/** Call after saving a draft's thumbnail, so its card shows the new one. */
export function notifyThumbnailChanged(id: string) {
  window.dispatchEvent(new CustomEvent(THUMBNAIL_EVENT, { detail: id }));
}

/** Listens for new thumbnails of one draft. */
export function onThumbnailChanged(id: string, callback: () => void) {
  const listener = (e: Event) => {
    if ((e as CustomEvent<string>).detail === id) callback();
  };
  window.addEventListener(THUMBNAIL_EVENT, listener);
  return () => window.removeEventListener(THUMBNAIL_EVENT, listener);
}

/** Call after changing drafts in this tab, so the list updates. */
export function notifyDraftsChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED_EVENT, onChange);
  // The "storage" event fires when another tab changes localStorage.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// useSyncExternalStore needs the same array back until something changed.
let cachedKey: string | null | undefined;
let cachedList: DraftMeta[] = [];

function getSnapshot(): DraftMeta[] {
  const key = localStorage.getItem("poster-generator:drafts");
  if (key !== cachedKey) {
    cachedKey = key;
    cachedList = listDrafts();
  }
  return cachedList;
}

/**
 * The drafts saved in this browser, newest first. `null` during server rendering and
 * hydration (localStorage only exists in the browser), so the page can show a skeleton.
 */
export function useDrafts(): DraftMeta[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
