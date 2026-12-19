/*
 * The shared scenarios (`@weiui/scenarios`) as Svelte's tests, one component at a time: each
 * component's scenarios are a test file of their own (`components/<Component>.test.ts`, one call
 * of `scenarioTests`), so that a change to one component runs only its own. `wiring.test.ts`
 * checks that every scenario is run by one of them.
 */
import { scenarioCases, tagScenario } from "@weiui/scenarios";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { createSvelteDriver } from "./driver.ts";
import { svelteFixtures } from "./fixtures.ts";

/**
 * Scenarios Svelte fails today because of something outside this package, by `Component/id`, with
 * one line of reason. Each still runs, as a test expected to fail: once it passes, the run fails,
 * and the line comes out of this list.
 */
export const knownFailures: Record<string, string> = {};

/** Every scenario whose fixture Svelte provides; the wiring test fails on any it does not. */
export const svelteCases = () =>
  scenarioCases(knownFailures).filter((each) => each.scenario.fixture in svelteFixtures);

/** The scenarios of `component`, as the tests of the file that calls it. */
export function scenarioTests(component: string): void {
  const cases = svelteCases().filter((each) => each.component === component);
  if (cases.length === 0) throw new Error(`No scenario of ${component} has a Svelte fixture`);

  // Fake timers for every scenario, so one can move the clock with `advance(ms)`: timeouts,
  // intervals and `Date`. They follow the real clock too, so a scenario that never calls `advance`
  // runs as it would with real timers; animation frames and microtasks stay real.
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
      shouldAdvanceTime: true,
    });
  });
  afterEach(() => {
    // jsdom runs animation frames on an interval started with the first frame asked for: run what
    // is waiting before the fake timers go, so that frames start afresh in the next scenario.
    for (let round = 0; round < 10 && vi.getTimerCount() > 0; round += 1) vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });
  const driver = createSvelteDriver();
  afterEach(() => driver.cleanup());

  describe(`behavior: ${component}`, () => {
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
