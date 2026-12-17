/*
 * Svelte's driver for the behavior scenarios: it mounts a fixture with `mount`, and lets every user
 * action settle with `flushSync()` and `tick()`, so that state updates and effects (focus moves)
 * have run before a scenario looks.
 */
import { createDomDriver, type Driver, type RuntimeAdapter } from "@weiui/scenarios";
import { type Component, flushSync, mount, tick, unmount } from "svelte";
import { svelteFixtures } from "./fixtures.ts";

export const svelteAdapter: RuntimeAdapter = {
  name: "svelte",
  async mount(fixture, container) {
    const found = svelteFixtures[fixture as keyof typeof svelteFixtures];
    if (found === undefined) throw new Error(`Svelte has no fixture "${fixture}"`);
    const [Fixture, props = {}] = found;
    const app = mount(Fixture as Component<Record<string, unknown>>, { target: container, props });
    flushSync();
    return () => unmount(app);
  },
  async settle(action) {
    await action();
    flushSync();
    await tick();
  },
};

export function createSvelteDriver(): Driver {
  return createDomDriver(svelteAdapter);
}
