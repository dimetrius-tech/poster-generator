// Renders the start-screen preview of each template (public/templates/previews/<id>.png)
// by opening it in the real editor, so previews always match what users get.
//
// Usage (needs the e2e build, which exposes window.__editor):
//   NEXT_PUBLIC_E2E=1 pnpm build && pnpm start --port 3100   # in one terminal
//   pnpm templates:previews                                 # in another

import { mkdir } from "node:fs/promises";

import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";
const OUTPUT_DIR = "public/templates/previews";
const TEMPLATES = ["electronics-deal", "cafe-special", "fashion-collection"];

await mkdir(OUTPUT_DIR, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const id of TEMPLATES) {
    await page.goto(BASE_URL);
    await page.locator(`button[aria-describedby="template-${id}-description"]`).click();
    await page.waitForURL(/\/editor\?draft=/);
    await page.waitForFunction(() => window.__editor !== undefined);
    // Let the images decode and the text sizes settle.
    await page.waitForTimeout(2000);
    const rect = await page.evaluate(() => window.__editor.getPageRect());
    const out = `${OUTPUT_DIR}/${id}.png`;
    await page.screenshot({ path: out, clip: rect });
    console.log(`${out} (${Math.round(rect.width)}×${Math.round(rect.height)})`);
  }
} finally {
  await browser.close();
}
