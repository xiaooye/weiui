import { componentSpecs } from "@weiui/core/spec";
import { requiredFixtures, scenarioCases, scenarioIds } from "@weiui/scenarios";
import { afterEach, describe, expect, it } from "vitest";
import { createReactDriver, installScenarioClock } from "./driver";
import { reactFixtures } from "./fixtures";

/**
 * Scenarios React fails today because the component is wrong, by `Component/id`, with one line of
 * reason. Each still runs, as a test expected to fail: once the component is fixed it passes, the
 * run fails, and the line comes out of this list.
 */
const knownFailures: Record<string, string> = {};

const driver = createReactDriver();
installScenarioClock();
afterEach(() => driver.cleanup());

const cases = scenarioCases(knownFailures);

for (const component of new Set(cases.map((each) => each.component)))
  describe(`behavior: ${component}`, () => {
    for (const { scenario, knownFailure } of cases.filter((each) => each.component === component)) {
      if (knownFailure === undefined) it(scenario.title, () => scenario.run(driver));
      else
        it.fails(`${scenario.title} — known failure: ${knownFailure}`, () => scenario.run(driver));
    }
  });

describe("behavior scenarios: wiring", () => {
  it("React provides every fixture the scenarios mount", () => {
    expect(requiredFixtures().filter((name) => reactFixtures[name] === undefined)).toEqual([]);
  });

  it("the specification records exactly the scenarios each component has", () => {
    const recorded = Object.fromEntries(
      componentSpecs
        .filter((spec) => spec.facts.scenarios !== undefined)
        .map((spec) => [spec.name, spec.facts.scenarios]),
    );
    expect(recorded).toEqual(scenarioIds());
  });
});
