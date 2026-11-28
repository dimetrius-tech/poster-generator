import { expect, test, type Page } from "@playwright/test";

import { addElement, centerOf, getElement, openEditor, update, zoomOf } from "./helpers";

const spacing = (page: Page) => page.evaluate(() => window.__editor!.ui.getState().spacing);

/** Adds a 60×60 shape at (x, 200). */
async function square(page: Page, x: number) {
  const el = await addElement(page, "shape");
  await update(page, el.id, { x, y: 200, width: 60, height: 60 });
  return el.id;
}

/** Drags an element horizontally so its x ends `offPx` screen pixels away from `targetX`. */
async function dragToX(
  page: Page,
  id: string,
  targetX: number,
  offPx: number,
  during?: () => Promise<void>,
) {
  const zoom = await zoomOf(page);
  const el = await getElement(page, id);
  const dxPx = (targetX - el.x) * zoom + offPx;
  const from = await centerOf(page, id);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dxPx / 2, from.y, { steps: 5 });
  await page.mouse.move(from.x + dxPx, from.y, { steps: 5 });
  await during?.();
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("extending a row snaps to the same gap and shows distance markers", async ({ page }) => {
  // Kept left of the page centre line, so no edge snap competes with the spacing snap.
  await square(page, 20); // 20…80
  await square(page, 100); // 100…160 → gap 20
  const third = await square(page, 330);

  // Equal gap: 160 + 20 = 180. Drop it 4 px short.
  await dragToX(page, third, 180, -4, async () => {
    const markers = await spacing(page);
    expect(markers.map((m) => Math.round(m.gap))).toEqual([20, 20]);
  });

  expect((await getElement(page, third)).x).toBeCloseTo(180, 6);
  expect(await spacing(page)).toEqual([]); // cleared after the drag
});

test("an element snaps to the middle between two neighbours", async ({ page }) => {
  await square(page, 40); // ends at 100
  await square(page, 300); // starts at 300
  const middle = await square(page, 450);

  // Centred: 100 + (200 - 60) / 2 = 170.
  await dragToX(page, middle, 170, 3);
  expect((await getElement(page, middle)).x).toBeCloseTo(170, 6);
});

test("Alt skips spacing snaps too", async ({ page }) => {
  await square(page, 20);
  await square(page, 100);
  const third = await square(page, 330);

  await page.keyboard.down("Alt");
  await dragToX(page, third, 180, -4);
  await page.keyboard.up("Alt");
  expect(Math.abs((await getElement(page, third)).x - 180)).toBeGreaterThan(1);
});

// Regression (debugging pass): when the edge snap and the spacing snap ask for the same
// move, the distance markers used to be hidden behind the alignment guides.
test("markers show when the element is aligned and evenly spaced at once", async ({ page }) => {
  await square(page, 20); // 20…80
  await square(page, 100); // 100…160 → gap 20, so the next slot starts at 180
  const above = await addElement(page, "shape");
  await update(page, above.id, { x: 180, y: 60, width: 60, height: 60 }); // left edge at x = 180 too
  const third = await square(page, 330);

  await dragToX(page, third, 180, -4, async () => {
    const markers = await spacing(page);
    expect(markers.filter((m) => m.axis === "x").map((m) => Math.round(m.gap))).toEqual([20, 20]);
  });
  expect((await getElement(page, third)).x).toBeCloseTo(180, 6);
});
