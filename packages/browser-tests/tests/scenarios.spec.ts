/*
 * Every shared behavior scenario (`@weiui/scenarios`) on every runtime, with real input in a real
 * browser. A scenario that fails here is listed in `known/failures.ts` with what the browser did,
 * and runs as a test expected to fail, so the list only shrinks.
 */
import { scenarioCases } from "@weiui/scenarios";
import { knownFailuresOf } from "../known/failures";
import { INTEGRATION_RUNTIME, integrationCases } from "../src/page/integrations";
import { engineMissing, RUNTIMES, test } from "./harness";

test.skip(({ browserName }) => engineMissing(browserName) !== undefined, "engine not installed");

for (const runtime of RUNTIMES)
  test.describe(runtime, () => {
    for (const { key, scenario } of scenarioCases())
      test(key, async ({ page, wui, browserName }, testInfo) => {
        test.skip(engineMissing(browserName) !== undefined, engineMissing(browserName));
        const { fixtures } = await wui.open(runtime);
        test.skip(
          !fixtures.includes(scenario.fixture),
          `${runtime} has no fixture "${scenario.fixture}" (its own behavior run says whether it should)`,
        );
        // Checked against the scenarios on every run: a key that names no scenario is an error.
        const known = scenarioCases(knownFailuresOf(testInfo.project.name, runtime)).find(
          (each) => each.key === key,
        )?.knownFailure;
        test.fail(known !== undefined, known);
        const result = await page.evaluate((each) => window.__wui!.run(each), key);
        if (!result.ok) throw new Error(result.error);
      });
    // The pages only this runtime has (React's Editor, charts and DataTable).
    if (runtime === INTEGRATION_RUNTIME)
      for (const { key } of integrationCases())
        test(key, async ({ page, wui, browserName }) => {
          test.skip(engineMissing(browserName) !== undefined, engineMissing(browserName));
          await wui.open(runtime);
          const result = await page.evaluate((each) => window.__wui!.run(each), key);
          if (!result.ok) throw new Error(result.error);
        });
  });
