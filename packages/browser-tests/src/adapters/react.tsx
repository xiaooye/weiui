/* React's fixture page: the fixtures of React's behavior tests, each in a root of its own. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { reactFixtures } from "../../../react/src/__tests__/behavior/fixtures";
import { boot } from "../page/boot";

boot(
  {
    name: "react",
    async mount(fixture, container) {
      const Fixture = reactFixtures[fixture as keyof typeof reactFixtures];
      if (Fixture === undefined) throw new Error(`React has no fixture "${fixture}"`);
      const root = createRoot(container);
      flushSync(() => root.render(<Fixture />));
      return () => root.unmount();
    },
    // A real event's updates are rendered as it ends: the driver waits a frame after it too.
    async settle(action) {
      await action();
    },
  },
  Object.keys(reactFixtures),
);
