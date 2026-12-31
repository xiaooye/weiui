import { inspect } from "@weiui/core/inspect";
import {
  createDomDriver,
  type FixtureName,
  type RuntimeAdapter,
  scenarioCases,
  tagScenario,
} from "@weiui/scenarios";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { vueFixtures } from "./fixtures";

/**
 * Scenarios Vue fails today because of something outside this package, by `Component/id`, with
 * one line of reason. Each still runs, as a test expected to fail: once it passes, the run fails,
 * and the line comes out of this list.
 */
export const knownFailures: Record<string, string> = {};

/**
 * Mounts a fixture as an app of its own; every user action settles once Vue has flushed, and the
 * clock has moved on. Vue ignores an event, as it bubbles, at a listener attached in the same
 * millisecond the event was first handled — a listener the event itself caused to be attached —
 * and a driver, unlike a user, can press the next key within that millisecond.
 */
export const vueAdapter: RuntimeAdapter = {
  name: "vue",
  inspect,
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
    // The fake clock moves on with the real one only between macrotasks: move it by hand.
    vi.setSystemTime(Date.now() + 1);
  },
  async advance(ms) {
    vi.advanceTimersByTime(ms);
    await nextTick();
  },
};

/**
 * Fake timers for every scenario, so one can move the clock with `advance(ms)`: timeouts,
 * intervals and `Date`. They follow the real clock too, so a scenario that never calls `advance`
 * runs as it would with real timers; animation frames and microtasks stay real.
 */
export function installScenarioClock(): void {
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
}

/**
 * Components with scenarios but no Core controller, so no entry in the specification to record
 * them in (`facts.ts` may name only a controller's component): their markup is the runtime's own.
 * As React's behavior scenarios have it.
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
 * Runs the shared behavior scenarios of one component whose fixture Vue provides, in the test file
 * of its own (`components/<Component>.test.ts`): one component can be run alone, and files run in
 * parallel. The wiring test fails on any fixture Vue does not provide.
 */
export function runBehavior(component: string): void {
  installScenarioClock();
  const driver = createDomDriver(vueAdapter);
  afterEach(() => driver.cleanup());
  const cases = scenarioCases(knownFailures).filter(
    (each) => each.component === component && each.scenario.fixture in vueFixtures,
  );
  describe(`behavior: ${component}`, () => {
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
