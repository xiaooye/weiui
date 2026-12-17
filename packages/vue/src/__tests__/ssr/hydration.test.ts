import { afterEach, describe, expect, it, vi } from "vitest";
import { type Component, createSSRApp, nextTick } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";
import { vueFixtures } from "../behavior/fixtures";
import { showcase } from "./showcase";

/**
 * Renders `component` as a server would, puts the markup in the page — what is teleported in the
 * page's own container for it, `#overlays`, as Vue asks of a page rendered on a server — and
 * hydrates it. Returns every warning and error Vue printed.
 */
async function hydrate(component: Component) {
  const context: SSRContext = {};
  const html = await renderToString(createSSRApp(component), context);
  const container = document.createElement("div");
  container.innerHTML = html;
  const overlays = document.createElement("div");
  overlays.id = "overlays";
  overlays.innerHTML = context.teleports?.["#overlays"] ?? "";
  document.body.append(container, overlays);

  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const app = createSSRApp(component);
  app.mount(container);
  await nextTick();
  const said = [...warn.mock.calls, ...error.mock.calls].map((args) => args.join(" "));
  warn.mockRestore();
  error.mockRestore();
  return { app, container, said };
}

describe("hydration", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("hydrates every component, open and chosen, without a mismatch", async () => {
    const { app, container, said } = await hydrate(showcase);
    expect(said).toEqual([]);
    // Hydrated, not rendered anew: the markup the server sent is the markup in the page.
    expect(
      container.querySelector('[data-wui-component="select"] [data-part="trigger"]')?.textContent,
    ).toBe("Banana");
    expect(document.querySelector('[role="dialog"][aria-modal="true"]')).not.toBeNull();
    app.unmount();
  });

  for (const [name, fixture] of Object.entries(vueFixtures))
    it(`hydrates the "${name}" fixture without a mismatch`, async () => {
      const { app, said } = await hydrate(fixture);
      expect(said).toEqual([]);
      app.unmount();
    });
});
