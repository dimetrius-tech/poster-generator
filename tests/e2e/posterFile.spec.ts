import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import type { PosterDocument } from "@/lib/document/schema";

import { storedAsset, withFileChooser } from "./helpers";

const editorDocument = (page: Page) =>
  page.evaluate(() => window.__editor!.store.getState().document);

/** Elements without their image asset ids, which change on import. */
const withoutAssetIds = (doc: PosterDocument) =>
  doc.elements.map((el) => (el.type === "image" ? { ...el, assetId: "x" } : el));

async function openTemplate(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: `Use the "${name}" template` }).click();
  await page.waitForFunction(() => window.__editor !== undefined);
}

async function saveAsFile(page: Page) {
  await page.getByRole("button", { name: "File" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Save as poster file" }).click();
  return download;
}

test("a poster saved as a file opens the same in another browser", async ({ page, browser }) => {
  await openTemplate(page, "Electronics deal");
  const original = await editorDocument(page);

  const download = await saveAsFile(page);
  expect(download.suggestedFilename()).toBe("electronics-deal.poster.json");
  const filePath = await download.path();
  const json = JSON.parse(readFileSync(filePath, "utf8"));
  expect(json).toMatchObject({ format: "poster-generator", version: 1 });
  expect(Object.values(json.assets)).toEqual([expect.stringMatching(/^data:image\/png;base64,/)]);

  // A fresh context has empty storage, like a different browser.
  const other = await browser.newContext();
  const page2 = await other.newPage();
  await page2.goto("/");
  await expect(page2.getByText("No posters yet.")).toBeVisible();
  await page2.getByLabel("Poster file to import").setInputFiles(filePath);
  await expect(page2).toHaveURL(/\/editor\?draft=/);
  await page2.waitForFunction(() => window.__editor !== undefined);

  const imported = await editorDocument(page2);
  expect(imported.name).toBe("Electronics deal");
  expect(imported.page).toEqual(original.page);
  expect(withoutAssetIds(imported)).toEqual(withoutAssetIds(original));
  const image = imported.elements.find((el) => el.type === "image");
  if (image?.type !== "image" || !image.assetId) throw new Error("image missing");
  expect(await storedAsset(page2, image.assetId)).toMatchObject({ type: "image/png" });
  await other.close();
});

test("a poster file can be opened from the editor's File menu", async ({ page }) => {
  await openTemplate(page, "Café drink special");
  const filePath = await (await saveAsFile(page)).path();

  await openTemplate(page, "Fashion new collection");
  const fashionId = (await editorDocument(page)).id;
  // The menu item opens a file picker; Playwright answers it.
  await page.getByRole("button", { name: "File" }).click();
  const chooser = await withFileChooser(page, () =>
    page.getByRole("menuitem", { name: "Open poster file…" }).click(),
  );
  await chooser.setFiles(filePath);

  // A new draft opens (with a full page load), replacing the fashion poster on screen.
  await page.waitForURL((url) => {
    const id = url.searchParams.get("draft");
    return id !== null && id !== fashionId;
  });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Café drink special");
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Your posters" }).getByRole("listitem")).toHaveCount(
    3,
  );
});

test("a file that isn't a poster shows a clear error", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Poster file to import").setInputFiles({
    name: "notes.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ hello: "world" })),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "This isn't a poster file." }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
