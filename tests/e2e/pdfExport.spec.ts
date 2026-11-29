import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { addElement, getSelectedId, openEditor, update } from "./helpers";

const downloadButton = (page: Page) => page.getByRole("button", { name: "Download PDF" });
const problemsPanel = (page: Page) =>
  page.getByRole("alert").filter({ hasText: "before downloading the PDF" });

/** Adds an element straight through the store (no file picker), returns its id. */
const addViaStore = (page: Page, type: "image" | "qr") =>
  page.evaluate((type) => window.__editor!.store.getState().addElement(type), type);

test("Download PDF saves a vector PDF named after the poster", async ({ page }) => {
  await openEditor(page);
  await addElement(page, "text");
  await addElement(page, "price");
  await page.keyboard.press("Escape"); // deselect, so the panel shows the poster's name
  await page.getByLabel("Name").fill("Summer sale!");
  await page.getByLabel("Name").press("Enter");

  // Slow the font download a little, so the loading state is visible.
  await page.route("**/fonts/*.ttf", async (route) => {
    await new Promise((r) => setTimeout(r, 300));
    await route.continue();
  });
  const download = page.waitForEvent("download");
  await downloadButton(page).click();
  await expect(page.getByRole("button", { name: "Preparing PDF…" })).toBeDisabled();

  const file = await download;
  expect(file.suggestedFilename()).toBe("summer-sale.pdf");
  const pdf = readFileSync(await file.path()).toString("latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf).toMatch(/\/MediaBox \[0 0 595\.28\d* 841\.89\d*\]/);
  expect(pdf).toMatch(/\/FontFile2/);
  await expect(downloadButton(page)).toBeEnabled();
});

test("a quick double click makes one PDF", async ({ page }) => {
  await openEditor(page);
  await addElement(page, "shape");
  let downloads = 0;
  page.on("download", () => downloads++);
  const first = page.waitForEvent("download");
  await downloadButton(page).evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });
  await first;
  await page.waitForTimeout(1000);
  expect(downloads).toBe(1);
});

test("an unfinished poster can't be exported until it's fixed", async ({ page }) => {
  await openEditor(page);
  await addElement(page, "text");
  const image = await addViaStore(page, "image");
  const qr = await addViaStore(page, "qr");
  await update(page, qr, { value: "" });

  let downloaded = false;
  page.on("download", () => (downloaded = true));
  await downloadButton(page).click();

  const panel = problemsPanel(page);
  await expect(panel).toContainText("Fix these 2 things");
  await expect(panel.getByRole("listitem")).toHaveText([
    /QR code: add a link or text/,
    /Image placeholder: no image yet/,
  ]);

  // "Show" selects the element so it can be fixed.
  await panel.getByRole("listitem").nth(1).getByRole("button", { name: "Show" }).click();
  expect(await getSelectedId(page)).toBe(image);

  // The list follows the edits, and closes when nothing is left.
  await update(page, qr, { value: "https://example.com" });
  await expect(panel.getByRole("listitem")).toHaveCount(2); // QR: not in PDFs yet (next step)
  await page.evaluate(
    (ids) => ids.forEach((id) => window.__editor!.store.getState().deleteElement(id)),
    [image, qr],
  );
  await expect(panel).toHaveCount(0);
  expect(downloaded).toBe(false);

  const download = page.waitForEvent("download");
  await downloadButton(page).click();
  expect((await download).suggestedFilename()).toBe("untitled-poster.pdf");
});

test("hidden unfinished elements don't block the export", async ({ page }) => {
  await openEditor(page);
  const image = await addViaStore(page, "image");
  await update(page, image, { hidden: true });
  const download = page.waitForEvent("download");
  await downloadButton(page).click();
  await download;
  await expect(problemsPanel(page)).toHaveCount(0);
});

test("the problems list and other canvas messages don't cover each other", async ({ page }) => {
  await openEditor(page);
  await addViaStore(page, "image");
  await downloadButton(page).click();
  await expect(problemsPanel(page)).toBeVisible();
  await page.evaluate(() => window.__editor!.ui.getState().setNotice("Something else happened."));
  const notice = page.getByRole("alert").filter({ hasText: "Something else happened." });
  const a = (await problemsPanel(page).boundingBox())!;
  const b = (await notice.boundingBox())!;
  expect(a.y >= b.y + b.height || b.y >= a.y + a.height).toBe(true);
});
