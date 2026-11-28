export type Size = { width: number; height: number };

/** Where to draw an image inside its box, and which part of the image to use. */
export type ImageFit = {
  /** Draw rectangle, relative to the box's top-left corner. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Part of the source image to draw, in image pixels. */
  crop: { x: number; y: number; width: number; height: number };
};

/**
 * Fits an image into a box, like CSS `object-fit`:
 * - "contain" shows the whole image, centred, with empty bands if the shapes differ;
 * - "cover" fills the whole box and crops the image's overflow evenly on both sides.
 * Shared by the canvas and (later) the PDF export, so both crop identically.
 */
export function fitImage(box: Size, image: Size, fit: "contain" | "cover"): ImageFit {
  const full = { x: 0, y: 0, width: image.width, height: image.height };
  if (image.width <= 0 || image.height <= 0) {
    return { x: 0, y: 0, width: box.width, height: box.height, crop: full };
  }

  if (fit === "contain") {
    const scale = Math.min(box.width / image.width, box.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height, crop: full };
  }

  // cover: the visible part of the image has the box's aspect ratio.
  const scale = Math.max(box.width / image.width, box.height / image.height);
  const cropWidth = box.width / scale;
  const cropHeight = box.height / scale;
  return {
    x: 0,
    y: 0,
    width: box.width,
    height: box.height,
    crop: {
      x: (image.width - cropWidth) / 2,
      y: (image.height - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    },
  };
}

/** Size of a new image element: the image's proportions, at most `max` in each direction. */
export function initialImageSize(image: Size, max: Size): Size {
  const scale = Math.min(max.width / image.width, max.height / image.height, 1);
  return {
    width: Math.round(image.width * scale * 100) / 100,
    height: Math.round(image.height * scale * 100) / 100,
  };
}
