/* Elements' fixture page: the HTML of Elements' behavior tests, upgraded by the registered elements. */

import { elementsFixtures } from "../../../elements/src/__tests__/fixtures";
import { defineAllAi } from "../../../elements/src/ai/index";
import { defineAll } from "../../../elements/src/index";
import { boot } from "../page/boot";

defineAll();
defineAllAi();

boot(
  {
    name: "elements",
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
    // The elements' mutation observers and update microtasks have run by the next task.
    async settle(action) {
      await action();
      await new Promise<void>((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => resolve();
        channel.port2.postMessage(null);
      });
    },
  },
  Object.keys(elementsFixtures),
);
