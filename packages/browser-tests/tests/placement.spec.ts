/*
 * Where an anchored overlay ends up when its side has no room, measured in the browser: a tooltip
 * whose trigger sits at the top edge of the viewport opens below it instead of over it, so it
 * neither covers the trigger nor takes its click (WCAG 1.4.13: the content must not hide what it
 * describes). And it says which side it is on (`data-side`), with its arrow on the edge that faces
 * the trigger, also when the browser flipped it. Chromium places it with CSS anchor positioning, Firefox and WebKit by measuring
 * (`packages/core/src/layer.ts`); every runtime's tooltip is tried on each.
 */
import { expect, type Page, test } from "@playwright/test";

const RUNTIMES = ["react", "vue", "svelte", "elements"] as const;

type Box = { left: number; top: number; right: number; bottom: number };

/** Opens the tooltip fixture with its trigger `top` pixels from the viewport's top edge. */
async function open(page: Page, runtime: string, top: number) {
  await page.goto(`/${runtime}.html?fixture=tooltip`);
  const save = page.getByRole("button", { name: "Save" });
  await save.waitFor();
  // The page's own spacing is taken away, so the trigger is where the test puts it.
  await save.evaluate((trigger, offset) => {
    for (let node: HTMLElement | null = trigger as HTMLElement; node; node = node.parentElement) {
      node.style.margin = "0";
      node.style.padding = "0";
    }
    document.body.style.paddingTop = `${offset}px`;
    document.body.style.paddingInlineStart = "200px";
  }, top);
  const box = await save.boundingBox();
  if (box === null) throw new Error("the trigger has no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const tooltip = page.getByRole("tooltip", { name: "Save changes" });
  await tooltip.waitFor();
  // Placed by the browser or after a measurement: either way within a frame or two.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  const boxes = await page.evaluate(() => {
    const read = (element: Element) => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const trigger = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === "Save",
    ) as Element;
    const content = document.querySelector('[role="tooltip"]') as Element;
    const at = read(trigger);
    const hit = document.elementFromPoint((at.left + at.right) / 2, (at.top + at.bottom) / 2);
    const arrow = content.querySelector('[data-part="arrow"]');
    return {
      trigger: at,
      content: read(content),
      hitsTrigger: trigger.contains(hit),
      side: content.getAttribute("data-side"),
      arrow: arrow === null ? null : read(arrow),
    };
  });
  return { ...boxes, save, tooltip } as {
    trigger: Box;
    content: Box;
    hitsTrigger: boolean;
    side: string | null;
    arrow: Box | null;
    save: typeof save;
    tooltip: typeof tooltip;
  };
}

const overlap = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

for (const runtime of RUNTIMES) {
  test(`${runtime} tooltip: with room above, it opens above its trigger`, async ({ page }) => {
    const { trigger, content, side, arrow } = await open(page, runtime, 200);
    expect(content.bottom, "the tooltip's bottom edge").toBeLessThanOrEqual(trigger.top);
    expect(side, "the side it says it is on").toBe("top");
    // An arrow, where the fixture renders one, straddles the edge that faces the trigger.
    if (arrow !== null) {
      expect(arrow.top, "the arrow's top").toBeLessThan(content.bottom);
      expect(arrow.bottom, "the arrow's bottom").toBeGreaterThan(content.bottom);
    }
    expect(overlap(trigger, content), "covers its trigger").toBe(false);
  });

  test(`${runtime} tooltip: at the top edge it flips below, and the trigger takes the click`, async ({
    page,
  }) => {
    const { trigger, content, hitsTrigger, save, side, arrow } = await open(page, runtime, 0);
    expect(side, "the side it says it is on, flipped").toBe("bottom");
    if (arrow !== null) {
      expect(arrow.top, "the arrow's top").toBeLessThan(content.top);
      expect(arrow.bottom, "the arrow's bottom").toBeGreaterThan(content.top);
    }
    expect(trigger.top, "the trigger is at the top edge").toBeLessThan(1);
    expect(content.top, "the tooltip's top edge").toBeGreaterThanOrEqual(trigger.bottom);
    expect(content.top, "inside the viewport").toBeGreaterThanOrEqual(0);
    expect(overlap(trigger, content), "covers its trigger").toBe(false);
    expect(hitsTrigger, "a press at the trigger's middle lands on the trigger").toBe(true);
    // A real click: Playwright refuses it when another element would take it, and then waits out
    // the timeout. Ten seconds, not two: with every worker busy WebKit has been seen to need more
    // than two for a click nothing was in the way of (2 of 96 runs; never alone).
    await save.click({ timeout: 10_000 });
  });
}
