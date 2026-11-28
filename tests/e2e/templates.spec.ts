import { expect, test } from "@playwright/test";

import { storedAsset } from "./helpers";

const TEMPLATES = [
  { name: "Electronics deal", orientation: "portrait" },
  { name: "Café drink special", orientation: "portrait" },
  { name: "Fashion new collection", orientation: "landscape" },
];

for (const { name, orientation } of TEMPLATES) {
  test(`a poster can be started from the "${name}" template`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: `Use the "${name}" template` }).click();
    await expect(page).toHaveURL(/\/editor\?draft=/);
    await page.waitForFunction(() => window.__editor !== undefined);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

    const doc = await page.evaluate(() => window.__editor!.store.getState().document);
    expect(doc.page.orientation).toBe(orientation);
    expect(new URL(page.url()).searchParams.get("draft")).toBe(doc.id);

    // The illustration was copied into this browser's image store.
    const image = doc.elements.find((el) => el.type === "image");
    if (image?.type !== "image" || !image.assetId) throw new Error("template has no image");
    expect(await storedAsset(page, image.assetId)).toMatchObject({ type: "image/png" });

    // It's a saved draft: it's listed on the start screen with the template's preview.
    await page.getByRole("link", { name: "All posters" }).click();
    const card = page.getByRole("list", { name: "Your posters" }).getByRole("listitem");
    await expect(card).toHaveCount(1);
    await expect(card.getByText(name, { exact: true })).toBeVisible();
    await expect(card.locator("img")).toBeVisible();
  });
}

test("the electronics template shows the old price struck through", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: 'Use the "Electronics deal" template' }).click();
  await page.waitForFunction(() => window.__editor !== undefined);
  const prices = await page.evaluate(() =>
    window.__editor!.store.getState().document.elements.filter((el) => el.type === "price"),
  );
  expect(prices.map((p) => p.type === "price" && [p.amount, p.strikethrough])).toEqual([
    [129, true],
    [89, false],
  ]);
});

test("each template click makes a new poster", async ({ page }) => {
  for (let i = 0; i < 2; i++) {
    await page.goto("/");
    await page.getByRole("button", { name: 'Use the "Café drink special" template' }).click();
    await page.waitForFunction(() => window.__editor !== undefined);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Café drink special");
  }
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Your posters" }).getByRole("listitem")).toHaveCount(
    2,
  );
});

test("a quick double click on a template makes only one poster", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("button", { name: 'Use the "Café drink special" template' });
  // Two clicks in the same task, before React can re-render.
  await card.evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });
  await page.waitForFunction(() => window.__editor !== undefined);
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Your posters" }).getByRole("listitem")).toHaveCount(
    1,
  );
});

test("a template that fails to load shows an error and can be retried", async ({ page }) => {
  await page.route("**/templates/coat.png", (route) => route.abort(), { times: 1 });
  await page.goto("/");
  const card = page.getByRole("button", { name: 'Use the "Fashion new collection" template' });
  await card.click();
  // Next.js adds its own (empty) role="alert" for route announcements, so filter by text.
  await expect(
    page.getByRole("alert").filter({ hasText: "Couldn't open this template" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

  await card.click();
  await expect(page).toHaveURL(/\/editor\?draft=/);
});
