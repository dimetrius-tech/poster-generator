import { describe, expect, it } from "vitest";

import { fitImage, initialImageSize } from "./imageFit";

const box = { width: 200, height: 100 };

describe("fitImage", () => {
  it("contain: shows the whole image, centred", () => {
    const fit = fitImage(box, { width: 400, height: 400 }, "contain");
    expect(fit).toEqual({
      x: 50,
      y: 0,
      width: 100,
      height: 100,
      crop: { x: 0, y: 0, width: 400, height: 400 },
    });
  });

  it("cover: fills the box and crops the overflow evenly", () => {
    const fit = fitImage(box, { width: 400, height: 400 }, "cover");
    expect(fit).toMatchObject({ x: 0, y: 0, width: 200, height: 100 });
    // The visible part has the box's 2:1 shape, centred vertically in the image.
    expect(fit.crop).toEqual({ x: 0, y: 100, width: 400, height: 200 });
  });

  it("is the identity when the shapes match", () => {
    const fit = fitImage(box, { width: 400, height: 200 }, "cover");
    expect(fit.crop).toEqual({ x: 0, y: 0, width: 400, height: 200 });
    expect(fitImage(box, { width: 400, height: 200 }, "contain")).toMatchObject(box);
  });

  it("doesn't divide by zero for an empty image", () => {
    expect(fitImage(box, { width: 0, height: 0 }, "cover")).toMatchObject(box);
  });
});

describe("initialImageSize", () => {
  it("keeps proportions and stays within the maximum", () => {
    expect(initialImageSize({ width: 4000, height: 2000 }, { width: 300, height: 300 })).toEqual({
      width: 300,
      height: 150,
    });
  });

  it("never enlarges small images", () => {
    expect(initialImageSize({ width: 120, height: 80 }, { width: 300, height: 300 })).toEqual({
      width: 120,
      height: 80,
    });
  });
});
