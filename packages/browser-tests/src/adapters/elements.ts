/* Elements' fixture page: the HTML of Elements' behavior tests, upgraded by the registered elements. */
import { elementsFixtures } from "../../../elements/src/__tests__/fixtures";
import { defineAll } from "../../../elements/src/index";
import { boot } from "../page/boot";

defineAll();

boot(
  {
    name: "elements",
    async mount(fixture, container) {
      const found = elementsFixtures[fixture as keyof typeof elementsFixtures];
      if (found === undefined) throw new Error(`Elements has no fixture "${fixture}"`);
      container.innerHTML = found.html;
      const unwire = found.wire?.(container);
      return () => {
        unwire?.();
        container.replaceChildren();
      };
    },
    // The elements' mutation observers and update microtasks have run by the next task.
    async settle(action) {
      await action();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    },
  },
  Object.keys(elementsFixtures),
);
