import { componentSpecs } from "@weiui/core/spec";
import {
  createDomDriver,
  type FixtureName,
  type RuntimeAdapter,
  scenarioCases,
  scenarioIds,
} from "@weiui/scenarios";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import { vueFixtures } from "./fixtures";

/**
 * Scenarios Vue fails today because of something outside this package, by `Component/id`, with
 * one line of reason. Each still runs, as a test expected to fail: once it passes, the run fails,
 * and the line comes out of this list.
 */
const knownFailures: Record<string, string> = {};

/**
 * Mounts a fixture as an app of its own; every user action settles once Vue has flushed, and the
 * clock has moved on. Vue ignores an event, as it bubbles, at a listener attached in the same
 * millisecond the event was first handled — a listener the event itself caused to be attached —
 * and a driver, unlike a user, can press the next key within that millisecond.
 */
const vueAdapter: RuntimeAdapter = {
  name: "vue",
  async mount(fixture, container) {
    const component = vueFixtures[fixture as FixtureName];
    if (component === undefined) throw new Error(`Vue has no fixture "${fixture}"`);
    const app = createApp(component);
    app.mount(container);
    return () => app.unmount();
  },
  async settle(action) {
    await action();
    await nextTick();
    const flushed = Date.now();
    while (Date.now() === flushed) await Promise.resolve();
  },
};

const driver = createDomDriver(vueAdapter);
afterEach(() => driver.cleanup());

/** The components Vue ships: the scenarios it runs are theirs. */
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

const cases = scenarioCases(knownFailures).filter((each) => SHIPPED.has(each.component));

for (const component of new Set(cases.map((each) => each.component)))
  describe(`behavior: ${component}`, () => {
    for (const { scenario, knownFailure } of cases.filter((each) => each.component === component)) {
      if (knownFailure === undefined) it(scenario.title, () => scenario.run(driver));
      else
        it.fails(`${scenario.title} — known failure: ${knownFailure}`, () => scenario.run(driver));
    }
  });

describe("behavior scenarios: wiring", () => {
  it("Vue provides every fixture the scenarios mount", () => {
    const mounted = new Set(cases.map((each) => each.scenario.fixture));
    expect([...mounted].filter((name) => !(name in vueFixtures))).toEqual([]);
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
