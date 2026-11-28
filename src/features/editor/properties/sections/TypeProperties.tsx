"use client";

import type { PosterElement } from "@/lib/document/schema";

import { ImageProperties } from "./ImageProperties";
import { LabelProperties } from "./LabelProperties";
import { PriceProperties } from "./PriceProperties";
import { QrProperties } from "./QrProperties";
import { ShapeProperties } from "./ShapeProperties";
import { TextProperties } from "./TextProperties";

/** The section for the element's own type (text, price, …). */
export function TypeProperties({ element }: { element: PosterElement }) {
  switch (element.type) {
    case "text":
      return <TextProperties element={element} />;
    case "price":
      return <PriceProperties element={element} />;
    case "label":
      return <LabelProperties element={element} />;
    case "qr":
      return <QrProperties element={element} />;
    case "shape":
      return <ShapeProperties element={element} />;
    case "image":
      return <ImageProperties element={element} />;
  }
}
