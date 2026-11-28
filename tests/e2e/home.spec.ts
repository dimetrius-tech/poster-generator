import { expect, test } from "@playwright/test";

test("landing page shows the app name", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Poster Generator");
  await expect(page.getByRole("heading", { level: 1, name: "Poster Generator" })).toBeVisible();
});
