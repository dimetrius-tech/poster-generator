"use client";

import type { PosterElement } from "@/lib/document/schema";

import { ImageNode } from "./ImageNode";
import { LabelNode } from "./LabelNode";
import { PriceNode } from "./PriceNode";
import { QrNode } from "./QrNode";
import { ShapeNode } from "./ShapeNode";
import { TextNode } from "./TextNode";

/** Picks the Konva renderer for an element. TypeScript checks that every type is handled. */
export function ElementNode({ element }: { element: PosterElement }) {
  switch (element.type) {
    case "text":
      return <TextNode element={element} />;
    case "image":
      return <ImageNode element={element} />;
    case "price":
      return <PriceNode element={element} />;
    case "label":
      return <LabelNode element={element} />;
    case "qr":
      return <QrNode element={element} />;
    case "shape":
      return <ShapeNode element={element} />;
  }
}
