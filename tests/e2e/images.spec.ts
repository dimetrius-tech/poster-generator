import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { addElement, centerOf, getElement, openEditor } from "./helpers";

const fixture = (name: string) => path.join(__dirname, "fixtures", name);

/** Reads an asset record straight from IndexedDB (the store idb-keyval creates). */
const storedAsset = (page: Page, id: string) =>
  page.evaluate(
    (id) =>
      new Promise<{ type: string; width: number; height: number } | null>((resolve, reject) => {
        const open = indexedDB.open("poster-generator");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction("assets").objectStore("assets").get(id);
          get.onsuccess = () => {
            const a = get.result as { type: string; width: number; height: number } | undefined;
            resolve(a ? { type: a.type, width: a.width, height: a.height } : null);
          };
        };
      }),
    id,
  );

/** True once the canvas shows non-placeholder colour at the element's centre. */
async function drawsImage(page: Page, id: string) {
  const c = await centerOf(page, id);
  return page.evaluate(
    ([x, y]) => {
      const canvas = document.querySelector("canvas")!;
      const box = canvas.getBoundingClientRect();
      const ratio = canvas.width / box.width;
      const [r, g, b] = canvas
        .getContext("2d")!
        .getImageData((x - box.left) * ratio, (y - box.top) * ratio, 1, 1).data;
      return r! > 200 && g! > 80 && g! < 160 && b! < 80; // the fixtures' orange circle
    },
    [c.x, c.y] as const,
  );
}

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("uploading a PNG keeps it as PNG and draws it", async ({ page }) => {
  const image = await addElement(page, "image");
  await page.getByTestId("image-file-input").setInputFiles(fixture("circle-400x200.png"));

  await expect
    .poll(async () => ((await getElement(page, image.id)) as { assetId: string | null }).assetId)
    .toBeTruthy();
  const { assetId } = (await getElement(page, image.id)) as { assetId: string };
  expect(await storedAsset(page, assetId)).toEqual({ type: "image/png", width: 400, height: 200 });
  await expect.poll(() => drawsImage(page, image.id)).toBe(true);
  await expect(page.getByRole("button", { name: "Replace image" })).toBeVisible();
});

test("a WebP photo is converted to JPEG", async ({ page }) => {
  const image = await addElement(page, "image");
  await page.getByTestId("image-file-input").setInputFiles(fixture("photo-300x300.webp"));
  await expect
    .poll(async () => ((await getElement(page, image.id)) as { assetId: string | null }).assetId)
    .toBeTruthy();
  const { assetId } = (await getElement(page, image.id)) as { assetId: string };
  expect(await storedAsset(page, assetId)).toEqual({ type: "image/jpeg", width: 300, height: 300 });
});

test("a HEIC photo is refused with a helpful message", async ({ page }) => {
  const image = await addElement(page, "image");
  await page.getByTestId("image-file-input").setInputFiles(fixture("iphone-photo.heic"));
  // (Next.js also renders a route announcer with role="alert", so match the text.)
  await expect(page.getByRole("alert").filter({ hasText: "HEIC photos" })).toBeVisible();
  expect(((await getElement(page, image.id)) as { assetId: string | null }).assetId).toBeNull();
});

test("uploading is one undo step", async ({ page }) => {
  const image = await addElement(page, "image");
  await page.getByTestId("image-file-input").setInputFiles(fixture("circle-400x200.png"));
  await expect
    .poll(async () => ((await getElement(page, image.id)) as { assetId: string | null }).assetId)
    .toBeTruthy();
  await page.getByRole("button", { name: "Undo" }).click();
  expect(((await getElement(page, image.id)) as { assetId: string | null }).assetId).toBeNull();
});

test("double-clicking a placeholder opens the file picker", async ({ page }) => {
  const image = await addElement(page, "image");
  await page.keyboard.press("Escape");
  const c = await centerOf(page, image.id);
  const chooser = page.waitForEvent("filechooser");
  await page.mouse.dblclick(c.x, c.y);
  await (await chooser).setFiles(fixture("circle-400x200.png"));
  await expect
    .poll(async () => ((await getElement(page, image.id)) as { assetId: string | null }).assetId)
    .toBeTruthy();
});

test("dropping an image on the page adds it where it was dropped", async ({ page }) => {
  const canvas = page.locator("canvas").first();
  const box = (await canvas.boundingBox())!;
  const drop = { x: box.x + box.width / 2 - 60, y: box.y + box.height / 2 + 80 };

  const bytes = [...readFileSync(fixture("circle-400x200.png"))];
  const dataTransfer = await page.evaluateHandle((bytes) => {
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(bytes)], "circle.png", { type: "image/png" }));
    return dt;
  }, bytes);
  const zone = canvas.locator("xpath=ancestor::div[contains(@class,'relative')][1]");
  await zone.dispatchEvent("dragover", { dataTransfer, clientX: drop.x, clientY: drop.y });
  await zone.dispatchEvent("drop", { dataTransfer, clientX: drop.x, clientY: drop.y });

  await expect
    .poll(() => page.evaluate(() => window.__editor!.store.getState().document.elements.length))
    .toBe(1);
  const el = await page.evaluate(() => window.__editor!.store.getState().document.elements[0]!);
  expect(el.width / el.height).toBeCloseTo(2, 2); // the image's 400 × 200 proportions
  const center = await centerOf(page, el.id);
  expect(Math.abs(center.x - drop.x)).toBeLessThan(2);
  expect(Math.abs(center.y - drop.y)).toBeLessThan(2);
});

// Regression (debugging pass): a JPEG renamed to .png used to be stored as "image/png"
// with JPEG bytes, which the PDF export would choke on.
test("a JPEG disguised as PNG is re-encoded, so type and bytes match", async ({ page }) => {
  const image = await addElement(page, "image");
  const file = await page.evaluateHandle(async () => {
    const c = new OffscreenCanvas(100, 100);
    c.getContext("2d")!.fillRect(0, 0, 100, 100);
    const jpeg = await c.convertToBlob({ type: "image/jpeg" });
    return new File([jpeg], "fake.png", { type: "image/png" });
  });
  await page.getByTestId("image-file-input").evaluate((input: HTMLInputElement, file) => {
    const dt = new DataTransfer();
    dt.items.add(file as File);
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, file);

  await expect
    .poll(async () => ((await getElement(page, image.id)) as { assetId: string | null }).assetId)
    .toBeTruthy();
  const { assetId } = (await getElement(page, image.id)) as { assetId: string };
  const magic = await page.evaluate(
    (id) =>
      new Promise<string>((resolve) => {
        const open = indexedDB.open("poster-generator");
        open.onsuccess = () => {
          const get = open.result.transaction("assets").objectStore("assets").get(id);
          get.onsuccess = async () => {
            const asset = get.result as { type: string; blob: Blob };
            const head = new Uint8Array(await asset.blob.slice(0, 2).arrayBuffer());
            resolve(`${asset.type} ${head[0]!.toString(16)}${head[1]!.toString(16)}`);
          };
        };
      }),
    assetId,
  );
  expect(magic).toBe("image/jpeg ffd8"); // a real JPEG, labelled as one
});
