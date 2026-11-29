import { readFileSync } from "node:fs";
import path from "node:path";

import type { BrowserContext, Page } from "@playwright/test";

// Renders an exported PDF with pdf.js and compares it with the editor's canvas.
// pdf.js runs in a blank page on a fake origin; its files come from node_modules.

const PDFJS_DIR = path.join(process.cwd(), "node_modules/pdfjs-dist/build");
const ORIGIN = "http://pdfjs.test";
/** Resolution of the comparison: 2 px per point (144 dpi). */
const PX_PER_PT = 2;

export type Comparison = {
  /** Share of pixels that differ beyond anti-aliasing (0–1). */
  ratio: number;
  canvasPng: Buffer;
  pdfPng: Buffer;
  diffPng: Buffer;
};

/** Exports the poster open in `page` and compares the PDF with its canvas. */
export async function comparePdfWithCanvas(
  page: Page,
  context: BrowserContext,
): Promise<Comparison> {
  await page.evaluate(() => window.__editor!.canvasSettled());
  // Konva draws the page itself at an exact size: a screenshot would be off by up to a
  // pixel where the page sits at a fractional screen position.
  const size = await page.evaluate(() => window.__editor!.store.getState().document.page);
  const widthPx = Math.round(size.width * PX_PER_PT);
  const heightPx = Math.round(size.height * PX_PER_PT);
  const dataUrl = await page.evaluate((w) => window.__editor!.capturePage(w), widthPx);
  if (!dataUrl) throw new Error("no page on the canvas");
  const canvasPng = Buffer.from(dataUrl.split(",")[1]!, "base64");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const pdf = readFileSync(await (await download).path());

  const viewer = await context.newPage();
  try {
    await viewer.route(`${ORIGIN}/**`, (route) => {
      const file = new URL(route.request().url()).pathname.slice(1);
      if (!file)
        return route.fulfill({
          body: "<!doctype html><title>pdf</title>",
          contentType: "text/html",
        });
      return route.fulfill({
        body: readFileSync(path.join(PDFJS_DIR, path.basename(file))),
        contentType: "text/javascript",
      });
    });
    await viewer.goto(`${ORIGIN}/`);
    const result = await viewer.evaluate(compareInPage, {
      origin: ORIGIN,
      pdfBase64: pdf.toString("base64"),
      canvasBase64: canvasPng.toString("base64"),
      widthPx,
      heightPx,
    });
    const png = (dataUrl: string) => Buffer.from(dataUrl.split(",")[1]!, "base64");
    return { ratio: result.ratio, canvasPng, pdfPng: png(result.pdf), diffPng: png(result.diff) };
  } finally {
    await viewer.close();
  }
}

/** Runs inside the browser page. Must be self-contained (it's serialized). */
async function compareInPage(args: {
  origin: string;
  pdfBase64: string;
  canvasBase64: string;
  widthPx: number;
  heightPx: number;
}) {
  const { origin, pdfBase64, canvasBase64, widthPx: w, heightPx: h } = args;
  type PdfJs = {
    GlobalWorkerOptions: { workerSrc: string };
    getDocument: (src: { data: Uint8Array }) => {
      promise: Promise<{ getPage: (n: number) => Promise<PdfPage> }>;
    };
  };
  type PdfPage = {
    getViewport: (o: { scale: number }) => { width: number };
    render: (o: object) => { promise: Promise<void> };
  };
  const pdfjs = (await import(/* webpackIgnore: true */ `${origin}/pdf.min.mjs`)) as PdfJs;
  pdfjs.GlobalWorkerOptions.workerSrc = `${origin}/pdf.worker.min.mjs`;

  const canvasOf = () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };

  // The PDF, rendered at the same pixel size as the screenshot.
  const pdfCanvas = canvasOf();
  const data = Uint8Array.from(atob(pdfBase64), (c) => c.charCodeAt(0));
  const doc = await pdfjs.getDocument({ data }).promise;
  const pdfPage = await doc.getPage(1);
  const viewport = pdfPage.getViewport({ scale: w / pdfPage.getViewport({ scale: 1 }).width });
  await pdfPage.render({ canvasContext: pdfCanvas.getContext("2d"), viewport, canvas: pdfCanvas })
    .promise;

  // The canvas screenshot.
  const shotCanvas = canvasOf();
  const img = new Image();
  img.src = `data:image/png;base64,${canvasBase64}`;
  await img.decode();
  shotCanvas.getContext("2d")!.drawImage(img, 0, 0, w, h);

  const a = pdfCanvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  const b = shotCanvas.getContext("2d")!.getImageData(0, 0, w, h).data;

  // A pixel only counts as different if no pixel within 1 px in the other image is
  // close in colour. That ignores anti-aliasing (edges a sub-pixel apart) but catches
  // anything actually moved, missing or recoloured.
  const CLOSE = 60; // sum of |ΔR| + |ΔG| + |ΔB|
  const near = (src: Uint8ClampedArray, other: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * w + x) * 4;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = (ny * w + nx) * 4;
        const d =
          Math.abs(src[i]! - other[j]!) +
          Math.abs(src[i + 1]! - other[j + 1]!) +
          Math.abs(src[i + 2]! - other[j + 2]!);
        if (d <= CLOSE) return true;
      }
    }
    return false;
  };

  const bad = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!near(a, b, x, y) || !near(b, a, x, y)) bad[y * w + x] = 1;
    }
  }

  // Count only solid 2 × 2 blocks of differences. Two rasterizers anti-alias glyph
  // edges differently, which leaves 1 px outlines; anything that's really out of place
  // (by ≥ 2 px, i.e. 1 pt at 2 px per point) still forms blocks.
  const diffCanvas = canvasOf();
  const ctx = diffCanvas.getContext("2d")!;
  const out = ctx.createImageData(w, h);
  let different = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const counted =
        x + 1 < w && y + 1 < h && bad[i] && bad[i + 1] && bad[i + w] && bad[i + w + 1];
      if (counted) different++;
      // Faded canvas image; counted differences in red, ignored edge noise in orange.
      const o = i * 4;
      const [r, g, bl] = counted
        ? [255, 0, 0]
        : bad[i]
          ? [255, 200, 120]
          : [170 + b[o]! / 3, 170 + b[o + 1]! / 3, 170 + b[o + 2]! / 3];
      out.data[o] = r;
      out.data[o + 1] = g;
      out.data[o + 2] = bl;
      out.data[o + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return {
    ratio: different / (w * h),
    pdf: pdfCanvas.toDataURL("image/png"),
    diff: diffCanvas.toDataURL("image/png"),
  };
}
