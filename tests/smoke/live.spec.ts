import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

// Read-only for the site: everything a visitor creates stays in this test's browser.

test("the start screen loads with its templates", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const name of ["Electronics deal", "Café drink special", "Fashion new collection"]) {
    await expect(page.getByRole("button", { name: `Use the "${name}" template` })).toBeVisible();
  }
});

test("security headers are set on pages", async ({ request }) => {
  for (const path of ["/", "/editor"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
  }
});

test("a template opens in the editor and downloads as a PDF", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: 'Use the "Café drink special" template' }).click();
  await expect(page).toHaveURL(/\/editor\?draft=/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Café drink special");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("cafe-drink-special.pdf");
  const pdf = readFileSync(await file.path()).toString("latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf).toMatch(/\/FontFile2/); // fonts were fetched from the site and embedded
  expect(pdf).toMatch(/\/Subtype \/Image/); // so was the template's image
});

test("a reload keeps the poster (saved in the browser)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: 'Use the "Fashion new collection" template' }).click();
  await expect(page).toHaveURL(/\/editor\?draft=/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fashion new collection");
});

test("unknown pages return 404", async ({ request }) => {
  expect((await request.get("/no-such-page")).status()).toBe(404);
});
