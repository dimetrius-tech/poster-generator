// Renders the landing page's images from the real app:
// - public/landing/editor.png: the editor with a template open (hero screenshot);
// - src/app/opengraph-image.png: the 1200×630 preview shown when the site is shared;
// - src/app/apple-icon.png: the home-screen icon, from src/app/icon.svg.
//
// Usage (any build works; it only uses the UI):
//   pnpm build && pnpm start --port 3100   # in one terminal
//   pnpm landing:images                    # in another

import { readFile } from "node:fs/promises";

import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";

const browser = await chromium.launch();
try {
  // 1. Hero screenshot: a template open, the headline selected (shows the tools at work).
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
  });
  await page.goto(BASE_URL);
  await page.getByRole("button", { name: 'Use the "Electronics deal" template' }).click();
  await page.waitForURL(/\/editor\?draft=/);
  await page.getByRole("button", { name: /^Text: NOISE-CANCELLING/ }).click();
  await page.mouse.move(0, 0); // no hover effects
  await page.waitForTimeout(1500); // images decoded, autosave settled
  await page.screenshot({ path: "public/landing/editor.png" });
  console.log("public/landing/editor.png");

  // 2. Open Graph image: the pitch next to the screenshot.
  const shot = (await readFile("public/landing/editor.png")).toString("base64");
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await og.setContent(`<!doctype html>
    <style>
      body { margin: 0; width: 1200px; height: 630px; display: flex; align-items: center;
        gap: 48px; padding: 0 0 0 72px; box-sizing: border-box; overflow: hidden;
        background: #0f172a; color: #f8fafc; font-family: Inter, system-ui, sans-serif; }
      h1 { font-size: 64px; line-height: 1.05; margin: 0 0 24px; letter-spacing: -1.5px; }
      p { font-size: 26px; line-height: 1.4; margin: 0; color: #cbd5e1; }
      .text { flex: 0 0 440px; }
      .tag { display: inline-block; margin-top: 32px; padding: 8px 16px; border-radius: 8px;
        background: #facc15; color: #0f172a; font-weight: 700; font-size: 22px; }
      img { width: 900px; border-radius: 14px; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
    </style>
    <div class="text">
      <h1>Poster Generator</h1>
      <p>Design ad posters in your browser and download print-ready vector PDFs.</p>
      <span class="tag">No sign-up</span>
    </div>
    <img src="data:image/png;base64,${shot}">`);
  await og.evaluate(() => document.fonts.ready);
  await og.screenshot({ path: "src/app/opengraph-image.png" });
  console.log("src/app/opengraph-image.png");

  // 3. Apple touch icon from the SVG icon.
  const svg = await readFile("src/app/icon.svg", "utf8");
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await icon.setContent(
    `<style>html,body{margin:0}svg{display:block;width:180px;height:180px}</style>${svg}`,
  );
  await icon.screenshot({ path: "src/app/apple-icon.png", omitBackground: true });
  console.log("src/app/apple-icon.png");
} finally {
  await browser.close();
}
