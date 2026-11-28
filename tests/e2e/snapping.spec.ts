import { expect, test, type Page } from "@playwright/test";

import { addElement, centerOf, getElement, handle, openEditor, update, zoomOf } from "./helpers";

const guides = (page: Page) => page.evaluate(() => window.__editor!.ui.getState().guides);
const pageWidth = (page: Page) =>
  page.evaluate(() => window.__editor!.store.getState().document.page.width);

/**
 * Drags an element so its centre ends `offPx` screen pixels right of the page's
 * vertical centre line. Calls `during` before releasing the mouse.
 */
async function dragNearPageCenter(
  page: Page,
  id: string,
  offPx: number,
  during?: () => Promise<void>,
) {
  const zoom = await zoomOf(page);
  const el = await getElement(page, id);
  const targetCenterX = (await pageWidth(page)) / 2;
  const dxPx = (targetCenterX - (el.x + el.width / 2)) * zoom + offPx;

  const from = await centerOf(page, id);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dxPx / 2, from.y + 20, { steps: 5 });
  await page.mouse.move(from.x + dxPx, from.y + 40, { steps: 5 });
  await during?.();
  await page.mouse.up();
}

const centerX = async (page: Page, id: string) => {
  const el = await getElement(page, id);
  return el.x + el.width / 2;
};

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("dragging near the page centre snaps exactly and shows a guide", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await update(page, shape.id, { x: 40, y: 80 });

  await dragNearPageCenter(page, shape.id, 3, async () => {
    const shown = await guides(page);
    expect(shown.some((g) => g.axis === "x" && g.position === 595.28 / 2)).toBe(true);
  });

  expect(await centerX(page, shape.id)).toBeCloseTo((await pageWidth(page)) / 2, 6);
  expect(await guides(page)).toEqual([]); // cleared after the drag
});

test("holding Alt skips snapping", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await update(page, shape.id, { x: 40, y: 80 });

  await page.keyboard.down("Alt");
  await dragNearPageCenter(page, shape.id, 3);
  await page.keyboard.up("Alt");

  const off = Math.abs((await centerX(page, shape.id)) - (await pageWidth(page)) / 2);
  expect(off).toBeGreaterThan(1);
});

test("the magnet toggle turns snapping off and on", async ({ page }) => {
  const shape = await addElement(page, "shape");
  await update(page, shape.id, { x: 40, y: 80 });
  const toggle = page.getByRole("button", { name: "Snapping" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await dragNearPageCenter(page, shape.id, 3);
  const off = Math.abs((await centerX(page, shape.id)) - (await pageWidth(page)) / 2);
  expect(off).toBeGreaterThan(1);

  await toggle.click();
  await update(page, shape.id, { x: 40, y: 80 });
  await dragNearPageCenter(page, shape.id, 3);
  expect(await centerX(page, shape.id)).toBeCloseTo((await pageWidth(page)) / 2, 6);
});

test("resizing snaps a handle to another element's edge", async ({ page }) => {
  const target = await addElement(page, "shape");
  await update(page, target.id, { x: 400, y: 400, width: 100, height: 100 });
  const resized = await addElement(page, "shape");
  await update(page, resized.id, { x: 50, y: 100, width: 200, height: 100 });
  const zoom = await zoomOf(page);

  // Drag the right handle to 3 px short of the other element's left edge (x = 400).
  const right = await handle(page, "middle-right");
  const dxPx = (400 - 250) * zoom - 3;
  await page.mouse.move(right.x, right.y);
  await page.mouse.down();
  await page.mouse.move(right.x + dxPx / 2, right.y, { steps: 5 });
  await page.mouse.move(right.x + dxPx, right.y, { steps: 5 });
  expect((await guides(page)).some((g) => g.axis === "x" && g.position === 400)).toBe(true);
  await page.mouse.up();

  const el = await getElement(page, resized.id);
  expect(el.x + el.width).toBeCloseTo(400, 1);
  expect(el.x).toBeCloseTo(50, 1); // the left edge didn't move
});
