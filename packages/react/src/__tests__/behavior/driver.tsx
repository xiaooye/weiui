/*
 * React's driver for the behavior scenarios: it mounts a fixture with a root of its own and lets
 * every user action settle inside `act`, so state updates and effects (focus moves) have run
 * before a scenario looks.
 */
import { createDomDriver, type Driver, type RuntimeAdapter } from "@weiui/scenarios";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { reactFixtures } from "./fixtures";

// `act` is how this driver waits for React: tell React the environment is one that uses it.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export const reactAdapter: RuntimeAdapter = {
  name: "react",
  async mount(fixture, container) {
    const Fixture = reactFixtures[fixture as keyof typeof reactFixtures];
    if (Fixture === undefined) throw new Error(`React has no fixture "${fixture}"`);
    const root = createRoot(container);
    root.render(<Fixture />);
    return () => root.unmount();
  },
  async settle(action) {
    await act(async () => {
      await action();
    });
  },
};

export function createReactDriver(): Driver {
  return createDomDriver(reactAdapter);
}
