import { expect, test, type Page } from "@playwright/test";

import { addElement, getElement, openEditor, update } from "./helpers";

const pageState = (page: Page) =>
  page.evaluate(() => window.__editor!.store.getState().document.page);

async function choosePageSize(page: Page, option: string) {
  await page.keyboard.press("Escape"); // page settings show when nothing is selected
  await page.getByLabel("Size", { exact: true }).click();
  await page.getByRole("option", { name: option }).click();
}

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("changing the page size scales the design, and undo restores it", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await choosePageSize(page, "A3 · 297 × 420 mm");

  expect(await pageState(page)).toMatchObject({ size: "A3", width: 841.89, height: 1190.55 });
  const scaled = await getElement(page, shape.id);
  expect(scaled.width / shape.width).toBeCloseTo(Math.SQRT2, 2);

  await page.keyboard.press("ControlOrMeta+z");
  expect((await pageState(page)).size).toBe("A4");
  expect((await getElement(page, shape.id)).width).toBe(shape.width);
});

test("switching to landscape keeps the design on the page", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await update(page, shape.id, { x: 0, y: 700, width: 595.28, height: 141.89 }); // full-width footer
  await page.keyboard.press("Escape");
  await page.getByRole("group", { name: "Orientation" }).getByLabel("Landscape").click();

  const p = await pageState(page);
  expect(p).toMatchObject({ orientation: "landscape", width: 841.89, height: 595.28 });
  const footer = await getElement(page, shape.id);
  expect(footer.x).toBeGreaterThanOrEqual(0);
  expect(footer.x + footer.width).toBeLessThanOrEqual(p.width + 0.01);
  expect(footer.y + footer.height).toBeLessThanOrEqual(p.height + 0.01);
});

test("align-to-page buttons place the element exactly", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await update(page, shape.id, { x: 13, y: 27 });
  const { width, height } = await pageState(page);

  await page.getByRole("button", { name: "Align right on page" }).click();
  await page.getByRole("button", { name: "Align bottom on page" }).click();
  let el = await getElement(page, shape.id);
  expect(el.x + el.width).toBeCloseTo(width, 1);
  expect(el.y + el.height).toBeCloseTo(height, 1);

  await page.getByRole("button", { name: "Center horizontally on page" }).click();
  await page.getByRole("button", { name: "Center vertically on page" }).click();
  el = await getElement(page, shape.id);
  expect(el.x + el.width / 2).toBeCloseTo(width / 2, 1);
  expect(el.y + el.height / 2).toBeCloseTo(height / 2, 1);
});

test("switching to landscape and back restores the design (no shrinking)", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await page.keyboard.press("Escape");
  const orientation = page.getByRole("group", { name: "Orientation" });
  for (let i = 0; i < 3; i++) {
    await orientation.getByLabel("Landscape").click();
    await orientation.getByLabel("Portrait").click();
  }
  const after = await getElement(page, shape.id);
  expect(after.width).toBe(shape.width);
  expect(after.x).toBe(shape.x);
});
