import { type ScenarioCase, scenarioCases, tagScenario } from "@weiui/scenarios";
import { afterEach, describe, it } from "vitest";
import { createReactDriver, installScenarioClock, type ReactDriverOptions } from "./driver";

/**
 * Scenarios React fails today because the component is wrong, by `Component/id`, with one line of
 * reason. Each still runs, as a test expected to fail: once the component is fixed it passes, the
 * run fails, and the line comes out of this list.
 */
export const knownFailures: Record<string, string> = {};

/**
 * Scenarios React fails only inside `<StrictMode>`, by `Component/id`, with the cause. As with
 * `knownFailures`, each still runs, expected to fail, so the fix shows as a failing run. Each is a
 * defect outside this package (the cause names where), not a scenario StrictMode reads otherwise.
 */
export const strictModeKnownFailures: Record<string, string> = {};

/**
 * Components with scenarios but no Core controller, so no entry in the specification to record
 * them in (`facts.ts` may name only a controller's component): their markup is the runtime's own.
 */
export const withoutController = [
  "AppBar",
  "AspectRatio",
  "Badge",
  "BottomNav",
  "Breadcrumb",
  "Button",
  "ButtonGroup",
  "Card",
  "Chip",
  "Code",
  "Collapse",
  "Container",
  "Divider",
  "EmptyState",
  "Grid",
  "Heading",
  "HeroCard",
  "IconTile",
  "Kbd",
  "Label",
  "Link",
  "List",
  "PlayingMark",
  "Portal",
  "PosterCard",
  "ProgressBar",
  "SearchInput",
  "Skeleton",
  "Spacer",
  "Spinner",
  "Stack",
  "Text",
  "Timeline",
  "VisuallyHidden",
];

/**
 * Runs the shared behavior scenarios of one component, in the test file of its own
 * (`components/<Component>.test.tsx`): one component can be run alone, and files run in parallel.
 * Each scenario runs twice: as a consumer mounts it, then again with the fixture inside
 * `<StrictMode>` (F-4), where React mounts, unmounts and mounts again every component and calls
 * every effect and ref callback twice — a listener, timer or ref that is not cleaned up or not
 * idempotent fails there. `-t "StrictMode"` runs only the second pass.
 */
export function runBehavior(component: string, options?: { manualClock: boolean }): void {
  installScenarioClock(options?.manualClock);
  const ofComponent = (cases: ScenarioCase[]) =>
    cases.filter((each) => each.component === component);
  runPass(`behavior: ${component}`, component, ofComponent(scenarioCases(knownFailures)), {});
  runPass(
    `behavior (StrictMode): ${component}`,
    component,
    ofComponent(scenarioCases({ ...knownFailures, ...strictModeKnownFailures })),
    { strict: true },
  );
}

function runPass(
  title: string,
  component: string,
  cases: readonly ScenarioCase[],
  options: ReactDriverOptions,
): void {
  describe(title, () => {
    const driver = createReactDriver(options);
    afterEach(() => driver.cleanup());
    if (cases.length === 0) it.fails(`${component} has scenarios`, () => undefined);
    for (const { scenario, knownFailure } of cases) {
      if (knownFailure === undefined)
        it(scenario.title, ({ task }) => {
          tagScenario(task, `${component}/${scenario.id}`);
          return scenario.run(driver);
        });
      else
        it.fails(`${scenario.title} — known failure: ${knownFailure}`, ({ task }) => {
          tagScenario(task, `${component}/${scenario.id}`);
          return scenario.run(driver);
        });
    }
  });
}
