/*
 * Elements' driver for the behavior scenarios: a fixture is HTML set into the container, where
 * the registered elements upgrade it in place; an action has settled once the microtasks it set
 * off — the elements' mutation observers among them — have run.
 */
import { inspect } from "@weiui/core/inspect";
import { createDomDriver, type Driver, type RuntimeAdapter } from "@weiui/scenarios";
import { vi } from "vitest";
import { elementsFixtures } from "./fixtures";

/** The real timers, taken before a scenario's fake clock replaces them. */
const later = globalThis.setTimeout.bind(globalThis);
const stop = globalThis.clearTimeout.bind(globalThis);
/**
 * The next task: after every microtask waiting (the mutation observers' among them). Node's
 * `setImmediate` where there is one, as a timeout waits a millisecond at least, and a scenario
 * that types settles after every key.
 */
const immediate = (globalThis as { setImmediate?: (run: () => void) => unknown }).setImmediate;
const task = (resolve: () => void) => (immediate ? immediate(resolve) : later(resolve, 0));
/** The microtasks that are waiting, and the timeouts due now (after 0 ms), till none is left. */
const microtasks = async () => {
  for (let round = 0; round < 3; round += 1) {
    await new Promise<void>(task);
    if (vi.isFakeTimers()) vi.advanceTimersByTime(0);
  }
};

export const elementsAdapter: RuntimeAdapter = {
  name: "elements",
  inspect,
  async mount(fixture, container) {
    const found = elementsFixtures[fixture as keyof typeof elementsFixtures];
    if (found === undefined) throw new Error(`Elements has no fixture "${fixture}"`);
    container.innerHTML = found.html;
    // The page's script sets the complex props, as properties.
    for (const [id, values] of Object.entries(found.properties))
      Object.assign(container.querySelector(`[id="${id}"]`) as HTMLElement, values);
    const unwire = found.wire?.(container);
    return () => {
      unwire?.();
      container.replaceChildren();
    };
  },
  async settle(action) {
    await action();
    await microtasks();
  },
  // The scenarios that wait move the test clock (`installScenarioClock`).
  async advance(ms) {
    vi.advanceTimersByTime(ms);
    await microtasks();
  },
};

const frames = {
  request: globalThis.requestAnimationFrame,
  cancel: globalThis.cancelAnimationFrame,
};

/**
 * Fake timers for every scenario: timeouts, intervals and `Date` move only as the scenario moves
 * the clock (`advance(ms)`), and a timeout due now runs as an action settles. They do not follow
 * the real clock, which would move a scenario's "199 ms later" by however long the test took.
 * Animation frames and microtasks stay real: a frame comes on the real clock (the test DOM runs
 * its frames on an interval, which would otherwise be fake).
 */
export function installScenarioClock(): void {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
  });
  globalThis.requestAnimationFrame = (callback) =>
    later(() => callback(performance.now()), 16) as unknown as number;
  globalThis.cancelAnimationFrame = (handle) => stop(handle);
}

/** Runs what the scenario left waiting, then puts the real timers back. */
export function removeScenarioClock(): void {
  for (let round = 0; round < 10 && vi.getTimerCount() > 0; round += 1) vi.runOnlyPendingTimers();
  vi.useRealTimers();
  globalThis.requestAnimationFrame = frames.request;
  globalThis.cancelAnimationFrame = frames.cancel;
}

export function createElementsDriver(): Driver {
  return createDomDriver(elementsAdapter);
}
