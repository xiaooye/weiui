/*
 * A fixture page: WeiUI's tokens and CSS loaded as a consumer loads them, one runtime's fixtures,
 * and `window.__wui` for the tests. The URL picks what is shown:
 *
 *   react.html?fixture=accordion&theme=dark&dir=rtl&text=2
 *
 * `theme` (`light`, `dark`: the tokens' `.dark` class), `dir` (`ltr`, `rtl`), `text` (the text size
 * the browser was set to, as a factor: the tests set the browser's own; when WeiUI's text does not
 * follow it, the page scales WeiUI's font-size tokens by it instead, so reflow can still be judged).
 */
import "@weiui/tokens/tokens.css";
import "@weiui/css";
import "@weiui/css/ai.css";
import "./page.css";
import { a11y, type RuntimeAdapter, scenarioCases } from "@weiui/scenarios";
import type { FixturePage, RunResult } from "./api";
import { boundaryless, focusWithoutIndicator, reflow, smallTargets } from "./audits";
import { createBrowserDriver } from "./driver";

const failure = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/** Whether WeiUI's text follows the browser's text size; if not, scales its tokens by `factor`. */
function applyTextSize(factor: number): boolean {
  const expected = 16 * factor;
  const actual = Number.parseFloat(getComputedStyle(document.body).fontSize);
  if (Math.abs(actual - expected) < 0.5) return true;
  const root = document.documentElement;
  const computed = getComputedStyle(root);
  for (const property of Array.from(computed)) {
    if (!property.startsWith("--wui-font-size-")) continue;
    const value = computed.getPropertyValue(property).trim();
    const pixels = /^([\d.]+)px$/.exec(value)?.[1];
    if (pixels !== undefined)
      root.style.setProperty(property, `${Number.parseFloat(pixels) * factor}px`);
  }
  return false;
}

/** Starts the page for `adapter`, whose runtime has the fixtures named `fixtures`. */
export function boot(adapter: RuntimeAdapter, fixtures: readonly string[]): void {
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  if (params.get("theme") === "dark") root.classList.add("dark");
  root.dir = params.get("dir") === "rtl" ? "rtl" : "ltr";
  // Every overlay on the path a browser without the top layer or anchor positioning takes.
  if (params.get("overlay") === "fallback") root.setAttribute("data-wui-overlay", "fallback");
  const factor = Number(params.get("text") ?? "1");
  const textFollowsBrowser = factor === 1 ? true : applyTextSize(factor);

  const driver = createBrowserDriver(adapter);
  const cases = scenarioCases();

  const run = async (key: string, audit: boolean): Promise<RunResult> => {
    const found = cases.find((each) => each.key === key);
    if (found === undefined) return { ok: false, error: `There is no scenario ${key}` };
    driver.auditing = audit;
    try {
      await driver.begin(key);
      await found.scenario.run(driver);
      await driver.finish();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: failure(error) };
    } finally {
      driver.auditing = false;
    }
  };

  const page: FixturePage = {
    runtime: adapter.name,
    fixtures,
    textFollowsBrowser,
    run: (key, options = {}) => run(key, options.audit ?? false),
    async visit(fixture) {
      driver.auditing = true;
      await driver.begin(fixture);
      await driver.mount(fixture);
      const failed: Record<string, string> = {};
      for (const each of cases.filter((one) => one.scenario.fixture === fixture)) {
        const result = await run(each.key, true);
        if (!result.ok) failed[each.key] = result.error;
      }
      await driver.cleanup();
      return failed;
    },
    async show(fixture) {
      await driver.mount(fixture);
    },
    describe: (element) => a11y.describe(element),
    smallTargets,
    reflow,
    boundaryless,
    focusWithoutIndicator,
    takeMotion: () => driver.takeMotion(),
  };
  window.__wui = page;

  const fixture = params.get("fixture");
  if (fixture !== null) void driver.mount(fixture);
}
