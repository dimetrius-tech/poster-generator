import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import type { PosterElement } from "@/lib/document/schema";

import { addElement, update } from "./helpers";
import { comparePdfWithCanvas } from "./pdfCompare";

// The PDF must look like the canvas: both draw the same document (CLAUDE.md: "one
// document, two renderers"). Text wrapping and position are the known risk.
test.use({ viewport: { width: 1280, height: 1000 } });

/**
 * Most a PDF may differ from the canvas, as a share of pixels (see pdfCompare.ts for
 * what counts). Measured when this was written: 0.000–0.079 % for matching posters;
 * with one fix undone, 0.54 % (image clip not rotated) to 10.9 % (rotation origin),
 * 0.89 % (kerning across spaces) and 3.5 % (no vertical text correction).
 */
const MAX_DIFFERENCE = 0.002;

async function openTemplate(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: `Use the "${name}" template` }).click();
  await page.waitForFunction(() => window.__editor !== undefined);
}

async function expectPdfMatchesCanvas(page: Page) {
  const result = await comparePdfWithCanvas(page, page.context());
  const info = test.info();
  if (result.ratio >= MAX_DIFFERENCE) {
    await info.attach("canvas.png", { body: result.canvasPng, contentType: "image/png" });
    await info.attach("pdf.png", { body: result.pdfPng, contentType: "image/png" });
    await info.attach("diff.png", { body: result.diffPng, contentType: "image/png" });
  }
  info.annotations.push({
    type: "difference",
    description: `${(result.ratio * 100).toFixed(3)} %`,
  });
  expect(result.ratio, "share of pixels that differ (see diff.png)").toBeLessThan(MAX_DIFFERENCE);
}

for (const name of ["Electronics deal", "Café drink special", "Fashion new collection"]) {
  test(`the PDF of the "${name}" template matches the canvas`, async ({ page }) => {
    await openTemplate(page, name);
    await expectPdfMatchesCanvas(page);
  });
}

test("rotated elements, cover/contain images and wrapped text match the canvas", async ({
  page,
}) => {
  // Start from a template for its stored image, then replace the design.
  await openTemplate(page, "Electronics deal");
  await page.evaluate(() => {
    const store = window.__editor!.store;
    const { document } = store.getState();
    const image = document.elements.find((el) => el.type === "image");
    if (image?.type !== "image") throw new Error("template image missing");
    const base = { locked: false, hidden: false, rotation: 0 };
    const text = { fontWeight: "normal" as const, align: "left" as const, lineHeight: 1.2 };
    const elements: PosterElement[] = [
      {
        ...base,
        ...image,
        id: "cover",
        x: 40,
        y: 40,
        width: 150,
        height: 260,
        fit: "cover",
        rotation: 12,
        zIndex: 0,
      },
      {
        ...base,
        ...image,
        id: "contain",
        x: 260,
        y: 60,
        width: 280,
        height: 160,
        fit: "contain",
        rotation: -20,
        zIndex: 1,
      },
      {
        ...base,
        id: "para",
        type: "text",
        x: 40,
        y: 340,
        width: 300,
        height: 100,
        zIndex: 2,
        text: "Soft wool coats and knitwear, made to last for many winters to come.",
        fontFamily: "Playfair Display",
        fontSize: 22,
        fill: "#1c1917",
        ...text,
        align: "right",
        lineHeight: 1.6,
      },
      {
        // Kerned pairs next to spaces (" W", "y W", "T "): browsers don't kern across
        // spaces, so the PDF mustn't either.
        ...base,
        id: "kerned",
        type: "text",
        x: 40,
        y: 470,
        width: 520,
        height: 40,
        zIndex: 8,
        text: "Wavy Wool • Tawny Velvet • Yarn To Wear",
        fontFamily: "Playfair Display",
        fontSize: 30,
        fill: "#7c2d12",
        ...text,
        fontWeight: "bold",
      },
      {
        ...base,
        id: "label",
        type: "label",
        x: 380,
        y: 360,
        width: 150,
        height: 40,
        rotation: 8,
        zIndex: 3,
        text: "NEW IN",
        fontFamily: "Inter",
        fontSize: 16,
        fill: "#ffffff",
        ...text,
        fontWeight: "bold",
        align: "center",
        backgroundColor: "#1c1917",
        cornerRadius: 6,
        padding: 10,
      },
      {
        ...base,
        id: "qr",
        type: "qr",
        x: 400,
        y: 520,
        width: 110,
        height: 110,
        rotation: 45,
        zIndex: 4,
        value: "https://example.com/rotated",
        foreground: "#0f172a",
        background: "#facc15",
      },
      {
        ...base,
        id: "ring",
        type: "shape",
        x: 60,
        y: 560,
        width: 160,
        height: 90,
        rotation: -30,
        zIndex: 5,
        shape: "ellipse",
        fill: "#bfdbfe",
        stroke: "#1d4ed8",
        strokeWidth: 5,
        cornerRadius: 0,
      },
      {
        ...base,
        id: "old",
        type: "price",
        x: 60,
        y: 720,
        width: 100,
        height: 40,
        zIndex: 6,
        amount: 129,
        currency: "EUR",
        locale: "de-DE",
        strikethrough: true,
        fontFamily: "Oswald",
        fontSize: 36,
        fill: "#dc2626",
        ...text,
        fontWeight: "bold",
        lineHeight: 1,
      },
      {
        ...base,
        id: "new",
        type: "price",
        x: 300,
        y: 700,
        width: 100,
        height: 40,
        rotation: -6,
        zIndex: 7,
        amount: 89.9,
        currency: "USD",
        locale: "en-US",
        strikethrough: false,
        fontFamily: "Inter",
        fontSize: 48,
        fill: "#111827",
        ...text,
        fontWeight: "bold",
      },
    ];
    store.setState({
      document: { ...document, page: { ...document.page, background: "#f8fafc" }, elements },
      selectedId: null,
    });
  });
  await expectPdfMatchesCanvas(page);
});

test("an uploaded photo (stored as JPEG) matches the canvas, cropped and rotated", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForFunction(() => window.__editor !== undefined);
  const image = await addElement(page, "image");
  // A WebP without transparency is converted to JPEG on upload.
  await page
    .getByTestId("image-file-input")
    .setInputFiles(path.join(__dirname, "fixtures", "photo-300x300.webp"));
  await expect
    .poll(() =>
      page.evaluate(
        (id) => window.__editor!.store.getState().document.elements.find((el) => el.id === id),
        image.id,
      ),
    )
    .toMatchObject({ assetId: expect.any(String) });
  await update(page, image.id, { width: 360, height: 180, fit: "cover", rotation: 15 });
  await page.keyboard.press("Escape");
  await expectPdfMatchesCanvas(page);
});
