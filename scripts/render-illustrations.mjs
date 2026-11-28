// Turns the template illustrations (hand-written SVGs in src/templates/illustrations)
// into transparent PNGs in public/templates. PNG, not SVG, because the asset store and
// the PDF export (react-pdf) only accept PNG or JPEG.
//
// Usage: pnpm templates:illustrations   (re-run after editing an SVG)

import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const SOURCE_DIR = "src/templates/illustrations";
const OUTPUT_DIR = "public/templates";
/** Long side in pixels: sharp on a printed A4 poster at the size templates use. */
const LONG_SIDE = 1200;

const files = (await readdir(SOURCE_DIR)).filter((f) => f.endsWith(".svg"));
await mkdir(OUTPUT_DIR, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const file of files) {
    const svg = await readFile(path.join(SOURCE_DIR, file), "utf8");
    const viewBox = /viewBox="([\d.\s-]+)"/.exec(svg)?.[1].trim().split(/\s+/).map(Number);
    if (!viewBox || viewBox.length !== 4) throw new Error(`${file}: missing viewBox`);
    const [, , w, h] = viewBox;
    const scale = LONG_SIDE / Math.max(w, h);
    const width = Math.round(w * scale);
    const height = Math.round(h * scale);

    await page.setViewportSize({ width, height });
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}svg{display:block}</style>` +
        svg.replace("<svg ", `<svg width="${width}" height="${height}" `),
    );
    const out = path.join(OUTPUT_DIR, file.replace(/\.svg$/, ".png"));
    await page.screenshot({ path: out, omitBackground: true });
    console.log(`${out} (${width}×${height})`);
  }
} finally {
  await browser.close();
}
