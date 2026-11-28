import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { addElement, getElement, openEditor, update } from "./helpers";

const status = (page: Page) => page.getByRole("status").filter({ hasText: /Saved|Saving|save/ });

async function waitForSave(page: Page) {
  await expect(status(page)).toHaveText("Saved");
}

/** Makes a saved draft named `name` with one shape, and returns its id. */
async function makeDraft(page: Page, name: string) {
  await openEditor(page);
  await addElement(page, "shape");
  await page.keyboard.press("Escape");
  const field = page.getByLabel("Name");
  await field.fill(name);
  await field.press("Enter");
  await waitForSave(page);
  return page.evaluate(() => window.__editor!.store.getState().document.id);
}

test("a new poster is saved on its first edit and survives a reload", async ({ page }) => {
  await openEditor(page);
  await expect(page).toHaveURL(/\/editor$/); // nothing saved yet: no draft id
  await expect(status(page)).toHaveCount(0);

  const shape = await addElement(page, "shape");
  await update(page, shape.id, { x: 123 });
  await waitForSave(page);
  await expect(page).toHaveURL(/\/editor\?draft=/);

  await page.reload();
  await page.waitForFunction(() => window.__editor !== undefined);
  expect((await getElement(page, shape.id)).x).toBe(123);
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled(); // fresh history
});

test("uploaded images survive a reload", async ({ page }) => {
  await openEditor(page);
  const image = await addElement(page, "image");
  await page
    .getByTestId("image-file-input")
    .setInputFiles(path.join(__dirname, "fixtures", "circle-400x200.png"));
  await expect
    .poll(async () => ((await getElement(page, image.id)) as { assetId: string | null }).assetId)
    .toBeTruthy();
  await waitForSave(page);

  await page.reload();
  await page.waitForFunction(() => window.__editor !== undefined);
  await expect(page.getByRole("button", { name: "Replace image" })).toHaveCount(0); // not selected
  await page.getByRole("button", { name: "Image: Image" }).click();
  await expect(page.getByRole("button", { name: "Replace image" })).toBeVisible();
});

test("the start screen lists drafts and opens them", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No posters yet.")).toBeVisible();

  const id = await makeDraft(page, "Summer sale");
  await page.getByRole("link", { name: "All posters" }).click();
  await expect(page.getByRole("list", { name: "Your posters" }).getByRole("listitem")).toHaveCount(
    1,
  );
  await expect(
    page.getByRole("list", { name: "Your posters" }).getByText("Summer sale", { exact: true }),
  ).toBeVisible();

  await page.getByRole("link", { name: 'Open "Summer sale"' }).click();
  await expect(page).toHaveURL(new RegExp(`draft=${id}`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Summer sale");
});

// Regression: the editor used to read the draft id from window.location, which isn't
// updated yet when a client-side navigation renders the editor. Once the editor's code
// was cached, a draft card opened an empty new poster instead.
test("a draft card opens its draft every time, also when the editor code is cached", async ({
  page,
}) => {
  const id = await makeDraft(page, "Repeat visit");
  for (let visit = 0; visit < 3; visit++) {
    await page.goto("/");
    await page.getByRole("link", { name: 'Open "Repeat visit"' }).click();
    await expect(page).toHaveURL(new RegExp(`draft=${id}`));
    await page.waitForFunction(() => window.__editor !== undefined);
    const doc = await page.evaluate(() => window.__editor!.store.getState().document);
    expect(doc.id).toBe(id);
    expect(doc.elements).toHaveLength(1);
  }
});

test("drafts can be renamed, duplicated and deleted", async ({ page }) => {
  await makeDraft(page, "Coffee promo");
  await page.goto("/");
  const list = page.getByRole("list", { name: "Your posters" });

  await page.getByRole("button", { name: 'Rename "Coffee promo"' }).click();
  await page.getByLabel("Poster name").fill("Latte promo");
  await page.getByLabel("Poster name").press("Enter");
  await expect(list.getByText("Latte promo", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: 'Duplicate "Latte promo"' }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(list.getByText("Latte promo (copy)")).toBeVisible();

  await page.getByRole("button", { name: 'Delete "Latte promo (copy)"' }).click();
  await page.getByRole("button", { name: "Cancel" }).click(); // changed my mind
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: 'Delete "Latte promo (copy)"' }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
});

test("an unknown draft link shows a friendly page", async ({ page }) => {
  await page.goto("/editor?draft=does-not-exist");
  await expect(page.getByRole("heading", { name: "Poster not found" })).toBeVisible();
  await page.getByRole("link", { name: "New poster" }).click();
  await expect(page.getByRole("button", { name: "Add text" })).toBeVisible();
});

// Regression (debugging pass): a draft saved while leaving the editor (within the
// autosave delay) used to get no thumbnail, because the canvas was already destroyed.
test("leaving the editor right after an edit still saves a thumbnail", async ({ page }) => {
  await openEditor(page);
  await addElement(page, "text");
  await page.getByRole("link", { name: "All posters" }).click(); // well within 800 ms
  const card = page.getByRole("list", { name: "Your posters" }).getByRole("listitem");
  await expect(card).toHaveCount(1);
  await expect(card.locator("img")).toHaveCount(1);
});
