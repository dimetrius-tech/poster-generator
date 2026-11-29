import { expect, test } from "@playwright/test";

test("the home page pitches the app and leads straight to the templates", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Poster Generator");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Design print‑ready ad posters in your browser", // non-breaking hyphen,
  );
  await expect(
    page.getByRole("img", { name: /The editor with an electronics sale poster/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Start designing" }).click();
  await expect(page).toHaveURL(/#start$/);
  await expect(page.getByRole("heading", { name: "Start a new poster" })).toBeInViewport();
  await expect(
    page.getByRole("button", { name: 'Use the "Electronics deal" template' }),
  ).toBeInViewport();
});

test("the source code link opens GitHub in a new tab", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: /Source code/ });
  await expect(link).toHaveAttribute("href", "https://github.com/dimetrius-tech/poster-generator");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noreferrer/);
});

test("shared links get a title, description and preview image", async ({ page, request }) => {
  await page.goto("/");
  const meta = (property: string) =>
    page.locator(`meta[property="${property}"], meta[name="${property}"]`).first();
  await expect(meta("og:title")).toHaveAttribute("content", "Poster Generator");
  await expect(meta("og:description")).toHaveAttribute("content", /print-ready vector PDFs/);
  await expect(meta("twitter:card")).toHaveAttribute("content", "summary_large_image");

  const image = await meta("og:image").getAttribute("content");
  expect(image).toMatch(/^https?:\/\/.+\/opengraph-image/); // absolute, as crawlers need
  await expect(meta("og:image:width")).toHaveAttribute("content", "1200");
  await expect(meta("og:image:alt")).toHaveAttribute("content", /electronics sale poster/);
  // The image itself is served (fetched from this server, whatever host the URL names).
  const response = await request.get(new URL(image!).pathname);
  expect(response.headers()["content-type"]).toBe("image/png");

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveCount(1);
});

test("the editor's title follows the template", async ({ page }) => {
  await page.goto("/editor");
  await expect(page).toHaveTitle("Editor · Poster Generator");
});

test("unknown pages show a 404 with a way back", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found · Poster Generator");
  await page.getByRole("link", { name: "Go to the start screen" }).click();
  await expect(page).toHaveURL(/\/$/);
});
