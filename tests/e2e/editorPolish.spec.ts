import { expect, test, type Page } from "@playwright/test";

import { addElement, openEditor } from "./helpers";

const hint = (page: Page) => page.getByText("This poster is empty");

test("an empty poster shows a hint that comes and goes with the content", async ({ page }) => {
  await openEditor(page);
  await expect(hint(page)).toBeVisible();

  const shape = await addElement(page, "shape");
  await expect(hint(page)).toHaveCount(0);

  await page.evaluate((id) => window.__editor!.store.getState().deleteElement(id), shape.id);
  await expect(hint(page)).toBeVisible();
});

test("the hint never blocks the canvas underneath", async ({ page }) => {
  await openEditor(page);
  const box = (await hint(page).boundingBox())!;
  const under = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.tagName,
    [box.x + box.width / 2, box.y + box.height / 2],
  );
  expect(under).toBe("CANVAS");
});

test("the hint links to the templates", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("link", { name: "start from a template" }).click();
  await expect(page).toHaveURL(/\/#start$/);
  await expect(page.getByRole("heading", { name: "Start a new poster" })).toBeInViewport();
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 800, height: 900 } });
  const notice = (page: Page) => page.getByRole("region", { name: "Screen size notice" });

  test("a dismissible notice recommends a larger screen, for the session", async ({
    page,
    browser,
  }) => {
    await openEditor(page);
    await expect(notice(page)).toContainText("Some panels are hidden");

    await notice(page).getByRole("button", { name: "Dismiss" }).click();
    await expect(notice(page)).toHaveCount(0);
    await page.reload();
    await page.waitForFunction(() => window.__editor !== undefined);
    await expect(notice(page)).toHaveCount(0);

    // A new session (here: a new browser context) shows it again.
    const other = await browser.newContext({ viewport: { width: 800, height: 900 } });
    const page2 = await other.newPage();
    await page2.goto("/editor");
    await expect(notice(page2)).toBeVisible();
    await other.close();
  });

  test("the start screen has no such notice (it works on any screen)", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
  });
});

test("there's no notice on a large screen, also after resizing up", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await openEditor(page);
  const notice = page.getByRole("region", { name: "Screen size notice" });
  await expect(notice).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(notice).toHaveCount(0);
});

test.describe("panels by screen width", () => {
  const layers = (page: Page) => page.getByRole("complementary", { name: "Layers" });
  const properties = (page: Page) => page.locator("aside").filter({ hasText: "Page" }).last();

  test("desktop shows every panel", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openEditor(page);
    await expect(layers(page)).toBeVisible();
    await expect(properties(page)).toBeVisible();
  });

  test("a tablet hides the layers list but keeps the properties", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await openEditor(page);
    await expect(layers(page)).toBeHidden();
    await expect(properties(page)).toBeVisible();
  });

  test("a phone shows the poster and can still download it as a PDF", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await page.goto("/");
    await page.getByRole("button", { name: 'Use the "Café drink special" template' }).click();
    await page.waitForFunction(() => window.__editor !== undefined);

    await expect(layers(page)).toBeHidden();
    await expect(properties(page)).toBeHidden();
    const rect = await page.evaluate(() => window.__editor!.getPageRect());
    expect(rect!.width).toBeGreaterThan(200); // the poster gets the room
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(390);

    const button = page.getByRole("button", { name: "Download PDF" });
    await expect(button).toBeInViewport({ ratio: 1 });
    const download = page.waitForEvent("download");
    await button.click();
    expect((await download).suggestedFilename()).toBe("cafe-drink-special.pdf");
  });
});
