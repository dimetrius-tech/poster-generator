import { expect, type FileChooser, type Page } from "@playwright/test";

import type { PosterElement } from "@/lib/document/schema";

// The canvas has no DOM for its elements, so these tests read the editor store and
// Konva geometry through window.__editor (only present in the e2e build).

export async function openEditor(page: Page) {
  await page.goto("/editor");
  await page.waitForFunction(() => window.__editor !== undefined);
}

export async function addElement(page: Page, label: string): Promise<PosterElement> {
  await page.getByRole("button", { name: `Add ${label}` }).click();
  return page.evaluate(() => {
    const { document, selectedId } = window.__editor!.store.getState();
    return document.elements.find((el) => el.id === selectedId)!;
  });
}

export const getElement = (page: Page, id: string) =>
  page.evaluate(
    (id) => window.__editor!.store.getState().document.elements.find((el) => el.id === id)!,
    id,
  );

export const getSelectedId = (page: Page) =>
  page.evaluate(() => window.__editor!.store.getState().selectedId);

export async function centerOf(page: Page, id: string) {
  const rect = await page.evaluate((id) => window.__editor!.getElementRect(id), id);
  expect(rect).not.toBeNull();
  return { x: rect!.x + rect!.width / 2, y: rect!.y + rect!.height / 2 };
}

export async function handle(page: Page, name: string) {
  const pos = await page.evaluate((name) => window.__editor!.getHandlePosition(name), name);
  expect(pos).not.toBeNull();
  return pos!;
}

export async function drag(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 5 });
  await page.mouse.move(from.x + dx, from.y + dy, { steps: 5 });
  await page.mouse.up();
}

/** The zoom label is rounded to whole percent, so allow a couple of points of slack. */
export function expectNear(actual: number, expected: number, tolerance = 2) {
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance);
}

export const zoomOf = async (page: Page) => {
  const text = await page.getByRole("group", { name: "Zoom" }).getByText(/%$/).textContent();
  return Number(text!.replace("%", "")) / 100;
};

export const update = (page: Page, id: string, patch: Record<string, unknown>) =>
  page.evaluate(([id, patch]) => window.__editor!.store.getState().updateElement(id, patch), [
    id,
    patch,
  ] as const);

/** Reads an asset record straight from IndexedDB (the store idb-keyval creates). */
export const storedAsset = (page: Page, id: string) =>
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

/**
 * Waits for the file picker that `action` opens. Playwright starts intercepting file
 * pickers only after it has told the browser to, asynchronously; if the picker opens
 * first (a fast action on a slow machine), the event is missed and the test times out.
 * The round trip after subscribing travels on the same ordered connection to the page,
 * so once it returns, interception is on.
 */
export async function withFileChooser(
  page: Page,
  action: () => Promise<void>,
): Promise<FileChooser> {
  const chooser = page.waitForEvent("filechooser");
  try {
    await page.evaluate(() => undefined);
    await action();
  } catch (error) {
    chooser.catch(() => undefined); // the real error is `error`, not this wait's timeout
    throw error;
  }
  return chooser;
}
