/*
 * A Button's icons in a real browser, on every runtime (the `button-icons` fixture). Names as the
 * browser's accessibility tree has them: the icon slots are decoration, so a button's name is its
 * text, an icon-only button's its `aria-label`, and with that taken off it has none. Sizes as the
 * browser lays them out: an icon-only button is a square of its own size, which a Stack's or a
 * Grid's stretching does not change, and never smaller than the 44×44 target.
 */
import { expect, type Page, test } from "@playwright/test";
import { engineMissing, RUNTIMES } from "./harness";

test.skip(({ browserName }) => engineMissing(browserName) !== undefined, "engine not installed");

const open = async (page: Page, runtime: string) => {
  await page.goto(`/${runtime}.html?fixture=button-icons`);
  await page.getByRole("button", { name: "Close in grid", exact: true }).waitFor();
};

const TARGET = 44;

for (const runtime of RUNTIMES) {
  test(`${runtime} Button icons: not in the accessibility tree's names; an icon-only button is named by its label, and has no name without it`, async ({
    page,
  }) => {
    await open(page, runtime);
    const save = page.getByRole("button", { name: /Save/ });
    await expect(save).toHaveAccessibleName("Save");
    await expect(save).toMatchAriaSnapshot('- button "Save"');
    const close = page.getByRole("button", { name: "Close", exact: true });
    await expect(close).toHaveAccessibleName("Close");
    await expect(close).toMatchAriaSnapshot('- button "Close"');
    // The wrong structure, made on the page: the label taken off. Its icon is not read instead.
    await close.evaluate((element) => {
      element.id = "unlabelled";
      element.removeAttribute("aria-label");
    });
    const unlabelled = page.locator("#unlabelled");
    await expect(unlabelled).toHaveAccessibleName("");
    const tree = await page.locator("body").ariaSnapshot();
    for (const glyph of ["★", "→", "✕"])
      expect(tree.includes(glyph), `"${glyph}" in the accessibility tree`).toBe(false);
  });

  test(`${runtime} Button iconOnly: in a column Stack, a row Stack and a Grid, the size it has on its own, at least 44×44`, async ({
    page,
  }) => {
    await open(page, runtime);
    const size = async (name: string) => {
      const box = await page.getByRole("button", { name, exact: true }).boundingBox();
      if (box === null) throw new Error(`"${name}" is not drawn`);
      return { inline: Math.round(box.width * 10) / 10, block: Math.round(box.height * 10) / 10 };
    };
    const own = await size("Close");
    expect(own.inline, "an icon-only button is square").toBe(own.block);
    expect(own.inline, `at least ${TARGET}px wide`).toBeGreaterThanOrEqual(TARGET);
    expect(own.block, `at least ${TARGET}px tall`).toBeGreaterThanOrEqual(TARGET);
    for (const name of ["Close in column", "Close in row", "Close in grid"])
      expect(await size(name), `"${name}", against the button on its own`).toEqual(own);
  });

  test(`${runtime} Button iconOnly: as tall as a text button of the same size, at the default density and at the compact one`, async ({
    page,
  }) => {
    await open(page, runtime);
    const height = async (name: string | RegExp) => {
      const box = await page.getByRole("button", { name }).first().boundingBox();
      if (box === null) throw new Error(`"${String(name)}" is not drawn`);
      return Math.round(box.height * 10) / 10;
    };
    const text = await height(/Save/);
    expect(await height("Close"), "default density: as tall as the text button").toBe(text);

    // The compact density is honoured only where every pointer is fine.
    const honoured = await page.evaluate(
      () => matchMedia("(any-pointer: fine) and (not (any-pointer: coarse))").matches,
    );
    if (!honoured) return;
    await page.evaluate(() => document.documentElement.setAttribute("data-wui-density", "compact"));
    const compactText = await height(/Save/);
    const compactIcon = await height("Close");
    expect(compactIcon, "compact density: as tall as the text button").toBe(compactText);
    expect(compactIcon, "not smaller than 24px").toBeGreaterThanOrEqual(24);
    const box = await page.getByRole("button", { name: "Close", exact: true }).boundingBox();
    expect(Math.round((box?.width ?? 0) * 10) / 10, "still square").toBe(compactIcon);
  });
}
