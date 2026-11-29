// Renders the README's images from the real app, into docs/images:
// - editor.png:        the editor with a template open and the headline selected;
// - snapping.png:      an element mid-drag, with the alignment guides showing;
// - pdf-vs-canvas.png: the editor's canvas next to the exported PDF (rendered by pdf.js);
// - demo.gif:          a short scripted demo (needs ffmpeg: `brew install ffmpeg`).
//
// It uses the editor's test hooks (to find elements on the canvas), so it needs a build
// made with NEXT_PUBLIC_E2E=1. That's the build the e2e tests use:
//   NEXT_PUBLIC_E2E=1 pnpm build && pnpm start --port 3100   # in one terminal
//   pnpm readme:images                                        # in another

import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = "docs/images";
const PDFJS_DIR = path.join(process.cwd(), "node_modules/pdfjs-dist/build");
const TEMPLATE = "Electronics deal";

// --- Helpers -----------------------------------------------------------------------

/** Opens a fresh poster from the template and waits until the canvas is drawn. */
async function openTemplate(page) {
  await page.goto(BASE_URL);
  await page.getByRole("button", { name: `Use the "${TEMPLATE}" template` }).click();
  await page.waitForURL(/\/editor\?draft=/);
  await page.waitForFunction(() => window.__editor !== undefined);
  await page.evaluate(() => window.__editor.canvasSettled());
}

const rectOf = (page, id) => page.evaluate((id) => window.__editor.getElementRect(id), id);
const centerOf = async (page, id) => {
  const r = await rectOf(page, id);
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
/** CSS pixels per PDF point at the current zoom. */
const pxPerPt = (page) =>
  page.evaluate(() => {
    const rect = window.__editor.getPageRect();
    return rect.width / window.__editor.store.getState().document.page.width;
  });

/** Starts dragging the badge towards the page centre, stopping just short (it snaps). */
async function dragBadgeToCenter(page, mouse) {
  const from = await centerOf(page, "badge");
  const page_ = await page.evaluate(() => window.__editor.getPageRect());
  const scale = await pxPerPt(page);
  const target = { x: page_.x + page_.width / 2 + 3 * scale, y: from.y + 6 };
  await mouse.moveTo(from);
  await page.mouse.down();
  await mouse.moveTo({ x: (from.x + target.x) / 2, y: from.y + 3 }, 12);
  await mouse.moveTo(target, 12);
  await page.waitForFunction(() => window.__editor.ui.getState().guides.length > 0);
}

/** Moves the mouse in visible steps, remembering where it is. */
function smoothMouse(page) {
  let at = { x: 640, y: 400 };
  return {
    async moveTo(to, steps = 20) {
      await page.mouse.move(to.x, to.y, { steps });
      at = to;
    },
    async click(to) {
      await this.moveTo(to);
      await page.mouse.click(to.x, to.y);
    },
    get at() {
      return at;
    },
  };
}

// --- Screenshots -------------------------------------------------------------------

async function screenshots() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const mouse = smoothMouse(page);

  // 1. The editor, headline selected: shows the panels and the resize/rotate handles.
  await openTemplate(page);
  await page.evaluate(() => window.__editor.store.getState().selectElement("headline"));
  await page.mouse.move(0, 0); // no hover effects
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/editor.png` });
  console.log(`${OUT}/editor.png`);

  // 2. The PDF next to the canvas.
  await page.evaluate(() => window.__editor.store.getState().selectElement(null));
  await pdfVsCanvas(context, page);

  // 3. Snapping: mid-drag, so the guides are drawn.
  await dragBadgeToCenter(page, mouse);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/snapping.png` });
  await page.mouse.up();
  console.log(`${OUT}/snapping.png`);

  await context.close();
}

async function pdfVsCanvas(context, page) {
  const size = await page.evaluate(() => window.__editor.store.getState().document.page);
  const widthPx = Math.round(size.width * 2);
  const heightPx = Math.round(size.height * 2);
  const canvasPng = await page.evaluate((w) => window.__editor.capturePage(w), widthPx);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const pdf = await readFile(await (await download).path());

  // pdf.js runs in a blank page on a fake origin; its files come from node_modules.
  const ORIGIN = "http://pdfjs.local";
  const viewer = await context.newPage();
  await viewer.setViewportSize({ width: 1440, height: 1100 });
  await viewer.route(`${ORIGIN}/**`, async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file) return route.fulfill({ body: "<!doctype html>", contentType: "text/html" });
    return route.fulfill({
      body: await readFile(path.join(PDFJS_DIR, path.basename(file))),
      contentType: "text/javascript",
    });
  });
  await viewer.goto(`${ORIGIN}/`);
  const pdfPng = await viewer.evaluate(
    async ({ origin, pdfBase64, w }) => {
      const pdfjs = await import(`${origin}/pdf.min.mjs`);
      pdfjs.GlobalWorkerOptions.workerSrc = `${origin}/pdf.worker.min.mjs`;
      const data = Uint8Array.from(atob(pdfBase64), (c) => c.charCodeAt(0));
      const doc = await pdfjs.getDocument({ data }).promise;
      const pdfPage = await doc.getPage(1);
      const viewport = pdfPage.getViewport({ scale: w / pdfPage.getViewport({ scale: 1 }).width });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await pdfPage.render({ canvasContext: canvas.getContext("2d"), viewport, canvas }).promise;
      return canvas.toDataURL("image/png");
    },
    { origin: ORIGIN, pdfBase64: pdf.toString("base64"), w: widthPx },
  );

  await viewer.setContent(`<!doctype html>
    <style>
      body { margin: 0; padding: 48px; background: #f1f5f9; font-family: system-ui, sans-serif;
        display: flex; gap: 48px; justify-content: center; }
      figure { margin: 0; text-align: center; }
      img { width: 560px; height: ${Math.round((560 * heightPx) / widthPx)}px; display: block;
        box-shadow: 0 10px 30px rgba(15, 23, 42, .18); }
      figcaption { margin-top: 20px; font-size: 22px; font-weight: 600; color: #0f172a; }
      figcaption span { display: block; margin-top: 4px; font-size: 16px; font-weight: 400;
        color: #475569; }
    </style>
    <figure><img src="${canvasPng}"><figcaption>Editor<span>Konva canvas</span></figcaption></figure>
    <figure><img src="${pdfPng}"><figcaption>Exported PDF<span>react-pdf, vector</span></figcaption></figure>`);
  await viewer.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const body = await viewer.locator("body").boundingBox();
  await viewer.screenshot({
    path: `${OUT}/pdf-vs-canvas.png`,
    clip: { x: 0, y: 0, width: body.width, height: body.height },
  });
  await viewer.close();
  console.log(`${OUT}/pdf-vs-canvas.png`);
}

// --- Demo GIF ----------------------------------------------------------------------

async function demoGif() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
  } catch {
    console.warn("Skipped demo.gif: ffmpeg isn't installed (brew install ffmpeg).");
    return;
  }

  const size = { width: 1280, height: 800 };
  const videoDir = await mkdtemp(path.join(tmpdir(), "readme-video-"));
  const context = await browser.newContext({
    viewport: size,
    recordVideo: { dir: videoDir, size },
    acceptDownloads: true,
  });
  // Video doesn't show the mouse pointer, so draw one (only in this recording).
  await context.addInitScript(() => {
    addEventListener("DOMContentLoaded", () => {
      const dot = document.createElement("div");
      dot.style.cssText =
        "position:fixed;z-index:2147483647;width:18px;height:18px;margin:-9px 0 0 -9px;" +
        "border-radius:50%;background:rgba(15,23,42,.55);border:2px solid #fff;" +
        "pointer-events:none;transition:transform .1s;left:-50px;top:-50px";
      document.body.append(dot);
      addEventListener("mousemove", (e) => {
        dot.style.left = `${e.clientX}px`;
        dot.style.top = `${e.clientY}px`;
      });
      addEventListener("mousedown", () => (dot.style.transform = "scale(.7)"));
      addEventListener("mouseup", () => (dot.style.transform = ""));
    });
  });
  const page = await context.newPage();
  const mouse = smoothMouse(page);
  const started = Date.now();

  // Start screen → pick a template.
  await page.goto(BASE_URL);
  const card = page.getByRole("button", { name: `Use the "${TEMPLATE}" template` });
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const recordFrom = (Date.now() - started) / 1000; // skip the blank page load
  const box = await card.boundingBox();
  await mouse.click({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await page.waitForURL(/\/editor\?draft=/);
  await page.waitForFunction(() => window.__editor !== undefined);
  await page.evaluate(() => window.__editor.canvasSettled());
  await page.waitForTimeout(700);

  // Edit the headline's text.
  await mouse.click(await centerOf(page, "headline"));
  const content = page.getByRole("textbox", { name: "Content" });
  const contentBox = await content.boundingBox();
  await mouse.moveTo({ x: contentBox.x + contentBox.width / 2, y: contentBox.y + 14 });
  await content.selectText();
  await content.pressSequentially("WIRELESS\nHEADPHONES", { delay: 60 });
  await page.waitForTimeout(500);

  // Change the price.
  await mouse.click(await centerOf(page, "price"));
  const amount = page.getByRole("textbox", { name: "Amount" });
  const amountBox = await amount.boundingBox();
  await mouse.click({
    x: amountBox.x + amountBox.width / 2,
    y: amountBox.y + amountBox.height / 2,
  });
  await amount.pressSequentially("79", { delay: 120 });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);

  // Drag the badge to the centre: it snaps, with a guide.
  await dragBadgeToCenter(page, mouse);
  await page.waitForTimeout(700);
  await page.mouse.up();
  await page.waitForTimeout(500);

  // Download the PDF.
  const button = page.getByRole("button", { name: "Download PDF" });
  const buttonBox = await button.boundingBox();
  const download = page.waitForEvent("download");
  await mouse.click({
    x: buttonBox.x + buttonBox.width / 2,
    y: buttonBox.y + buttonBox.height / 2,
  });
  await download;
  await page.waitForTimeout(1200);

  const video = await page.video().path();
  await context.close(); // finishes writing the video

  // Two passes: build a palette from the video, then use it (much better colours).
  const filters = "fps=12,scale=960:-1:flags=lanczos";
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-ss",
    recordFrom.toFixed(2),
    "-i",
    video,
    "-vf",
    `${filters},split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
    `${OUT}/demo.gif`,
  ]);
  await rm(videoDir, { recursive: true, force: true });
  console.log(`${OUT}/demo.gif`);
}

// --- Run (last, so every helper above is defined) ----------------------------------

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
try {
  await screenshots();
  await demoGif();
} finally {
  await browser.close();
}
