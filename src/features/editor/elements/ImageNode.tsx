"use client";

import { Group, Image as KonvaImage, Rect } from "react-konva";

import type { ImageElement } from "@/lib/document/schema";
import { fitImage } from "@/lib/images/imageFit";

import { ImagePlaceholder } from "./ImagePlaceholder";
import { useAssetImage } from "./useAssetImage";
import { useNodeHandlers } from "./useNodeHandlers";

/** The uploaded image, fitted into the box (contain or cover). A placeholder while there's none. */
export function ImageNode({ element }: { element: ImageElement }) {
  const handlers = useNodeHandlers(element);
  const asset = useAssetImage(element.assetId);

  if (asset?.status === "ready") {
    const { image } = asset;
    const fit = fitImage(
      element,
      { width: image.naturalWidth, height: image.naturalHeight },
      element.fit,
    );
    return (
      <Group {...handlers}>
        {/* Transparent hit area: "contain" can leave empty bands that should still be clickable. */}
        <Rect width={element.width} height={element.height} fill="transparent" />
        <KonvaImage
          image={image}
          x={fit.x}
          y={fit.y}
          width={fit.width}
          height={fit.height}
          crop={fit.crop}
          listening={false}
        />
      </Group>
    );
  }

  const label =
    asset?.status === "missing"
      ? "Image missing"
      : asset?.status === "loading"
        ? "Loading…"
        : "Image";
  return <ImagePlaceholder element={element} handlers={handlers} label={label} />;
}
