import { z } from "zod";

// pageSizes.ts imports only types from this file, so this is not a runtime cycle.
import { getPageDimensions } from "./pageSizes";

/**
 * The poster document: the single source of truth that both renderers draw.
 * All lengths are PDF points (1 pt = 1/72 inch). Rotation is in degrees, clockwise,
 * around the element's top-left corner (x, y), which matches Konva's default origin.
 */

export const DOCUMENT_VERSION = 2;

const hexColor = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, {
  message: "Expected a hex color like #1a2b3c",
});

export const pageSizeIdSchema = z.enum(["A3", "A4", "A5", "Letter"]);
export const orientationSchema = z.enum(["portrait", "landscape"]);

export const pageSchema = z.object({
  size: pageSizeIdSchema,
  orientation: orientationSchema,
  width: z.number().positive(),
  height: z.number().positive(),
  background: hexColor,
});

const baseElementShape = {
  id: z.string().min(1),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotation: z.number(),
  zIndex: z.number().int(),
  locked: z.boolean(),
  hidden: z.boolean(),
};

const textStyleShape = {
  fontFamily: z.string().min(1),
  fontSize: z.number().positive(),
  fontWeight: z.enum(["normal", "bold"]),
  fill: hexColor,
  align: z.enum(["left", "center", "right"]),
  lineHeight: z.number().positive(),
};

export const textElementSchema = z.object({
  ...baseElementShape,
  type: z.literal("text"),
  text: z.string(),
  ...textStyleShape,
});

export const imageElementSchema = z.object({
  ...baseElementShape,
  type: z.literal("image"),
  /** Points to an image blob in the asset store. `null` draws a placeholder. */
  assetId: z.string().min(1).nullable(),
  fit: z.enum(["contain", "cover"]),
});

export const priceElementSchema = z.object({
  ...baseElementShape,
  type: z.literal("price"),
  amount: z.number().nonnegative(),
  /** ISO 4217 currency code, e.g. "EUR". */
  currency: z.string().regex(/^[A-Z]{3}$/),
  /** BCP 47 locale used for number formatting, e.g. "de-DE". */
  locale: z.string().min(2),
  /** Draws a line through the number, for an "old price" next to the new one. Added in v2. */
  strikethrough: z.boolean(),
  ...textStyleShape,
});

export const labelElementSchema = z.object({
  ...baseElementShape,
  type: z.literal("label"),
  text: z.string(),
  ...textStyleShape,
  backgroundColor: hexColor,
  cornerRadius: z.number().nonnegative(),
  padding: z.number().nonnegative(),
});

export const qrElementSchema = z.object({
  ...baseElementShape,
  type: z.literal("qr"),
  /**
   * URL or text encoded in the QR code. Empty is allowed while the user is typing;
   * the renderers show a hint instead of a code.
   */
  value: z.string(),
  foreground: hexColor,
  background: hexColor,
});

export const shapeElementSchema = z.object({
  ...baseElementShape,
  type: z.literal("shape"),
  shape: z.enum(["rect", "ellipse"]),
  fill: hexColor,
  stroke: hexColor,
  strokeWidth: z.number().nonnegative(),
  /** Only used by rectangles. */
  cornerRadius: z.number().nonnegative(),
});

export const posterElementSchema = z.discriminatedUnion("type", [
  textElementSchema,
  imageElementSchema,
  priceElementSchema,
  labelElementSchema,
  qrElementSchema,
  shapeElementSchema,
]);

export const posterDocumentSchema = z
  .object({
    version: z.literal(DOCUMENT_VERSION),
    id: z.string().min(1),
    name: z.string(),
    page: pageSchema,
    elements: z.array(posterElementSchema),
  })
  .superRefine((doc, ctx) => {
    // width/height are stored for convenience, but must agree with size + orientation.
    const expected = getPageDimensions(doc.page.size, doc.page.orientation);
    if (
      Math.abs(doc.page.width - expected.width) > 0.01 ||
      Math.abs(doc.page.height - expected.height) > 0.01
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["page"],
        message: `Page size doesn't match ${doc.page.size} ${doc.page.orientation}`,
      });
    }

    // Selection and the canvas find elements by id, so ids must be unique.
    const seen = new Set<string>();
    doc.elements.forEach((el, index) => {
      if (seen.has(el.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["elements", index, "id"],
          message: `Duplicate element id "${el.id}"`,
        });
      }
      seen.add(el.id);
    });
  });

export type PageSizeId = z.infer<typeof pageSizeIdSchema>;
export type Orientation = z.infer<typeof orientationSchema>;
export type Page = z.infer<typeof pageSchema>;
export type TextElement = z.infer<typeof textElementSchema>;
export type ImageElement = z.infer<typeof imageElementSchema>;
export type PriceElement = z.infer<typeof priceElementSchema>;
export type LabelElement = z.infer<typeof labelElementSchema>;
export type QrElement = z.infer<typeof qrElementSchema>;
export type ShapeElement = z.infer<typeof shapeElementSchema>;
export type PosterElement = z.infer<typeof posterElementSchema>;
export type ElementType = PosterElement["type"];
export type PosterDocument = z.infer<typeof posterDocumentSchema>;

export const ELEMENT_TYPES = [
  "text",
  "image",
  "price",
  "label",
  "qr",
  "shape",
] as const satisfies readonly ElementType[];
