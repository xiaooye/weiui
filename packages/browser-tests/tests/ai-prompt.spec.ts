/*
 * What the prompt input's builders listed as "needs a real browser" (docs/design/ai-components.md
 * B13): where the trigger listbox sits against the caret, `field-sizing` growth and its measuring
 * fallback, undo after an inserted command or mention. Real keys, real layout, Chromium.
 */
import { expect, type Locator, type Page, test } from "@playwright/test";

test.skip(({ browserName }) => browserName !== "chromium", "measured against Chromium's layout");

const POPUP = '[data-wui-component="prompt-trigger"][data-part="popup"]';

async function open(page: Page, fixture: string) {
  await page.goto(`/react.html?fixture=${fixture}`);
  const message = page.getByRole("textbox", { name: "Message" });
  await message.waitFor();
  return message;
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("no box on the page");
  return box;
};

test.describe("trigger listbox placement", () => {
  test("the popup follows the caret across and down the text, and never covers it", async ({
    page,
  }) => {
    const message = await open(page, "ai-prompt-trigger");
    const popup = page.locator(POPUP);

    await message.focus();
    await page.keyboard.type("@");
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAttribute("data-placement", /.+/);
    const atStart = await boxOf(popup);

    // Further along the same line: the popup moves right with the caret.
    await page.keyboard.press("Escape");
    await page.keyboard.type(" some words before ");
    await page.keyboard.type("@");
    await expect(popup).toBeVisible();
    const along = await boxOf(popup);
    expect(along.x, "popup moved right with the caret").toBeGreaterThan(atStart.x + 40);

    // Three lines down: the caret is lower, so is the popup (or it flips above the caret).
    await page.keyboard.press("Escape");
    for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("@");
    await expect(popup).toBeVisible();
    const down = await boxOf(popup);
    const field = await boxOf(message);
    const lineHeight = await message.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).lineHeight),
    );
    // The caret is a line tall on the fourth line of the textarea; the popup must not sit on it.
    const caretTop = field.y + 8 + 3 * lineHeight - (await message.evaluate((el) => el.scrollTop));
    const caretBottom = caretTop + lineHeight;
    const overlaps = down.y < caretBottom - 2 && down.y + down.height > caretTop + 2;
    expect(overlaps, `popup ${down.y}-${down.y + down.height} covers the caret line`).toBe(false);
    // It is at the caret, not parked where the stylesheet would leave it (above the whole field).
    expect(
      Math.abs(down.y + down.height - caretTop) < 40 || Math.abs(down.y - caretBottom) < 40,
    ).toBe(true);
    expect(down.x).toBeGreaterThanOrEqual(0);
  });

  test("on a 320 px window the popup stays inside the viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const message = await open(page, "ai-prompt-trigger");
    await message.focus();
    await page.keyboard.type("hello there friend @");
    const popup = page.locator(POPUP);
    await expect(popup).toBeVisible();
    const box = await boxOf(popup);
    expect(box.x, "left edge").toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, "right edge").toBeLessThanOrEqual(320);
  });

  test("the popup is the one listbox, and the list follows the typing", async ({ page }) => {
    const message = await open(page, "ai-prompt-trigger");
    await message.focus();
    await page.keyboard.type("@la");
    await expect(page.getByRole("option")).toHaveCount(2);
    await page.keyboard.type("n");
    await expect(page.getByRole("option")).toHaveCount(1);
  });
});

test.describe("auto-grow", () => {
  const lines = (count: number) => Array.from({ length: count }, (_, i) => `line ${i}`).join("\n");

  async function heights(message: Locator) {
    const out: number[] = [];
    for (const count of [1, 3, 5, 30]) {
      await message.fill(lines(count));
      out.push((await boxOf(message)).height);
    }
    return out;
  }

  test("field-sizing grows the textarea with its text, up to the maximum rows", async ({
    page,
  }) => {
    const message = await open(page, "ai-prompt");
    expect(await page.evaluate(() => CSS.supports("field-sizing", "content"))).toBe(true);
    const [one, three, five, thirty] = await heights(message);
    expect(three).toBeGreaterThan(one!);
    expect(five).toBeGreaterThan(three!);
    // Capped at 8 rows (the default): 30 lines scroll inside.
    const max = await message.evaluate((el) => {
      const style = getComputedStyle(el);
      return Number.parseFloat(style.maxHeight);
    });
    expect(thirty).toBeLessThanOrEqual(max + 1);
    expect(thirty).toBeGreaterThan(five!);
    expect(await message.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  });

  test("where the browser cannot size by content, the runtime measures and does the same", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      CSS.supports = ((property: string, value?: string) =>
        property === "field-sizing"
          ? false
          : supports(property, value as string)) as typeof CSS.supports;
    });
    await page.addStyleTag({
      content:
        '[data-wui-component="prompt-input"][data-part="textarea"] { field-sizing: fixed !important; }',
    });
    const message = await open(page, "ai-prompt");
    // Typing, not fill: the fallback measures after each render the keys cause.
    await message.focus();
    const seen: number[] = [];
    for (const count of [1, 3, 5]) {
      await message.fill("");
      for (let line = 0; line < count; line++) {
        await page.keyboard.type(`line ${line}`);
        if (line < count - 1) await page.keyboard.press("Shift+Enter");
      }
      seen.push((await boxOf(message)).height);
    }
    expect(seen[1]).toBeGreaterThan(seen[0]!);
    expect(seen[2]).toBeGreaterThan(seen[1]!);
    await message.fill("");
    await page.keyboard.insertText(lines(30));
    const max = await message.evaluate((el) => Number.parseFloat(getComputedStyle(el).maxHeight));
    const capped = (await boxOf(message)).height;
    expect(capped).toBeLessThanOrEqual(max + 1);
    expect(await message.evaluate((el) => getComputedStyle(el).overflowY)).toBe("auto");
    // And it shrinks again when the text goes.
    await message.fill("");
    await page.keyboard.type("x");
    expect((await boxOf(message)).height).toBeLessThan(capped);
  });
});

test.describe("undo", () => {
  test("Ctrl+Z takes an inserted command back in one step", async ({ page }) => {
    const message = await open(page, "ai-prompt-trigger");
    await message.focus();
    await page.keyboard.type("/su");
    await page.keyboard.press("Enter");
    await expect(message).toHaveValue("/summarize ");
    await page.keyboard.press("Control+z");
    await expect(message).toHaveValue("/su");
  });

  test("Ctrl+Z takes an inserted mention back, leaving the words before it", async ({ page }) => {
    const message = await open(page, "ai-prompt-trigger");
    await message.focus();
    await page.keyboard.type("Ask @gra");
    await page.keyboard.press("Tab");
    await expect(message).toHaveValue("Ask @Grace Hopper ");
    await page.keyboard.press("Control+z");
    await expect(message).toHaveValue("Ask @gra");
  });
});
