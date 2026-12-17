import { scenarioCases } from "@weiui/scenarios";
import { afterEach, describe, expect, it } from "vitest";
import { createSvelteDriver } from "./driver.ts";
import { svelteFixtures } from "./fixtures.ts";

/** The components this package ships whose behavior the shared scenarios cover. */
const components = new Set([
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
 * Scenarios Svelte fails today because of something outside this package, by `Component/id`, with
 * one line of reason. Each still runs, as a test expected to fail: once it passes, the run fails,
 * and the line comes out of this list.
 */
const knownFailures: Record<string, string> = {};

const driver = createSvelteDriver();
afterEach(() => driver.cleanup());

const cases = scenarioCases(knownFailures).filter((each) => components.has(each.component));

for (const component of components)
  describe(`behavior: ${component}`, () => {
    for (const { scenario, knownFailure } of cases.filter((each) => each.component === component)) {
      if (knownFailure === undefined) it(scenario.title, () => scenario.run(driver));
      else
        it.fails(`${scenario.title} — known failure: ${knownFailure}`, () => scenario.run(driver));
    }
  });

describe("behavior scenarios: wiring", () => {
  it("every component has scenarios, and Svelte provides every fixture they mount", () => {
    expect(
      [...components].filter((name) => !cases.some((each) => each.component === name)),
    ).toEqual([]);
    const fixtures = new Set(cases.map((each) => each.scenario.fixture));
    expect([...fixtures].filter((name) => svelteFixtures[name] === undefined)).toEqual([]);
  });
});
