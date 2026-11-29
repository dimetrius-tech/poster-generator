import { expect, test, type Page } from "@playwright/test";

import { addElement, openEditor, update } from "./helpers";

// Next.js keeps the editor page alive after you navigate away (cacheComponents), so
// coming back to /editor reuses it. These tests make sure it always shows the poster
// the address names. Regression: picking a second template showed the first one.

const shown = async (page: Page) => {
  await page.waitForFunction(() => window.__editor !== undefined); // the canvas is ready
  return page.evaluate(() => {
    const doc = window.__editor!.store.getState().document;
    return { id: doc.id, name: doc.name };
  });
};
const draftInUrl = (page: Page) => new URL(page.url()).searchParams.get("draft");

async function useTemplate(page: Page, name: string) {
  await page.getByRole("button", { name: `Use the "${name}" template` }).click();
  await page.waitForURL((url) => url.searchParams.has("draft"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
}

const backToStart = async (page: Page) => {
  await page.getByRole("link", { name: "All posters" }).click(); // client-side navigation
  await page.waitForURL(/\/$/);
};

test("a second template opens itself, not the first one", async ({ page }) => {
  await page.goto("/");
  await useTemplate(page, "Electronics deal");
  const first = await shown(page);
  await backToStart(page);
  await useTemplate(page, "Café drink special");
  const second = await shown(page);
  expect(second.name).toBe("Café drink special");
  expect(second.id).not.toBe(first.id);
  expect(second.id).toBe(draftInUrl(page));
});

test("draft cards and Blank poster open what they say after visiting the editor", async ({
  page,
}) => {
  await page.goto("/");
  await useTemplate(page, "Electronics deal");
  await backToStart(page);
  await useTemplate(page, "Fashion new collection");
  await backToStart(page);

  await page.getByRole("link", { name: 'Open "Electronics deal"' }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Electronics deal");
  expect((await shown(page)).id).toBe(draftInUrl(page));

  await backToStart(page);
  await page.getByRole("link", { name: "Blank poster" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Untitled poster");
  await page.waitForFunction(() => window.__editor !== undefined);
  expect(await page.evaluate(() => window.__editor!.store.getState().document.elements)).toEqual(
    [],
  );
});

test("browser back and forward between two posters show the right one", async ({ page }) => {
  await page.goto("/");
  await useTemplate(page, "Electronics deal");
  await backToStart(page);
  await useTemplate(page, "Café drink special");

  await page.goBack(); // start screen
  await page.goBack(); // the electronics poster
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Electronics deal");
  await page.goForward();
  await page.goForward();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Café drink special");
  expect((await shown(page)).id).toBe(draftInUrl(page));
});

test("an edit made just before switching is saved to its own poster only", async ({ page }) => {
  await page.goto("/");
  await useTemplate(page, "Electronics deal");
  const electronics = await shown(page);
  await update(page, "headline", { x: 77 }); // within the autosave delay…
  await backToStart(page); // …and leave right away
  await useTemplate(page, "Café drink special");

  const stored = await page.evaluate(
    (ids) => ids.map((id) => JSON.parse(localStorage.getItem(`poster-generator:draft:${id}`)!)),
    [electronics.id, (await shown(page)).id],
  );
  expect(stored[0].elements.find((e: { id: string }) => e.id === "headline").x).toBe(77);
  expect(stored[1].name).toBe("Café drink special");
  expect(stored[1].elements.find((e: { id: string }) => e.id === "headline").x).not.toBe(77);
});

test("a new poster keeps its editor (and undo) when it gets its id on first save", async ({
  page,
}) => {
  await openEditor(page);
  await addElement(page, "shape");
  await page.waitForURL((url) => url.searchParams.has("draft"));
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  // Still the same editor: the shape is there and can be undone.
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await page.evaluate(() => window.__editor!.store.getState().document.elements)).toEqual(
    [],
  );
});

test("the same template can be used again after coming back", async ({ page }) => {
  // Regression: the card stayed "Opening…" (busy) in the kept-alive start screen and
  // ignored the second click.
  await page.goto("/");
  await useTemplate(page, "Electronics deal");
  const first = await shown(page);
  await backToStart(page);

  const card = page.getByRole("button", { name: 'Use the "Electronics deal" template' });
  await expect(card).not.toHaveAttribute("aria-busy", "true");
  await useTemplate(page, "Electronics deal");
  const second = await shown(page);
  expect(second.id).not.toBe(first.id); // a new poster, not the old one
});

test("a message about one poster doesn't follow you to the next", async ({ page }) => {
  await page.goto("/");
  await useTemplate(page, "Electronics deal");
  await page.evaluate(() => {
    const ui = window.__editor!.ui.getState();
    ui.setNotice("Message about the first poster");
    ui.setExportCheck({ missingAssets: ["missing"] });
  });
  await backToStart(page);
  await useTemplate(page, "Café drink special");
  await page.waitForFunction(() => window.__editor !== undefined);
  await expect(page.getByText("Message about the first poster")).toBeHidden();
  expect(await page.evaluate(() => window.__editor!.ui.getState().exportCheck)).toBeNull();
});

test("an import error on the start screen is gone after a trip to the editor", async ({ page }) => {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import poster file" }).click();
  await (
    await chooser
  ).setFiles({ name: "bad.poster.json", mimeType: "application/json", buffer: Buffer.from("x") });
  const error = page.getByRole("alert").filter({ hasText: "poster file" });
  await expect(error).toBeVisible();

  await page.getByRole("link", { name: "Blank poster" }).click();
  await page.waitForFunction(() => window.__editor !== undefined);
  await backToStart(page);
  await expect(error).toBeHidden();
});
