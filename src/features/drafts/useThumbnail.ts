"use client";

import { useEffect, useState } from "react";

import { getThumbnail } from "@/lib/storage/drafts";

import { onThumbnailChanged } from "./useDrafts";

/**
 * An object URL for a draft's thumbnail, or null while loading / if there's none.
 * `version` (the draft's updatedAt) reloads it after the draft changes.
 */
export function useThumbnail(id: string, version: number): string | null {
  const [url, setUrl] = useState<{ key: string; url: string | null } | null>(null);
  // Bumped when a new thumbnail is saved (it's saved a moment after the draft).
  const [refresh, setRefresh] = useState(0);
  useEffect(() => onThumbnailChanged(id, () => setRefresh((n) => n + 1)), [id]);
  const key = `${id}:${version}:${refresh}`;

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    void getThumbnail(id)
      .catch(() => undefined)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = blob ? URL.createObjectURL(blob) : null;
        setUrl({ key, url: objectUrl });
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, key]);

  return url?.key === key ? url.url : null;
}
