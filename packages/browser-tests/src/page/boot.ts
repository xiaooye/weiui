/*
 * A fixture page: WeiUI's tokens and CSS loaded as a consumer loads them, one runtime's fixtures,
 * and `window.__wui` for the tests. The URL picks what is shown:
 *
 *   react.html?fixture=accordion&theme=dark&dir=rtl&text=2
 *
 * `theme` (`light`, `dark`: the tokens' `.dark` class), `dir` (`ltr`, `rtl`), `text` (a text size,
 * as a factor: the root's font size is set to it, as a user's larger text sets it).
 */
import { inspect } from "../../../core/src/inspect";
import "@weiui/tokens/tokens.css";
import "@weiui/css";
import "@weiui/css/ai.css";
import "./page.css";
import { a11y, type Driver, type RuntimeAdapter, scenarioCases } from "@weiui/scenarios";
import type { FixturePage, RunResult } from "./api";
import { boundaryless, reflow, smallTargets, snapshot, textSpacing } from "./audits";
import { lowContrast } from "./contrast";
import { createBrowserDriver } from "./driver";
import { sweepFocus, takeFocusNotes, watchFocus } from "./focus";

const failure = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/**
 * Sets the root's font size to `factor` × the browser's (a user's 200% text: `font-size: 200%`
 * on the root, as a browser's text-size setting does), and says whether WeiUI's body text
 * followed it.
 */
function applyTextSize(factor: number): boolean {
  document.documentElement.style.fontSize = `${factor * 100}%`;
  const body = Number.parseFloat(getComputedStyle(document.body).fontSize);
  return Math.abs(body - 16 * factor) < 0.5;
}

/** A scenario as the page runs it: one of the shared ones, or one of a runtime's own pages. */
interface PageCase {
  readonly key: string;
  readonly scenario: { readonly fixture: string; run(t: Driver): Promise<void> };
}

/**
 * Starts the page for `adapter`, whose runtime has the fixtures named `fixtures`. `own`: the
 * scenarios of pages only this runtime has (React's integrations), run and audited as the shared
 * ones are.
 */
export function boot(
  adapter: RuntimeAdapter,
  fixtures: readonly string[],
  own: readonly PageCase[] = [],
): void {
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  if (params.get("theme") === "dark") root.classList.add("dark");
  root.dir = params.get("dir") === "rtl" ? "rtl" : "ltr";
  // Every overlay on the path a browser without the top layer or anchor positioning takes.
  if (params.get("overlay") === "fallback") root.setAttribute("data-wui-overlay", "fallback");
  const factor = Number(params.get("text") ?? "1");
  const textFollowsBrowser = factor === 1 ? true : applyTextSize(factor);

  // Core's `inspect`, read from its source as the runtimes are: the scenarios ask for it.
  const driver = createBrowserDriver({ inspect, ...adapter });
  const cases: readonly PageCase[] = [...scenarioCases(), ...own];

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
      // What the page noted between audits (the focus checks run after every action).
      await window.__wuiHost?.({ kind: "collect" });
      return failed;
    },
    async show(fixture) {
      await driver.mount(fixture);
    },
    describe: (element) => a11y.describe(element),
    smallTargets,
    reflow,
    boundaryless,
    sweepFocus,
    watchFocus,
    takeFocusNotes,
    textSpacing,
    snapshot,
    lowContrast,
    takeMotion: () => driver.takeMotion(),
  };
  window.__wui = page;

  const fixture = params.get("fixture");
  if (fixture !== null) void driver.mount(fixture);
}
