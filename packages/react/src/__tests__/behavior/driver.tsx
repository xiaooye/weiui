/*
 * React's driver for the behavior scenarios: it mounts a fixture with a root of its own and lets
 * every user action settle inside `act`, so state updates and effects (focus moves) have run
 * before a scenario looks.
 */
import { inspect } from "@weiui/core/inspect";
import { createDomDriver, type Driver, type RuntimeAdapter } from "@weiui/scenarios";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, vi } from "vitest";
import { reactFixtures } from "./fixtures";

// `act` is how this driver waits for React: tell React the environment is one that uses it.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** How the driver mounts a fixture. */
export interface ReactDriverOptions {
  /**
   * Mounts the fixture inside `<StrictMode>`: React then runs every component's body, effect and
   * ref callback twice on mount, so an effect that does not clean up after itself, or a ref
   * callback that is not idempotent, shows in the same scenarios. @default false
   */
  strict?: boolean;
}

export function createReactAdapter(options: ReactDriverOptions = {}): RuntimeAdapter {
  return {
    // The runtime's name, which a scenario may read (`t.runtime`): the same in StrictMode.
    name: "react",
    inspect,
    async mount(fixture, container) {
      const Fixture = reactFixtures[fixture as keyof typeof reactFixtures];
      if (Fixture === undefined) throw new Error(`React has no fixture "${fixture}"`);
      const root = createRoot(container);
      root.render(
        options.strict === true ? (
          <StrictMode>
            <Fixture />
          </StrictMode>
        ) : (
          <Fixture />
        ),
      );
      return () => root.unmount();
    },
    async settle(action) {
      await act(async () => {
        await action();
      });
    },
    // The behavior run installs the test runner's fake timers (`installScenarioClock`); this moves them.
    advance(ms) {
      if (!vi.isFakeTimers())
        throw new Error(
          "advance(ms) needs fake timers: call installScenarioClock() in the test file",
        );
      vi.advanceTimersByTime(ms);
    },
  };
}

export const reactAdapter: RuntimeAdapter = createReactAdapter();

/**
 * Fake timers for every scenario of the run, so a scenario can move the clock with `advance(ms)`:
 * timeouts, intervals and `Date`. They also follow the real clock, so a scenario that never calls
 * `advance` runs as it did with real timers; animation frames and microtasks stay real.
 */
export function installScenarioClock(manual = false): void {
  // In a boundary check (e.g. 199 ms + 1 ms), elapsed CPU time must not also
  // advance the timer. Keep animation frames on the host clock, as Elements does.
  const later = globalThis.setTimeout.bind(globalThis);
  const stop = globalThis.clearTimeout.bind(globalThis);
  const frame = globalThis.requestAnimationFrame;
  const cancel = globalThis.cancelAnimationFrame;
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
      shouldAdvanceTime: !manual,
    });
    if (manual) {
      globalThis.requestAnimationFrame = (callback) =>
        later(() => callback(performance.now()), 16) as unknown as number;
      globalThis.cancelAnimationFrame = (handle) => stop(handle);
    }
  });
  afterEach(() => {
    // jsdom runs animation frames on an interval it starts with the first frame asked for, and
    // starts again only once none is waiting. Started under fake timers, that interval would be
    // dropped with them, a frame left waiting, and no frame would come again for the rest of the
    // file: run what is waiting first, so that frames start afresh.
    for (let round = 0; round < 10 && vi.getTimerCount() > 0; round += 1) vi.runOnlyPendingTimers();
    vi.useRealTimers();
    if (manual) {
      globalThis.requestAnimationFrame = frame;
      globalThis.cancelAnimationFrame = cancel;
    }
  });
}

export function createReactDriver(options: ReactDriverOptions = {}): Driver {
  return createDomDriver(options.strict === true ? createReactAdapter(options) : reactAdapter);
}
