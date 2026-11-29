"use client";

import { useEffect, useState } from "react";

import { getAsset } from "@/lib/storage/assets";

export type AssetImage =
  { status: "loading" } | { status: "missing" } | { status: "ready"; image: HTMLImageElement };

/**
 * Decoded images by asset id, shared by every element using the same asset (e.g. after
 * duplicating). Object URLs are kept for the session; an asset's blob never changes.
 */
const cache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(assetId: string): Promise<HTMLImageElement | null> {
  let pending = cache.get(assetId);
  if (!pending) {
    pending = getAsset(assetId)
      .then((asset) => {
        if (!asset) return null;
        const image = new Image();
        image.src = URL.createObjectURL(asset.blob);
        return image.decode().then(
          () => image,
          () => null,
        );
      })
      .catch(() => null);
    cache.set(assetId, pending);
  }
  return pending;
}

/** Resolves once every image requested so far has loaded (or failed). For tests. */
export async function imagesLoaded(): Promise<void> {
  await Promise.all(cache.values());
}

/** Loads a stored image for drawing on the canvas. Never throws: a lost asset is "missing". */
export function useAssetImage(assetId: string | null): AssetImage | null {
  const [state, setState] = useState<{ id: string; result: AssetImage } | null>(null);

  useEffect(() => {
    if (!assetId) return;
    let cancelled = false;
    void loadImage(assetId).then((image) => {
      if (cancelled) return;
      setState({
        id: assetId,
        result: image ? { status: "ready", image } : { status: "missing" },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [assetId]);

  if (!assetId) return null;
  // A result for a previous asset id doesn't count: show "loading" until the new one is in.
  return state?.id === assetId ? state.result : { status: "loading" };
}
