import type { Asset } from "@/lib/storage/assets";

/** Larger files are refused before decoding, to protect memory. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** Longest side kept, in pixels: still ≈ 340 dpi across an A4 page. */
export const MAX_DIMENSION = 4000;

export class ImageUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageUploadError";
  }
}

export type ImageKind = "png" | "jpeg" | "convertible" | "heic" | "unsupported";

/**
 * What to do with a file, from its MIME type and name. PNG and JPEG are kept as they
 * are (react-pdf supports only those); formats the browser can decode are converted;
 * HEIC (iPhone photos) can't be decoded by most browsers.
 */
export function classifyImage(file: Pick<File, "type" | "name">): ImageKind {
  const type = file.type.toLowerCase();
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (type === "image/png" || ext === "png") return "png";
  if (type === "image/jpeg" || ["jpg", "jpeg"].includes(ext)) return "jpeg";
  if (type === "image/heic" || type === "image/heif" || ["heic", "heif"].includes(ext)) {
    return "heic";
  }
  if (["image/webp", "image/gif", "image/avif", "image/bmp"].includes(type)) return "convertible";
  if (["webp", "gif", "avif", "bmp"].includes(ext)) return "convertible";
  return "unsupported";
}

/** The size to store an image at: unchanged if small enough, otherwise scaled down. */
export function targetSize(width: number, height: number, max = MAX_DIMENSION) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Validates and normalizes an uploaded file into an asset that both renderers can use:
 * a PNG or JPEG, upright, at most MAX_DIMENSION on its long side. Throws ImageUploadError with a
 * message meant for the user.
 */
export async function prepareImage(file: File): Promise<Asset> {
  const kind = classifyImage(file);
  if (kind === "heic") {
    throw new ImageUploadError(
      "HEIC photos (from iPhones) aren't supported here. Please export the photo as JPEG and try again.",
    );
  }
  if (kind === "unsupported") {
    throw new ImageUploadError("Please choose a PNG, JPEG, WebP, GIF or AVIF image.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new ImageUploadError("This image is larger than 25 MB. Please choose a smaller file.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageUploadError("This file couldn't be read as an image.");
  }

  try {
    const size = targetSize(bitmap.width, bitmap.height);
    // A PNG that's small enough is stored unchanged, but only if its bytes really are a
    // PNG: a JPEG renamed to .png would otherwise be stored with the wrong type, and the
    // PDF export (which trusts the type) would fail on it.
    if (kind === "png" && size.width === bitmap.width && (await hasPngSignature(file))) {
      return { blob: file, width: bitmap.width, height: bitmap.height, type: "image/png" };
    }

    // Everything else is re-encoded through a canvas. For JPEGs this matters even at the
    // right size: phone photos store their rotation as EXIF metadata, which browsers
    // apply but the PDF library doesn't. Drawing the decoded bitmap (already rotated by
    // createImageBitmap) bakes the rotation into the pixels, and also drops metadata
    // such as the GPS location.
    const canvas = new OffscreenCanvas(size.width, size.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ImageUploadError("This image couldn't be processed.");
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    // Keep transparency as PNG; photos without it become a smaller JPEG.
    const type =
      kind === "jpeg" || !hasTransparency(ctx, size.width, size.height)
        ? "image/jpeg"
        : "image/png";
    const blob = await canvas.convertToBlob({ type, quality: 0.92 });
    return { blob, width: size.width, height: size.height, type };
  } finally {
    bitmap.close();
  }
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** True if the file starts with the 8-byte PNG signature. */
export async function hasPngSignature(blob: Blob): Promise<boolean> {
  const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  return PNG_SIGNATURE.every((byte, i) => head[i] === byte);
}

/** True if any pixel is not fully opaque. Samples a grid on very large images. */
function hasTransparency(ctx: OffscreenCanvasRenderingContext2D, width: number, height: number) {
  const { data } = ctx.getImageData(0, 0, width, height);
  const step = Math.max(1, Math.floor((width * height) / 1_000_000)) * 4;
  for (let i = 3; i < data.length; i += step) {
    if (data[i]! < 255) return true;
  }
  return false;
}
