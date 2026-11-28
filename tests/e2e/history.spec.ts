import { expect, test, type Page } from "@playwright/test";

import { addElement, centerOf, drag, getElement, getSelectedId, openEditor } from "./helpers";

const elementCount = (page: Page) =>
  page.evaluate(() => window.__editor!.store.getState().document.elements.length);

const undoButton = (page: Page) => page.getByRole("button", { name: "Undo" });
const redoButton = (page: Page) => page.getByRole("button", { name: "Redo" });

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("a drag is a single undo step, and redo restores it", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await drag(page, await centerOf(page, shape.id), 120, 60);
  const moved = await getElement(page, shape.id);
  expect(moved.x).not.toBe(shape.x);

  await page.keyboard.press("ControlOrMeta+z");
  expect((await getElement(page, shape.id)).x).toBe(shape.x); // whole drag undone at once

  await page.keyboard.press("ControlOrMeta+Shift+z");
  expect((await getElement(page, shape.id)).x).toBe(moved.x);
});

test("undo and redo buttons follow the history", async ({ page }) => {
  await expect(undoButton(page)).toBeDisabled();
  await addElement(page, "text");
  await expect(undoButton(page)).toBeEnabled();
  await expect(redoButton(page)).toBeDisabled();

  await undoButton(page).click();
  expect(await elementCount(page)).toBe(0);
  await expect(redoButton(page)).toBeEnabled();

  await redoButton(page).click();
  expect(await elementCount(page)).toBe(1);
});

test("Delete removes the selected element; Escape deselects", async ({ page }) => {
  await addElement(page, "qr");
  await page.keyboard.press("Escape");
  expect(await getSelectedId(page)).toBeNull();
  await page.keyboard.press("Delete"); // nothing selected: no-op
  expect(await elementCount(page)).toBe(1);

  await addElement(page, "shape");
  await page.keyboard.press("Backspace");
  expect(await elementCount(page)).toBe(1);
  expect(await getSelectedId(page)).toBeNull();
  expect(
    await page.evaluate(() => window.__editor!.store.getState().document.elements[0]!.type),
  ).toBe("qr");
});

test("⌘/Ctrl+D duplicates and selects the copy", async ({ page }) => {
  const label = await addElement(page, "label");
  await page.keyboard.press("ControlOrMeta+d");
  expect(await elementCount(page)).toBe(2);
  const copyId = await getSelectedId(page);
  expect(copyId).not.toBe(label.id);
  const copy = await getElement(page, copyId!);
  expect(copy.x).toBe(label.x + 16);
});

test("arrow keys nudge, Shift nudges further, and a held key is one undo step", async ({
  page,
}) => {
  const shape = await addElement(page, "shape");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  const nudged = await getElement(page, shape.id);
  expect(nudged.x).toBe(shape.x + 1);
  expect(nudged.y).toBe(shape.y + 10);

  // Holding the key: several keydowns, one keyup.
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.up("ArrowLeft");
  expect((await getElement(page, shape.id)).x).toBe(nudged.x - 3);
  await page.keyboard.press("ControlOrMeta+z");
  expect((await getElement(page, shape.id)).x).toBe(nudged.x);
});

test("locked elements can't be nudged or deleted from the keyboard", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await page.evaluate(
    (id) => window.__editor!.store.getState().updateElement(id, { locked: true }),
    shape.id,
  );
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Delete");
  const after = await getElement(page, shape.id);
  expect(after).toBeDefined();
  expect(after.x).toBe(shape.x);
});

test("⌘/Ctrl+] and [ change the stacking order", async ({ page }) => {
  const bottom = await addElement(page, "shape");
  const top = await addElement(page, "shape");
  await page.evaluate((id) => window.__editor!.store.getState().selectElement(id), bottom.id);

  await page.keyboard.press("ControlOrMeta+BracketRight");
  expect((await getElement(page, bottom.id)).zIndex).toBeGreaterThan(
    (await getElement(page, top.id)).zIndex,
  );
  await page.keyboard.press("ControlOrMeta+Shift+BracketLeft");
  expect((await getElement(page, bottom.id)).zIndex).toBe(0);
});
