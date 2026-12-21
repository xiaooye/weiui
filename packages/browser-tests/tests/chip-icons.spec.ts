/*
 * A filter chip's icon in a real browser, on every runtime (the `chip` fixture's "Starred"): the
 * icon box (`wui-chip__icon`) is inside the chip's button, as the browser lays it out — within the
 * button's box, on the line of the text, before it — and out of the button's name.
 */
import { expect, type Page, test } from "@playwright/test";
import { engineMissing, RUNTIMES } from "./harness";

test.skip(({ browserName }) => engineMissing(browserName) !== undefined, "engine not installed");

const open = async (page: Page, runtime: string) => {
  await page.goto(`/${runtime}.html?fixture=chip`);
  await page.getByRole("button", { name: "After", exact: true }).waitFor();
};

/** Boxes rounded to a tenth of a pixel, so a subpixel difference is not a failure. */
const round = (value: number) => Math.round(value * 10) / 10;

for (const runtime of RUNTIMES) {
  test(`${runtime} Chip icon: a filter chip's icon is in its button's box, on the line of its text, before it, and not in its name`, async ({
    page,
  }) => {
    await open(page, runtime);
    const starred = page.getByRole("button", { name: "Starred", exact: true });
    await expect(starred).toHaveAccessibleName("Starred");
    const measured = await starred.evaluate((button) => {
      const icon = button.querySelector(".wui-chip__icon");
      // The text "Starred", wherever the runtime puts it in the button: measured as laid out.
      const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      let text: Text | null = null;
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        if ((node as Text).data.includes("Starred")) text = node as Text;
      if (icon === null || text === null) return { icon: icon !== null, text: text !== null };
      const range = document.createRange();
      range.selectNodeContents(text);
      const box = (rect: DOMRect) => ({
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      });
      return {
        icon: true,
        text: true,
        hidden: icon.getAttribute("aria-hidden"),
        button: box(button.getBoundingClientRect()),
        iconBox: box(icon.getBoundingClientRect()),
        textBox: box(range.getBoundingClientRect()),
        rtl: getComputedStyle(button).direction === "rtl",
      };
    });
    expect(measured.icon, "the button holds the icon box (.wui-chip__icon)").toBe(true);
    expect(measured.text, 'the button holds the text "Starred"').toBe(true);
    if (!("button" in measured) || measured.button === undefined) return;
    const { button, iconBox, textBox } = measured;
    expect(measured.hidden, "aria-hidden of the icon box").toBe("true");
    for (const side of ["left", "top"] as const)
      expect(
        round(iconBox[side]),
        `the icon's ${side} edge, inside the button`,
      ).toBeGreaterThanOrEqual(round(button[side]));
    for (const side of ["right", "bottom"] as const)
      expect(
        round(iconBox[side]),
        `the icon's ${side} edge, inside the button`,
      ).toBeLessThanOrEqual(round(button[side]));
    // On the text's line: their vertical middles within half the text's height of each other.
    const middle = (each: { top: number; bottom: number }) => (each.top + each.bottom) / 2;
    expect(
      Math.abs(middle(iconBox) - middle(textBox)),
      "the icon's middle against the text's, on one line",
    ).toBeLessThanOrEqual((textBox.bottom - textBox.top) / 2);
    // Before the text, in the line's direction.
    if (measured.rtl)
      expect(
        round(iconBox.left),
        "the icon before the text's start, right to left",
      ).toBeGreaterThanOrEqual(round(textBox.right));
    else
      expect(round(iconBox.right), "the icon before the text's start").toBeLessThanOrEqual(
        round(textBox.left),
      );
  });
}
