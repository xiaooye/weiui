import { behaviorScenarios, scenarioCases } from "@weiui/scenarios";
import { afterEach, describe, expect, it } from "vitest";
import { createElementsDriver } from "./driver";
import { elementsFixtures } from "./fixtures";

/** The components Elements ships: the scenarios it runs are theirs. */
const SHIPPED = new Set([
  "Accordion",
  "Checkbox",
  "Combobox",
  "Dialog",
  "Menu",
  "Popover",
  "Select",
  "Switch",
  "Tabs",
  "Tooltip",
]);

/**
 * Scenarios Elements fails today for a reason outside this package, by `Component/id`, with one
 * line of reason. Each still runs, as a test expected to fail: once it passes, the run fails, and
 * the line comes out of this list.
 */
const knownFailures: Record<string, string> = {};

const driver = createElementsDriver();
afterEach(() => driver.cleanup());

const cases = scenarioCases(knownFailures).filter((each) => SHIPPED.has(each.component));

for (const component of SHIPPED)
  describe(`behavior: ${component}`, () => {
    for (const { scenario, knownFailure } of cases.filter((each) => each.component === component)) {
      if (knownFailure === undefined) it(scenario.title, () => scenario.run(driver));
      else
        it.fails(`${scenario.title} — known failure: ${knownFailure}`, () => scenario.run(driver));
    }
  });

describe("behavior scenarios: wiring", () => {
  it("every component Elements ships has scenarios, and Elements has each fixture they mount", () => {
    const shipped = behaviorScenarios.filter(({ component }) => SHIPPED.has(component));
    expect(shipped.map(({ component }) => component).sort()).toEqual([...SHIPPED].sort());
    const mounted = new Set(
      shipped.flatMap(({ scenarios }) => scenarios.map((each) => each.fixture)),
    );
    expect([...mounted].filter((name) => !(name in elementsFixtures))).toEqual([]);
  });
});
