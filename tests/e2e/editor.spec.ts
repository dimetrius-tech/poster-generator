import { expect, test, type Page } from "@playwright/test";

import type { PosterElement } from "@/lib/document/schema";

// The canvas has no DOM for its elements, so these tests read the editor store and
// Konva geometry through window.__editor (only present in the e2e build).

async function openEditor(page: Page) {
  await page.goto("/editor");
  await page.waitForFunction(() => window.__editor !== undefined);
}

async function addElement(page: Page, label: string): Promise<PosterElement> {
  await page.getByRole("button", { name: `Add ${label}` }).click();
  return page.evaluate(() => {
    const { document, selectedId } = window.__editor!.store.getState();
    return document.elements.find((el) => el.id === selectedId)!;
  });
}

const getElement = (page: Page, id: string) =>
  page.evaluate(
    (id) => window.__editor!.store.getState().document.elements.find((el) => el.id === id)!,
    id,
  );

const getSelectedId = (page: Page) =>
  page.evaluate(() => window.__editor!.store.getState().selectedId);

async function centerOf(page: Page, id: string) {
  const rect = await page.evaluate((id) => window.__editor!.getElementRect(id), id);
  expect(rect).not.toBeNull();
  return { x: rect!.x + rect!.width / 2, y: rect!.y + rect!.height / 2 };
}

async function handle(page: Page, name: string) {
  const pos = await page.evaluate((name) => window.__editor!.getHandlePosition(name), name);
  expect(pos).not.toBeNull();
  return pos!;
}

async function drag(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 5 });
  await page.mouse.move(from.x + dx, from.y + dy, { steps: 5 });
  await page.mouse.up();
}

/** The zoom label is rounded to whole percent, so allow a couple of points of slack. */
function expectNear(actual: number, expected: number, tolerance = 2) {
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance);
}

const zoomOf = async (page: Page) => {
  const text = await page.getByRole("group", { name: "Zoom" }).getByText(/%$/).textContent();
  return Number(text!.replace("%", "")) / 100;
};

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("the landing page links to the editor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open editor" }).click();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(page.getByRole("button", { name: "Add text" })).toBeVisible();
});

test("adds every element type and selects the newest one", async ({ page }) => {
  const labels = ["text", "image", "price", "label", "qr code", "shape"];
  for (const label of labels) await addElement(page, label);

  const types = await page.evaluate(() =>
    window.__editor!.store.getState().document.elements.map((el) => el.type),
  );
  expect(types).toEqual(["text", "image", "price", "label", "qr", "shape"]);

  const last = await page.evaluate(() =>
    window.__editor!.store.getState().document.elements.at(-1),
  );
  expect(await getSelectedId(page)).toBe(last!.id);
});

test("clicking empty space deselects, clicking an element selects it", async ({ page }) => {
  const shape = await addElement(page, "shape");
  const canvas = page.getByRole("main", { name: "Poster canvas" });
  const box = (await canvas.boundingBox())!;

  await page.mouse.click(box.x + 10, box.y + 10); // grey area outside the page
  expect(await getSelectedId(page)).toBeNull();

  const center = await centerOf(page, shape.id);
  await page.mouse.click(center.x, center.y);
  expect(await getSelectedId(page)).toBe(shape.id);
});

test("dragging moves an element (stored in points)", async ({ page }) => {
  const shape = await addElement(page, "shape");
  const zoom = await zoomOf(page);

  await drag(page, await centerOf(page, shape.id), 100, 50);

  const moved = await getElement(page, shape.id);
  expectNear(moved.x - shape.x, 100 / zoom);
  expectNear(moved.y - shape.y, 50 / zoom);
  expect(moved.width).toBe(shape.width);
});

test("dragging a corner handle resizes without storing a scale", async ({ page }) => {
  const shape = await addElement(page, "shape");
  const zoom = await zoomOf(page);

  await drag(page, await handle(page, "bottom-right"), 80, 40);

  const resized = await getElement(page, shape.id);
  expectNear(resized.width - shape.width, 80 / zoom);
  expectNear(resized.height - shape.height, 40 / zoom);
  expect(resized).not.toHaveProperty("scaleX");
});

test("resizing text changes its box, not its font size", async ({ page }) => {
  const text = await addElement(page, "text");

  await drag(page, await handle(page, "middle-right"), -60, 0);

  const resized = await getElement(page, text.id);
  expect(resized.width).toBeLessThan(text.width);
  expect(resized.type === "text" && resized.fontSize).toBe(36);
});

test("dragging the rotation handle rotates the element", async ({ page }) => {
  const shape = await addElement(page, "shape");
  const center = await centerOf(page, shape.id);
  const rotater = await handle(page, "rotater");

  // Move the handle from above the centre to the right of it: a quarter turn clockwise.
  const radius = center.y - rotater.y;
  await drag(page, rotater, center.x + radius - rotater.x, center.y - rotater.y);

  const rotated = await getElement(page, shape.id);
  expect(rotated.rotation).toBeGreaterThan(80);
  expect(rotated.rotation).toBeLessThan(100);
});

const update = (page: Page, id: string, patch: Record<string, unknown>) =>
  page.evaluate(([id, patch]) => window.__editor!.store.getState().updateElement(id, patch), [
    id,
    patch,
  ] as const);

test("text grows taller instead of hiding lines that don't fit", async ({ page }) => {
  const text = await addElement(page, "text");
  await update(page, text.id, { text: "A much longer headline that wraps onto several lines" });
  await expect
    .poll(async () => (await getElement(page, text.id)).height)
    .toBeGreaterThan(text.height * 2);
});

test("a price box hugs its number, and resizing scales the font", async ({ page }) => {
  const price = await addElement(page, "price");
  await update(page, price.id, { amount: 1299.99 });
  await expect
    .poll(async () => (await getElement(page, price.id)).width)
    .toBeGreaterThan(price.width);

  await drag(page, await handle(page, "bottom-right"), 60, 60);
  const resized = await getElement(page, price.id);
  expect(resized.type === "price" && resized.fontSize).toBeGreaterThan(44);
});

test("an un-encodable QR value shows a message instead of crashing", async ({ page }) => {
  const qr = await addElement(page, "qr");
  await update(page, qr.id, { value: "x".repeat(3000) });
  await expect(page.getByText("Something went wrong while drawing the poster")).toHaveCount(0);
  expect(await page.evaluate((id) => window.__editor!.getElementRect(id), qr.id)).not.toBeNull();
  // The editor keeps working.
  await addElement(page, "shape");
});

test("elements are clipped at the page edge, like the PDF", async ({ page }) => {
  const shape = await addElement(page, "shape");
  const pageRect = (await page.evaluate(() => window.__editor!.getPageRect()))!;
  const zoom = await zoomOf(page);
  // Hang the shape half off the right edge.
  await update(page, shape.id, { x: pageRect.width / zoom - 100, y: 100, fill: "#ff0000" });

  const pixel = (x: number, y: number) =>
    page.evaluate(
      ([x, y]) => {
        const canvas = document.querySelector("canvas")!;
        const box = canvas.getBoundingClientRect();
        const ratio = canvas.width / box.width;
        const data = canvas
          .getContext("2d")!
          .getImageData((x - box.left) * ratio, (y - box.top) * ratio, 1, 1).data;
        return [data[0], data[1], data[2], data[3]];
      },
      [x, y] as const,
    );

  const y = pageRect.y + 150 * zoom;
  // Konva redraws on the next animation frame, so wait for the red fill to appear.
  await expect.poll(() => pixel(pageRect.x + pageRect.width - 20, y)).toEqual([255, 0, 0, 255]);
  // Just outside the page edge: the grey background, not the shape.
  expect(await pixel(pageRect.x + pageRect.width + 20, y)).not.toEqual([255, 0, 0, 255]);
});
