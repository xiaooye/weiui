/*
 * Svelte's driver for the behavior scenarios: it mounts a fixture with `mount`, and lets every user
 * action settle with `flushSync()` and `tick()`, so that state updates and effects (focus moves)
 * have run before a scenario looks. The clock is a fake one the scenarios move (`advance`).
 */
import { inspect } from "@weiui/core/inspect";
import { createDomDriver, type Driver, type RuntimeAdapter } from "@weiui/scenarios";
import { type Component, flushSync, mount, tick, unmount } from "svelte";
import { vi } from "vitest";
import { svelteFixtures } from "./fixtures.ts";

export const svelteAdapter: RuntimeAdapter = {
  name: "svelte",
  inspect,
  async mount(fixture, container) {
    const found = svelteFixtures[fixture as keyof typeof svelteFixtures];
    if (found === undefined) throw new Error(`Svelte has no fixture "${fixture}"`);
    const [load, props = {}] = found;
    const Fixture = (await load()).default as Component<Record<string, unknown>>;
    const app = mount(Fixture, { target: container, props });
    flushSync();
    return () => unmount(app);
  },
  async settle(action) {
    await action();
    flushSync();
    await tick();
    // The fake clock moves on with the real one only between macrotasks: move it by hand.
    vi.setSystemTime(Date.now() + 1);
  },
  async advance(ms) {
    vi.advanceTimersByTime(ms);
    flushSync();
    await tick();
  },
};

export function createSvelteDriver(): Driver {
  return createDomDriver(svelteAdapter);
}
