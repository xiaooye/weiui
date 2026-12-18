/* React's fixture page: the fixtures of React's behavior tests, each in a root of its own. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { reactFixtures } from "../../../react/src/__tests__/behavior/fixtures";
import { boot } from "../page/boot";
import { integrationCases } from "../page/integrations";
import { integrationFixtures } from "./react-integrations";

/** Resolves once nothing under `root` has changed for 20 frames in a row. */
function still(root: Element): Promise<void> {
  return new Promise((done) => {
    let quiet = 0;
    const observer = new MutationObserver(() => {
      quiet = 0;
    });
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    const frame = () => {
      quiet += 1;
      if (quiet < 20) requestAnimationFrame(frame);
      else {
        observer.disconnect();
        done();
      }
    };
    requestAnimationFrame(frame);
  });
}

/** React's fixtures: those of its behavior tests, and its three integrations' pages. */
const fixtures = { ...reactFixtures, ...integrationFixtures };

boot(
  {
    name: "react",
    async mount(fixture, container) {
      const Fixture = fixtures[fixture as keyof typeof fixtures];
      if (Fixture === undefined) throw new Error(`React has no fixture "${fixture}"`);
      const root = createRoot(container);
      flushSync(() => root.render(<Fixture />));
      // A chart draws itself in over a second from script, which no CSS animation shows: the
      // page is ready once nothing in it has changed for a while.
      if (fixture in integrationFixtures) await still(container);
      return () => root.unmount();
    },
    // A real event's updates are rendered as it ends: the driver waits a frame after it too.
    async settle(action) {
      await action();
    },
  },
  Object.keys(fixtures),
  integrationCases(),
);
