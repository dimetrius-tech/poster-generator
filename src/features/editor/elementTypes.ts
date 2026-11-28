import {
  BadgeEuroIcon,
  ImageIcon,
  QrCodeIcon,
  ShapesIcon,
  TagIcon,
  TypeIcon,
  type LucideIcon,
} from "lucide-react";

import { ELEMENT_TYPES, type ElementType } from "@/lib/document/schema";

/** Display label and icon for each element type, shared by the tool rail and layers panel. */
export const ELEMENT_TYPE_INFO: Record<ElementType, { label: string; icon: LucideIcon }> = {
  text: { label: "Text", icon: TypeIcon },
  image: { label: "Image", icon: ImageIcon },
  price: { label: "Price", icon: BadgeEuroIcon },
  label: { label: "Label", icon: TagIcon },
  qr: { label: "QR code", icon: QrCodeIcon },
  shape: { label: "Shape", icon: ShapesIcon },
};

/** Element types in tool-rail order. */
export const TOOL_ORDER: readonly ElementType[] = ELEMENT_TYPES;
