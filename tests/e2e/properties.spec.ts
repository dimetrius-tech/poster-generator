import { expect, test, type Page } from "@playwright/test";

import { addElement, centerOf, getElement, openEditor } from "./helpers";

const panel = (page: Page) => page.getByRole("complementary", { name: /^(Element|Page)$/ });

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("with nothing selected, the panel edits the page and poster name", async ({ page }) => {
  await expect(panel(page)).toContainText("A4 portrait");

  const background = page.getByLabel("Background", { exact: true });
  await background.fill("#fef3c7");
  await background.press("Enter");
  await expect
    .poll(() => page.evaluate(() => window.__editor!.store.getState().document.page.background))
    .toBe("#fef3c7");

  const name = page.getByLabel("Name");
  await name.fill("Summer sale");
  await name.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Summer sale");
});

test("editing text updates the canvas live and undoes as one step", async ({ page }) => {
  const text = await addElement(page, "text");
  const content = page.getByLabel("Content");
  await content.fill("Fresh strawberries, picked this morning, only today");
  await content.blur();

  await expect
    .poll(async () => (await getElement(page, text.id)).height)
    .toBeGreaterThan(text.height);
  await page.keyboard.press("ControlOrMeta+z");
  const undone = await getElement(page, text.id);
  expect(undone.type === "text" && undone.text).toBe("Your headline here");
});

test("double-clicking an element focuses its main field", async ({ page }) => {
  const label = await addElement(page, "label");
  await page.keyboard.press("Escape");
  const center = await centerOf(page, label.id);
  await page.mouse.dblclick(center.x, center.y);
  await expect(page.getByLabel("Text", { exact: true })).toBeFocused();
});

test("typography: font family, size and weight", async ({ page }) => {
  const text = await addElement(page, "text");

  await page.getByLabel("Font", { exact: true }).click();
  await page.getByRole("option", { name: "Oswald" }).click();
  const size = page.getByLabel("Size");
  await size.fill("48");
  await size.press("Enter");
  await page.getByRole("group", { name: "Weight" }).getByText("Bold").click();

  await expect
    .poll(() => getElement(page, text.id))
    .toMatchObject({
      fontFamily: "Oswald",
      fontSize: 48,
      fontWeight: "bold",
    });
});

test("number fields: Escape reverts, arrow keys step, invalid input is ignored", async ({
  page,
}) => {
  const shape = await addElement(page, "shape");
  const x = page.getByLabel("X", { exact: true });

  await x.fill("123");
  await x.press("Escape");
  expect((await getElement(page, shape.id)).x).toBe(shape.x);

  await x.click();
  await x.press("ArrowUp");
  await x.press("Shift+ArrowUp");
  expect((await getElement(page, shape.id)).x).toBe(shape.x + 11);

  await x.fill("abc");
  await x.press("Enter");
  expect((await getElement(page, shape.id)).x).toBe(shape.x + 11);
  await expect(x).toHaveValue(String(shape.x + 11));
});

test("price: amount, currency and number format", async ({ page }) => {
  const price = await addElement(page, "price");

  const amount = page.getByLabel("Amount");
  await amount.fill("1299,5"); // a comma decimal is accepted
  await amount.press("Enter");

  await page.getByLabel("Currency").click();
  await page.getByRole("option", { name: "US dollar (USD)" }).click();
  await page.getByLabel("Format").click();
  await page.getByRole("option", { name: "1.299,50 $" }).click();

  await expect
    .poll(() => getElement(page, price.id))
    .toMatchObject({
      amount: 1299.5,
      currency: "USD",
      locale: "de-DE",
    });
  await expect(page.getByRole("button", { name: "Price: 1.299,50 $" })).toBeVisible();
});

test("colors can be typed as hex", async ({ page }) => {
  const shape = await addElement(page, "shape");
  const fill = page.getByLabel("Fill", { exact: true });
  await fill.fill("0F0");
  await fill.press("Enter");
  await expect.poll(() => getElement(page, shape.id)).toMatchObject({ fill: "#00ff00" });

  // Invalid hex is rejected and the field shows the current color again.
  await fill.fill("nope");
  await fill.blur();
  await expect(fill).toHaveValue("#00ff00");
});

test("an empty QR value shows a hint instead of breaking", async ({ page }) => {
  await addElement(page, "qr code");
  const value = page.getByLabel("Link or text");
  await value.fill("");
  await expect(page.getByText("Add a link or text")).toBeVisible();
  await value.fill("https://example.com/sale");
  await expect(page.getByText("Add a link or text")).toHaveCount(0);
});

test("arrange, duplicate and delete buttons", async ({ page }) => {
  const first = await addElement(page, "shape");
  await addElement(page, "shape");
  await page.getByRole("button", { name: "Shape: Rectangle" }).last().click(); // the bottom one

  await expect(page.getByRole("button", { name: "Send to back" })).toBeDisabled();
  await page.getByRole("button", { name: "Bring to front" }).click();
  expect((await getElement(page, first.id)).zIndex).toBe(1);
  await expect(page.getByRole("button", { name: "Bring to front" })).toBeDisabled();

  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(
    page.getByRole("list", { name: "Layers, top first" }).getByRole("listitem"),
  ).toHaveCount(3);
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(
    page.getByRole("list", { name: "Layers, top first" }).getByRole("listitem"),
  ).toHaveCount(2);
});
