import { expect, test, type Page } from "@playwright/test";

import {
  addElement,
  centerOf,
  drag,
  getElement,
  getSelectedId,
  openEditor,
  update,
} from "./helpers";

const layers = (page: Page) => page.getByRole("list", { name: "Layers, top first" });

/** Names of the layer rows' select buttons, top first. */
const rowNames = (page: Page) =>
  layers(page)
    .locator("li > button:first-child")
    .evaluateAll((buttons) => buttons.map((b) => b.getAttribute("aria-label")));

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("shows an empty state, then one row per element, top layer first", async ({ page }) => {
  await expect(page.getByText("No elements yet. Add one from the toolbar.")).toBeVisible();

  await addElement(page, "shape");
  const text = await addElement(page, "text");
  await update(page, text.id, { text: "Big summer sale" });

  await expect.poll(() => rowNames(page)).toEqual(["Text: Big summer sale", "Shape: Rectangle"]);
});

test("clicking a row selects the element and marks the row", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await addElement(page, "qr code");

  const row = page.getByRole("button", { name: "Shape: Rectangle" });
  await row.click();
  expect(await getSelectedId(page)).toBe(shape.id);
  await expect(row).toHaveAttribute("aria-pressed", "true");
});

test("hiding an element removes it from the canvas but keeps it in the list", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await page.getByRole("button", { name: 'Hide "Rectangle"' }).click();

  expect((await getElement(page, shape.id)).hidden).toBe(true);
  expect(await page.evaluate((id) => window.__editor!.getElementRect(id), shape.id)).toBeNull();
  await expect(page.getByRole("button", { name: 'Show "Rectangle"' })).toBeVisible();

  await page.getByRole("button", { name: 'Show "Rectangle"' }).click();
  expect((await getElement(page, shape.id)).hidden).toBe(false);
});

test("a locked element can't be dragged until it's unlocked", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await page.getByRole("button", { name: 'Lock "Rectangle"' }).click();

  await drag(page, await centerOf(page, shape.id), 100, 0);
  expect((await getElement(page, shape.id)).x).toBe(shape.x);

  await page.getByRole("button", { name: 'Unlock "Rectangle"' }).click();
  await drag(page, await centerOf(page, shape.id), 100, 0);
  expect((await getElement(page, shape.id)).x).toBeGreaterThan(shape.x);
});

test("the list follows z-order changes and undo", async ({ page }) => {
  await addElement(page, "shape");
  await addElement(page, "label");
  await expect.poll(() => rowNames(page)).toEqual(["Label: NEW", "Shape: Rectangle"]);

  await page.keyboard.press("ControlOrMeta+Shift+BracketLeft"); // label to back
  await expect.poll(() => rowNames(page)).toEqual(["Shape: Rectangle", "Label: NEW"]);

  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => rowNames(page)).toEqual(["Label: NEW", "Shape: Rectangle"]);
});
