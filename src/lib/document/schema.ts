import { z } from "zod";

/**
 * The poster document: the single source of truth that both renderers draw.
 * All lengths are PDF points (1 pt = 1/72 inch). Rotation is in degrees, clockwise,
 * around the element's top-left corner (x, y), which matches Konva's default origin.
 */

export const DOCUMENT_VERSION = 1;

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
  /** URL or text encoded in the QR code. */
  value: z.string().min(1),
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

export const posterDocumentSchema = z.object({
  version: z.literal(DOCUMENT_VERSION),
  id: z.string().min(1),
  name: z.string(),
  page: pageSchema,
  elements: z.array(posterElementSchema),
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
