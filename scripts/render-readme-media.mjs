// Records the README's demo GIF and screenshots from the real app:
//   docs/media/demo.gif           start screen → template → edit → snap → Download PDF → the PDF
//   docs/media/start-screen.png   docs/media/editor.png   docs/media/pdf.png
//   docs/media/snapping.png       an element mid-drag, with the alignment guides
//   docs/media/pdf-vs-canvas.png  the editor's canvas next to the downloaded PDF
//
// The GIF is encoded in the browser with gifenc (no ffmpeg needed). A fake cursor is
// drawn into the page so viewers can follow the clicks.
//
// Usage (any build works; it only uses the UI):
//   pnpm build && pnpm start --port 3100   # in one terminal
//   pnpm readme:media                      # in another

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";
const VIEWPORT = { width: 1280, height: 800 };
const GIF_WIDTH = 960;
const OUT = "docs/media";
const LIBS = "http://libs.test"; // fake origin serving gifenc and pdf.js to the encoder page

/** @type {{ png: Buffer; delay: number }[]} */
const frames = [];

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: VIEWPORT });
  await page.addInitScript(() => {
    // A visible cursor (headless screenshots have none) that follows the mouse.
    addEventListener("DOMContentLoaded", () => {
      const cursor = document.createElement("div");
      cursor.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
      Object.assign(cursor.style, {
        position: "fixed",
        left: "-40px",
        top: "-40px",
        zIndex: "2147483647",
        pointerEvents: "none",
        transform: "translate(-3px, -2px)",
      });
      cursor.id = "demo-cursor";
      document.body.append(cursor);
      addEventListener(
        "pointermove",
        (e) => {
          cursor.style.left = `${e.clientX}px`;
          cursor.style.top = `${e.clientY}px`;
        },
        { capture: true },
      );
    });
  });

  const shot = async (delay) => frames.push({ png: await page.screenshot(), delay });
  /** A README screenshot: like a frame, but without the demo cursor. */
  const still = async (name) => {
    const cursor = page.locator("#demo-cursor");
    await cursor.evaluate((el) => (el.style.visibility = "hidden"));
    await writeFile(path.join(OUT, name), await page.screenshot());
    await cursor.evaluate((el) => (el.style.visibility = "visible"));
  };
  /** Glides the cursor to an element (a few frames), then clicks it. */
  const clickOn = async (locator, { frames: n = 4 } = {}) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error(`not visible: ${locator}`);
    const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const from = await page.evaluate(() => window.__demoMouse ?? { x: 640, y: 400 });
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      await page.mouse.move(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
      await shot(60);
    }
    await page.evaluate((p) => (window.__demoMouse = p), to);
    await locator.click();
  };

  // 1. The start screen.
  await page.goto(BASE_URL);
  await page.mouse.move(640, 400);
  await page.waitForTimeout(600);
  await shot(1600);
  await still("start-screen.png");

  // 2. "Start designing" scrolls to the templates; open one.
  await clickOn(page.getByRole("link", { name: "Start designing" }));
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(120);
    await shot(80);
  }
  await page.waitForTimeout(600);
  await shot(700);
  await clickOn(page.getByRole("button", { name: 'Use the "Electronics deal" template' }));
  await page.waitForURL(/\/editor\?draft=/);
  await page.waitForTimeout(1500); // fonts, image, autosave
  await shot(1100);

  // 3. Edit the headline.
  await clickOn(page.getByRole("button", { name: /^Text: NOISE-CANCELLING/ }));
  await page.waitForTimeout(300);
  await shot(500);
  const content = page.getByLabel("Content");
  await clickOn(content);
  await content.press("ControlOrMeta+a");
  const headline = "WIRELESS\nHEADPHONES";
  for (let i = 0; i < headline.length; i++) {
    await page.keyboard.type(headline[i] === "\n" ? "" : headline[i]);
    if (headline[i] === "\n") await page.keyboard.press("Enter");
    if (i % 3 === 2 || i === headline.length - 1) await shot(90);
  }
  await page.waitForTimeout(400);
  await shot(900);

  // 4. Lower the price.
  await clickOn(page.getByRole("button", { name: "Price: €89.00" }));
  const amount = page.getByLabel("Amount");
  await clickOn(amount);
  await amount.press("ControlOrMeta+a");
  await page.keyboard.type("79");
  await amount.press("Enter");
  await page.getByRole("status").filter({ hasText: "Saved" }).waitFor(); // autosave done
  await shot(1200);
  await still("editor.png");

  // 5. Drag the badge to the page's centre: it snaps, and guides show what it lines up with.
  // Konva puts itself on window (for its devtools), which tells us where things are drawn.
  const rectOf = (name) =>
    page.evaluate((name) => {
      const stage = window.Konva.stages.find((s) => s.container().checkVisibility());
      const node = stage.findOne(name);
      const r = node.getClientRect({ skipShadow: true });
      const box = stage.container().getBoundingClientRect();
      return { x: box.left + r.x, y: box.top + r.y, width: r.width, height: r.height };
    }, name);
  const badge = await rectOf("#badge");
  const sheet = await rectOf(".page");
  const from = { x: badge.x + badge.width / 2, y: badge.y + badge.height / 2 };
  // A little past the centre and down: it snaps to the centre line and to the headline.
  const to = { x: sheet.x + sheet.width / 2 + 3, y: from.y + 5 };
  await clickOn(page.getByRole("button", { name: "Label: LIMITED OFFER" }));
  await page.mouse.move(from.x, from.y);
  await shot(300);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    await page.mouse.move(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, {
      steps: 3,
    });
    await shot(70);
  }
  await page.waitForTimeout(200);
  await shot(1200);
  await still("snapping.png");
  await page.mouse.up();
  await page.evaluate((p) => (window.__demoMouse = p), to);
  await page.getByRole("status").filter({ hasText: "Saved" }).waitFor();
  await shot(500);

  // 6. Download the PDF.
  const download = page.waitForEvent("download");
  await clickOn(page.getByRole("button", { name: "Download PDF" }));
  await shot(400);
  const pdf = await readFile(await (await download).path());

  // The page as drawn on the canvas (no selection), for the side-by-side picture.
  await page.keyboard.press("Escape"); // deselect
  await page.waitForTimeout(200);
  const canvasPage = await page.evaluate(() => {
    const stage = window.Konva.stages.find((s) => s.container().checkVisibility());
    const r = stage.findOne(".page").getClientRect({ skipShadow: true });
    return stage.toDataURL({ ...r, pixelRatio: 1600 / r.height }).split(",")[1];
  });

  // 7. Render the PDF (pdf.js) as the last frame, and encode the GIF (gifenc).
  const encoder = await browser.newPage({ viewport: VIEWPORT });
  const lib = (file) => {
    const dirs = { gifenc: "node_modules/gifenc/dist", pdfjs: "node_modules/pdfjs-dist/build" };
    const [dir, name] = file.split("/");
    return readFile(path.join(dirs[dir], name));
  };
  await encoder.route(`${LIBS}/**`, async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file)
      return route.fulfill({
        body: "<!doctype html><title>encoder</title>",
        contentType: "text/html",
      });
    return route.fulfill({ body: await lib(file), contentType: "text/javascript" });
  });
  await encoder.goto(`${LIBS}/`);

  const pdfFrame = await encoder.evaluate(
    async ({ libs, pdfBase64, width, height }) => {
      const pdfjs = await import(`${libs}/pdfjs/pdf.min.mjs`);
      pdfjs.GlobalWorkerOptions.workerSrc = `${libs}/pdfjs/pdf.worker.min.mjs`;
      const data = Uint8Array.from(atob(pdfBase64), (c) => c.charCodeAt(0));
      const page = await (await pdfjs.getDocument({ data }).promise).getPage(1);
      const scale = (height - 120) / page.getViewport({ scale: 1 }).height;
      const viewport = page.getViewport({ scale });
      const sheet = document.createElement("canvas");
      sheet.width = viewport.width;
      sheet.height = viewport.height;
      await page.render({ canvasContext: sheet.getContext("2d"), viewport, canvas: sheet }).promise;

      // The PDF page on a grey background, with a caption.
      const frame = document.createElement("canvas");
      frame.width = width;
      frame.height = height;
      const ctx = frame.getContext("2d");
      ctx.fillStyle = "#e5e7eb";
      ctx.fillRect(0, 0, width, height);
      ctx.font = "600 22px system-ui, sans-serif";
      ctx.fillStyle = "#111827";
      ctx.textAlign = "center";
      ctx.fillText("The downloaded PDF: vector text, embedded fonts", width / 2, 44);
      ctx.shadowColor = "rgba(0,0,0,.25)";
      ctx.shadowBlur = 24;
      ctx.drawImage(sheet, (width - sheet.width) / 2, 80);
      return frame.toDataURL("image/png").split(",")[1];
    },
    { libs: LIBS, pdfBase64: pdf.toString("base64"), ...VIEWPORT },
  );
  const pdfPng = Buffer.from(pdfFrame, "base64");
  await writeFile(path.join(OUT, "pdf.png"), pdfPng);
  frames.push({ png: pdfPng, delay: 3000 });

  // The canvas and the PDF side by side, at the same size.
  const sideBySide = await encoder.evaluate(
    async ({ libs, pdfBase64, canvasBase64 }) => {
      const pdfjs = await import(`${libs}/pdfjs/pdf.min.mjs`);
      pdfjs.GlobalWorkerOptions.workerSrc = `${libs}/pdfjs/pdf.worker.min.mjs`;
      const SHEET_H = 1600;
      const data = Uint8Array.from(atob(pdfBase64), (c) => c.charCodeAt(0));
      const pdfPage = await (await pdfjs.getDocument({ data }).promise).getPage(1);
      const viewport = pdfPage.getViewport({
        scale: SHEET_H / pdfPage.getViewport({ scale: 1 }).height,
      });
      const pdfSheet = document.createElement("canvas");
      pdfSheet.width = viewport.width;
      pdfSheet.height = viewport.height;
      await pdfPage.render({ canvasContext: pdfSheet.getContext("2d"), viewport, canvas: pdfSheet })
        .promise;
      const canvasSheet = new Image();
      canvasSheet.src = `data:image/png;base64,${canvasBase64}`;
      await canvasSheet.decode();

      const W = pdfSheet.width;
      const GAP = 140;
      const PAD = 100;
      const frame = document.createElement("canvas");
      frame.width = PAD * 2 + W * 2 + GAP;
      frame.height = PAD + SHEET_H + 200;
      const ctx = frame.getContext("2d");
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 0, frame.width, frame.height);
      const sheets = [
        [canvasSheet, "Editor", "Konva canvas"],
        [pdfSheet, "Exported PDF", "react-pdf, vector"],
      ];
      sheets.forEach(([sheet, title, subtitle], i) => {
        const x = PAD + i * (W + GAP);
        ctx.save();
        ctx.shadowColor = "rgba(15, 23, 42, .2)";
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 12;
        ctx.drawImage(sheet, x, PAD, W, SHEET_H);
        ctx.restore();
        ctx.textAlign = "center";
        ctx.fillStyle = "#0f172a";
        ctx.font = "600 48px system-ui, sans-serif";
        ctx.fillText(title, x + W / 2, PAD + SHEET_H + 90);
        ctx.fillStyle = "#475569";
        ctx.font = "36px system-ui, sans-serif";
        ctx.fillText(subtitle, x + W / 2, PAD + SHEET_H + 145);
      });
      return frame.toDataURL("image/png").split(",")[1];
    },
    { libs: LIBS, pdfBase64: pdf.toString("base64"), canvasBase64: canvasPage },
  );
  await writeFile(path.join(OUT, "pdf-vs-canvas.png"), Buffer.from(sideBySide, "base64"));

  const gif = await encoder.evaluate(
    async ({ libs, frames, width }) => {
      const { GIFEncoder, quantize, applyPalette } = await import(`${libs}/gifenc/gifenc.esm.js`);
      const encoder = GIFEncoder();
      for (const { png, delay } of frames) {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const height = Math.round((img.height * width) / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        const palette = quantize(data, 256);
        encoder.writeFrame(applyPalette(data, palette), width, height, { palette, delay });
      }
      encoder.finish();
      const bytes = encoder.bytes();
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return btoa(binary);
    },
    {
      libs: LIBS,
      frames: frames.map((f) => ({ png: f.png.toString("base64"), delay: f.delay })),
      width: GIF_WIDTH,
    },
  );
  const gifBytes = Buffer.from(gif, "base64");
  await writeFile(path.join(OUT, "demo.gif"), gifBytes);
  console.log(
    `${OUT}/demo.gif: ${frames.length} frames, ${(gifBytes.length / 1024).toFixed(0)} KB`,
  );
  console.log(
    ["start-screen", "editor", "snapping", "pdf", "pdf-vs-canvas"]
      .map((name) => `${OUT}/${name}.png`)
      .join(", "),
  );
} finally {
  await browser.close();
}
