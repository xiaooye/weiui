/*
 * The AI components under the user's media preferences, asked of the browser itself
 * (`emulateMedia`): nothing moves under reduced motion; the composer shows a focus outline in
 * forced colors. Projects with these options set do not prove it where the browser build ignores
 * them, so the preference is emulated here.
 */
import { expect, type Page, test } from "@playwright/test";

test.skip(({ browserName }) => browserName !== "chromium", "emulated in Chromium");

/** Geometry whose animation moves or resizes something. */
const MOVES =
  /^(?:transform|translate|scale|rotate|inset.*|top|right|bottom|left|(?:min-|max-)?(?:width|height|block-size|inline-size)|margin.*|padding.*)$/;

async function watchMotion(page: Page) {
  await page.addInitScript((source) => {
    const moves = new RegExp(source);
    const seen = new Set<string>();
    (window as unknown as { __moved: Set<string> }).__moved = seen;
    const sample = () => {
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect | null;
        const properties =
          "transitionProperty" in animation
            ? [String((animation as unknown as { transitionProperty: string }).transitionProperty)]
            : (effect?.getKeyframes() ?? []).flatMap((frame) => Object.keys(frame));
        for (const property of properties) {
          const name = property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
          if (moves.test(name))
            seen.add(`${(effect?.target as Element | null)?.localName}:${name}`);
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }, MOVES.source);
}

for (const fixture of ["ai-reasoning", "ai-tool-call", "ai-response-error", "ai-usage-meter"]) {
  test(`${fixture}: nothing moves under reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await watchMotion(page);
    await page.goto(`/react.html?fixture=${fixture}`);
    await page.waitForSelector("[data-wui-component]");
    for (const button of await page.getByRole("button").all()) {
      await button.click().catch(() => {});
      await page.waitForTimeout(400);
    }
    const moved = await page.evaluate(() => [
      ...(window as unknown as { __moved: Set<string> }).__moved,
    ]);
    expect(moved).toEqual([]);
  });
}

test("with motion allowed the expanders do animate (the test above can fail)", async ({ page }) => {
  await watchMotion(page);
  await page.goto("/react.html?fixture=ai-tool-call");
  await page.waitForSelector("[data-wui-component]");
  for (const button of await page.getByRole("button").all()) {
    await button.click().catch(() => {});
    await page.waitForTimeout(400);
  }
  const moved = await page.evaluate(() => [
    ...(window as unknown as { __moved: Set<string> }).__moved,
  ]);
  expect(moved.length).toBeGreaterThan(0);
});

test("forced colors: the composer's textarea shows a focus outline", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/react.html?fixture=ai-prompt");
  const message = page.getByRole("textbox", { name: "Message" });
  await page.keyboard.press("Tab");
  await expect(message).toBeFocused();
  const outline = await message.evaluate((el) => {
    const style = getComputedStyle(el);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThan(0);
});
