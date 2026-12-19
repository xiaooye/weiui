/*
 * What the conversation builders listed as "needs a real browser" (docs/design/ai-components.md
 * A14): stick-to-bottom while content grows and release on a user's scroll, history prepended
 * without a jump, smooth jump to latest (instant under reduced motion), the code block's scroll
 * region. Real wheel, real layout, Chromium.
 */
import { expect, type Page, test } from "@playwright/test";

test.skip(({ browserName }) => browserName !== "chromium", "measured against Chromium's layout");

/** A chat layout: the list fills a parent with a height. */
const BOUND =
  '[data-wui-component="message-list"][data-part="root"] { block-size: 14rem !important; flex: none !important; }';

async function open(page: Page, fixture: string, bound = false) {
  // Every scrollTo the page makes, with its behavior.
  await page.addInitScript(() => {
    const calls: string[] = [];
    (window as unknown as { __scrolls: string[] }).__scrolls = calls;
    const original = Element.prototype.scrollTo as (...args: unknown[]) => void;
    Element.prototype.scrollTo = function (this: Element, ...args: unknown[]) {
      const options = args[0] as { behavior?: string } | undefined;
      calls.push(options?.behavior ?? "auto");
      original.apply(this, args);
    } as typeof Element.prototype.scrollTo;
  });
  await page.goto(`/react.html?fixture=${fixture}`);
  if (bound) await page.addStyleTag({ content: BOUND });
  const log = page.getByRole("log", { name: "Conversation" });
  await log.waitFor();
  return log;
}

const distanceFromEnd = (log: ReturnType<Page["getByRole"]>) => log.evaluate((el) => -el.scrollTop);

test.describe("the list scrolls", () => {
  test("it is a scroll container with a height, and starts at the newest message", async ({
    page,
  }) => {
    const log = await open(page, "ai-message-list");
    const metrics = await log.evaluate((el) => ({
      client: el.clientHeight,
      scroll: el.scrollHeight,
      top: el.scrollTop,
    }));
    expect(metrics.scroll, "there is more than fits").toBeGreaterThan(metrics.client);
    expect(metrics.top, "at the end").toBeCloseTo(0, 0);
    await expect(page.getByRole("article", { name: "Assistant" }).last()).toBeInViewport();
  });

  test("history prepended at the start does not move what the reader sees", async ({ page }) => {
    const log = await open(page, "ai-message-list");
    type Sample = { status: string; top: number };
    type Watch = { samples: Sample[]; stop: boolean };
    // Scrolled to the start, the message being read measured in the same task, before anything
    // reacts to the scroll; then its place and the history status on every frame from there.
    const before = await log.evaluate((el) => {
      const reading = Array.from(el.querySelectorAll("article, [role=article]")).find((each) =>
        each.textContent?.includes("How do I sort"),
      );
      const status = el.querySelector('[data-part="historyStatus"]');
      if (reading === undefined || status === null) throw new Error("no message or status");
      el.scrollTop = -(el.scrollHeight - el.clientHeight);
      const top = () => reading.getBoundingClientRect().top;
      const watch: Watch = { samples: [], stop: false };
      (window as unknown as { __reading: Watch }).__reading = watch;
      const sample = () => {
        watch.samples.push({ status: status.textContent ?? "", top: top() });
        if (!watch.stop) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
      return top();
    });
    await expect(page.getByText("Hello", { exact: true })).toBeAttached({ timeout: 3000 });
    await expect(page.getByText("Start of conversation")).toBeVisible();
    // Two more frames: whatever the history's arrival sets off has been carried out.
    const samples = await page.evaluate(
      () =>
        new Promise<Sample[]>((resolve) => {
          const watch = (window as unknown as { __reading: Watch }).__reading;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              watch.stop = true;
              resolve(watch.samples);
            }),
          );
        }),
    );
    const moved = (sample: Sample) => `${sample.top - before}px while "${sample.status}"`;
    expect(
      samples.filter((sample) => sample.status === "Loading earlier messages").length,
      "frames that showed the loading status",
    ).toBeGreaterThan(0);
    for (const sample of samples)
      expect(Math.abs(sample.top - before), `message moved ${moved(sample)}`).toBeLessThanOrEqual(
        1,
      );
    const after = samples.at(-1)!;
    expect(after.status, "the last frame measured").toBe("Start of conversation");
    expect(Math.abs(after.top - before), `message moved ${moved(after)}`).toBeLessThanOrEqual(1);
  });
});

test.describe("stick to the bottom", () => {
  async function fill(page: Page) {
    for (let i = 0; i < 8; i++)
      await page.getByRole("button", { name: "Send", exact: true }).click();
  }

  test("a streaming message that grows keeps the view at the end", async ({ page }) => {
    const log = await open(page, "ai-conversation", true);
    await fill(page);
    await page.getByRole("button", { name: "Start response" }).click();
    for (let i = 0; i < 6; i++) {
      await page.getByRole("button", { name: "Stream" }).click();
      await page.waitForTimeout(30);
      expect(await distanceFromEnd(log)).toBeLessThanOrEqual(1);
    }
    await expect(
      page.locator('[data-wui-component="message-list"][data-part="root"]'),
    ).toHaveAttribute("data-state", "stuck");
  });

  test("a user's scroll lets go, and growth no longer moves what they read", async ({ page }) => {
    const log = await open(page, "ai-conversation", true);
    await fill(page);
    await page.getByRole("button", { name: "Start response" }).click();
    await log.hover();
    await page.mouse.wheel(0, -200);
    const root = page.locator('[data-wui-component="message-list"][data-part="root"]');
    await expect(root).toHaveAttribute("data-state", "released");
    await expect(page.getByRole("button", { name: /Jump to latest/ })).toBeVisible();
    // The article nearest the top of the view, and where it is.
    const reading = page.getByRole("article").first();
    const track = () => reading.evaluate((el) => el.getBoundingClientRect().top);
    const before = await track();
    for (let i = 0; i < 4; i++) {
      await page.getByRole("button", { name: "Stream" }).click();
      await page.waitForTimeout(30);
    }
    expect(Math.abs((await track()) - before)).toBeLessThanOrEqual(1);
    expect(await distanceFromEnd(log)).toBeGreaterThan(100);
  });
});

test.describe("jump to latest", () => {
  async function scrolledAway(page: Page) {
    const log = await open(page, "ai-conversation", true);
    for (let i = 0; i < 8; i++)
      await page.getByRole("button", { name: "Send", exact: true }).click();
    await log.hover();
    await page.mouse.wheel(0, -400);
    await expect(page.getByRole("button", { name: /Jump to latest/ })).toBeVisible();
    return log;
  }

  test("glides to the newest message, and focus goes with it", async ({ page }) => {
    const log = await scrolledAway(page);
    await page.getByRole("button", { name: /Jump to latest/ }).click();
    await expect.poll(() => distanceFromEnd(log)).toBeLessThanOrEqual(1);
    expect(
      await page.evaluate(() => (window as unknown as { __scrolls: string[] }).__scrolls),
    ).toContain("smooth");
    await expect(page.getByRole("article").last()).toBeFocused();
  });

  test("is instant when the user asked for reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const log = await scrolledAway(page);
    await page.evaluate(() => {
      (window as unknown as { __scrolls: string[] }).__scrolls.length = 0;
    });
    await page.getByRole("button", { name: /Jump to latest/ }).click();
    await expect.poll(() => distanceFromEnd(log)).toBeLessThanOrEqual(1);
    const behaviors = await page.evaluate(
      () => (window as unknown as { __scrolls: string[] }).__scrolls,
    );
    expect(behaviors).not.toContain("smooth");
  });
});

test.describe("code block", () => {
  test("long code is a keyboard-reachable region that scrolls, whatever the window width", async ({
    page,
  }) => {
    for (const width of [1280, 800, 412]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/react.html?fixture=ai-code-block");
      const region = page.getByRole("region", { name: "typescript code" });
      await expect(region, `at ${width}px`).toBeVisible();
      await region.focus();
      await expect(region).toBeFocused();
      for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
      expect(await region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    }
  });

  test("when the code is wrapped it no longer overflows, so it is no region", async ({ page }) => {
    await page.goto("/react.html?fixture=ai-code-block");
    await page.getByRole("button", { name: "Wrap lines" }).click();
    await expect(page.getByRole("region", { name: "typescript code" })).toHaveCount(0);
    expect(
      await page
        .locator('[data-part="code"]')
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
  });
});
