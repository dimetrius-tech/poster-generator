import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { addElement, centerOf, getElement, openEditor } from "./helpers";

// Automated WCAG 2.1 A/AA checks (plus axe's best practices) on every view. axe can't
// judge everything (e.g. whether a label makes sense), but it catches contrast, names,
// roles, landmarks and ARIA mistakes. The keyboard tests below cover the rest of the
// core flow.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];

async function expectAccessible(page: Page) {
  // Let open/close animations finish: axe would measure half-faded colours.
  await page.mouse.move(0, 0);
  await expect(page.locator("[data-starting-style], [data-ending-style]")).toHaveCount(0);

  const all = await new AxeBuilder({ page }).withTags(TAGS).disableRules("region").analyze();
  // "Content in landmarks": pop-ups (menus, dialogs, tooltips) are portalled to the end
  // of <body> and carry their own roles, so they're left out of this one rule only.
  const regions = await new AxeBuilder({ page })
    .withRules("region")
    .exclude("[data-base-ui-portal]")
    .analyze();

  const violations = [...all.violations, ...regions.violations].map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(" ")),
  }));
  expect(violations).toEqual([]);
}

async function openTemplate(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: `Use the "${name}" template` }).click();
  await page.waitForFunction(() => window.__editor !== undefined);
}

test.describe("axe", () => {
  test("start screen, empty and with posters", async ({ page }) => {
    await page.goto("/");
    await expectAccessible(page);
    await openTemplate(page, "Electronics deal");
    await page.goto("/");
    await expect(page.getByRole("list", { name: "Your posters" })).toBeVisible();
    await expectAccessible(page);
  });

  test("delete dialog and rename field", async ({ page }) => {
    await openTemplate(page, "Café drink special");
    await page.goto("/");
    await page.getByRole("button", { name: /^Delete "/ }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Rename "/ }).click();
    await expectAccessible(page);
  });

  test("editor: empty, with a template, and each element type selected", async ({ page }) => {
    await openEditor(page);
    await expectAccessible(page);
    await openTemplate(page, "Electronics deal");
    await expectAccessible(page);
    for (const type of ["text", "image", "price", "label", "qr code", "shape"]) {
      await addElement(page, type);
      await expectAccessible(page);
    }
  });

  test("editor: File menu and the PDF problems panel", async ({ page }) => {
    await openEditor(page);
    await page.getByRole("button", { name: "File" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");

    await page.evaluate(() => window.__editor!.store.getState().addElement("image"));
    await page.getByRole("button", { name: "Download PDF" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "before downloading" })).toBeVisible();
    await expectAccessible(page);
  });

  test("editor on a phone, and the 404 page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openEditor(page);
    await expectAccessible(page);
    await page.goto("/no-such-page");
    await expectAccessible(page);
  });
});

test.describe("keyboard", () => {
  test("the core flow works without a mouse", async ({ page }) => {
    // Start from a template: Tab to its card, Enter.
    await page.goto("/");
    const card = page.getByRole("button", { name: 'Use the "Café drink special" template' });
    for (let i = 0; i < 10 && !(await card.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => window.__editor !== undefined);

    // "Skip to layers", then select the headline in the layers list.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to layers" })).toBeFocused();
    await page.keyboard.press("Enter");
    const headline = page.getByRole("button", { name: "Text: Pumpkin Spice Latte" });
    for (
      let i = 0;
      i < 40 && !(await headline.evaluate((el) => el === document.activeElement));
      i++
    ) {
      await page.keyboard.press("Tab");
    }
    await page.keyboard.press("Enter");
    await expect(headline).toHaveAttribute("aria-pressed", "true");

    // Nudge it with an arrow key (focus stays on the row), then undo.
    const y = () =>
      page.evaluate(
        () =>
          window.__editor!.store.getState().document.elements.find((e) => e.id === "headline")!.y,
      );
    const before = await y();
    await page.keyboard.press("ArrowDown"); // each press is one undo step
    expect(await y()).toBe(before + 1);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await y()).toBe(before);

    // Edit the text: "Skip to properties", then Tab to the content field.
    await page.keyboard.press("Shift+Tab"); // any focus will do; skip links are first in order
    await page.getByRole("link", { name: "Skip to properties" }).focus();
    await page.keyboard.press("Enter");
    const content = page.getByLabel("Content");
    for (
      let i = 0;
      i < 10 && !(await content.evaluate((el) => el === document.activeElement));
      i++
    ) {
      await page.keyboard.press("Tab");
    }
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Maple Latte");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Text: Maple Latte" })).toBeVisible();

    // Download the PDF.
    await page.getByRole("button", { name: "Download PDF" }).focus();
    const download = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    expect((await download).suggestedFilename()).toBe("cafe-drink-special.pdf");
  });

  test("deleting keeps focus nearby instead of losing it", async ({ page }) => {
    await openTemplate(page, "Café drink special");
    const focused = () =>
      page.evaluate(
        () => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName,
      );

    // Delete key on a layer row: focus moves to the row that takes its place.
    await page.getByRole("button", { name: "Text: Pumpkin Spice Latte" }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Delete");
    await expect.poll(focused).toMatch(/^(Text|Label|Price|Image|Shape|QR code): /);

    // The panel's Delete button: same.
    await page.getByRole("button", { name: /^Text: Espresso/ }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(focused).toMatch(/^(Text|Label|Price|Image|Shape|QR code): /);
  });

  test("deleting on a phone (no layers list) moves focus to the canvas", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openEditor(page);
    const shape = await addElement(page, "shape");
    const c = await centerOf(page, shape.id);
    await page.mouse.click(c.x, c.y); // select it on the canvas
    // Start from "nothing focused", the case where focus would otherwise stay lost.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Delete");
    await expect(page.getByRole("main", { name: "Poster canvas" })).toBeFocused();
  });

  test("arrow keys only move the element outside the panels and header", async ({ page }) => {
    await openEditor(page);
    const text = await addElement(page, "text");
    const pos = async () => {
      const el = await getElement(page, text.id);
      return `${el.x},${el.y}`;
    };

    // Right after clicking "Add text" (focus on the tool rail): arrows move it.
    const start = await pos();
    await page.keyboard.press("ArrowDown");
    expect(await pos()).not.toBe(start);

    // In the properties panel (a toggle group, which uses the arrows itself) and the
    // header: the element stays put.
    const moved = await pos();
    await page.locator("#prop-font-weight").getByRole("button").first().focus();
    for (const key of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]) {
      await page.keyboard.press(key);
    }
    await page.getByRole("button", { name: "Zoom in" }).focus();
    await page.keyboard.press("ArrowDown");
    expect(await pos()).toBe(moved);

    // On its layer row: arrows move it again.
    await page.getByRole("button", { name: /^Text: / }).focus();
    await page.keyboard.press("ArrowRight");
    expect(await pos()).not.toBe(moved);
  });

  test("the canvas tells screen reader users how to work with it", async ({ page }) => {
    await openEditor(page);
    await expect(page.getByRole("main", { name: "Poster canvas" })).toHaveAccessibleDescription(
      /use the layers list/,
    );
  });
});

test("animations are off when the system asks for reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/editor");
  await page.getByRole("button", { name: "File" }).click();
  const duration = await page
    .getByRole("menu")
    .evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));
  expect(duration).toBeLessThan(0.001);
  await context.close();
});
