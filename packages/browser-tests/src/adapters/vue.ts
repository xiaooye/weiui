/* Vue's fixture page: the fixtures of Vue's behavior tests, each an app of its own. */
import { createApp, nextTick } from "vue";
import { vueFixtures } from "../../../vue/src/__tests__/behavior/fixtures";
import { boot } from "../page/boot";

boot(
  {
    name: "vue",
    async mount(fixture, container) {
      const component = vueFixtures[fixture as keyof typeof vueFixtures];
      if (component === undefined) throw new Error(`Vue has no fixture "${fixture}"`);
      const app = createApp(component);
      app.mount(container);
      return () => app.unmount();
    },
    async settle(action) {
      await action();
      await nextTick();
    },
  },
  Object.keys(vueFixtures),
);
