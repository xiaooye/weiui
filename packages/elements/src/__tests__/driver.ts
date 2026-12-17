/*
 * Elements' driver for the behavior scenarios: a fixture is HTML set into the container, where
 * the registered elements upgrade it in place; an action has settled once the microtasks it set
 * off — the elements' mutation observers among them — have run.
 */
import { createDomDriver, type Driver, type RuntimeAdapter } from "@weiui/scenarios";
import { elementsFixtures } from "./fixtures";

const microtasks = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export const elementsAdapter: RuntimeAdapter = {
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
  async settle(action) {
    await action();
    await microtasks();
  },
};

export function createElementsDriver(): Driver {
  return createDomDriver(elementsAdapter);
}
