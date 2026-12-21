/* Svelte's fixture page: the fixtures of Svelte's behavior tests, mounted with their props. */
import { type Component, flushSync, mount, tick, unmount } from "svelte";
import { svelteFixtures } from "../../../svelte/src/__tests__/behavior/fixtures";
import { boot } from "../page/boot";

boot(
  {
    name: "svelte",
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
    },
  },
  Object.entries(svelteFixtures)
    .filter(([, fixture]) => fixture !== undefined)
    .map(([name]) => name),
);
