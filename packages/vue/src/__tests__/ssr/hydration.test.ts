/*
 * Hydration (F-4), as React's and Svelte's: every behavior fixture, and the showcase of every
 * component, is rendered as a server renders it — `renderToString`, with the browser's globals out
 * of reach — put in the page with what it teleports, and hydrated with `createSSRApp`. Vue may
 * warn of nothing (a mismatch is a warning, then an error). Then each component's first scenario
 * runs on what was hydrated. What is covered is derived: the components `@weiui/core/registry`
 * says Vue has, against the scenarios' fixtures.
 */
import { configureDiagnostics } from "@weiui/core";
import {
  behaviorScenarios,
  createDomDriver,
  type FixtureName,
  type RuntimeAdapter,
  requiredFixtures,
  type Scenario,
  tagScenario,
} from "@weiui/scenarios";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { type Component, createSSRApp } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";
import { listComponentsForFramework } from "../../../../core/src/registry";
import { vueFixtures } from "../behavior/fixtures";
import { installScenarioClock, vueAdapter } from "../behavior/run";
import { asServer, hydrationExclusions } from "./server";
import { showcase } from "./showcase";

/** What went wrong while the fixture last mounted: the server render, then the hydration. */
let problems: string[] = [];
let warned: MockInstance<typeof console.warn>;
let printed: MockInstance<typeof console.error>;

/**
 * Renders `component` on the server, puts the markup in `container` and what it teleports in
 * each target (the page's, or one the markup itself holds), and hydrates it. Returns the unmount,
 * which also takes the teleported markup away.
 */
async function hydrate(component: Component, container: HTMLElement) {
  const context: SSRContext = {};
  try {
    container.innerHTML = await asServer(() => renderToString(createSSRApp(component), context));
  } catch (error) {
    problems.push(`server render threw: ${String(error)}`);
  }
  const placed: ChildNode[] = [];
  for (const [selector, html] of Object.entries(context.teleports ?? {})) {
    const target = document.querySelector(selector);
    if (target === null) {
      problems.push(`teleport target "${selector}" is not on the page`);
      continue;
    }
    const template = document.createElement("template");
    template.innerHTML = html;
    placed.push(...Array.from(template.content.childNodes));
    target.append(template.content);
  }
  const app = createSSRApp(component);
  app.config.warnHandler = (message) => {
    problems.push(`warning: ${message}`);
  };
  app.mount(container);
  return () => {
    app.unmount();
    for (const node of placed) node.remove();
  };
}

const hydratingAdapter: RuntimeAdapter = {
  ...vueAdapter,
  async mount(fixture, container) {
    const component = vueFixtures[fixture as FixtureName];
    if (component === undefined) throw new Error(`Vue has no fixture "${fixture}"`);
    return hydrate(component, container);
  },
};

// Some fixtures are wrong on purpose (a citation that names no source): what the development
// diagnostics then say is no hydration problem, and the diagnostics' own tests hear it.
configureDiagnostics({ silence: true });
const driver = createDomDriver(hydratingAdapter);
installScenarioClock();
beforeEach(() => {
  problems = [];
  warned = vi.spyOn(console, "warn").mockImplementation(() => {});
  printed = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  await driver.cleanup();
  warned.mockRestore();
  printed.mockRestore();
});

/** Everything said while hydrating and running: Vue's warnings and the console's. */
const said = () => [
  ...problems.map((each) => each.slice(0, 300)),
  ...[...warned.mock.calls, ...printed.mock.calls].map((args) =>
    args.map(String).join(" ").slice(0, 300),
  ),
];

describe("hydration: the showcase of every component, open and chosen", () => {
  it("hydrates without a mismatch, and keeps the server's markup", async () => {
    const container = document.createElement("div");
    const overlays = document.createElement("div");
    overlays.id = "overlays";
    document.body.append(container, overlays);
    const unmount = await hydrate(showcase, container);
    await Promise.resolve();
    expect(said()).toEqual([]);
    // Hydrated, not rendered anew: the markup the server sent is the markup in the page.
    expect(
      container.querySelector('[data-wui-component="select"] [data-part="trigger"]')?.textContent,
    ).toBe("Banana");
    expect(document.querySelector('[role="dialog"][aria-modal="true"]')).not.toBeNull();
    unmount();
    container.remove();
    overlays.remove();
  });
});

/** Each fixture, with the first scenario that mounts it: the one that runs on its hydrated markup. */
const firstScenarios = new Map<string, { component: string; scenario: Scenario }>();
for (const { component, scenarios } of behaviorScenarios)
  for (const scenario of scenarios)
    if (!firstScenarios.has(scenario.fixture))
      firstScenarios.set(scenario.fixture, { component, scenario });

describe("hydration: every fixture, then the first scenario that mounts it, on what was hydrated", () => {
  for (const fixture of requiredFixtures().filter((name) => name in vueFixtures)) {
    const first = firstScenarios.get(fixture);
    it(
      first === undefined
        ? `"${fixture}" (no scenario mounts it)`
        : `"${fixture}": ${first.component}: ${first.scenario.title}`,
      async ({ task }) => {
        let failure: unknown;
        try {
          if (first === undefined) await driver.mount(fixture);
          else {
            tagScenario(task, `${first.component}/${first.scenario.id}`);
            await first.scenario.run(driver);
          }
        } catch (error) {
          failure = error;
        }
        // What hydrating said first: a scenario that fails after a mismatch fails because of it.
        expect(said()).toEqual([]);
        if (failure !== undefined) throw failure;
      },
    );
  }
});

describe("hydration: coverage", () => {
  it("every component Vue has is hydrated by a fixture, or excluded with its reason", () => {
    const covered = new Set(
      behaviorScenarios
        .filter(({ scenarios }) => scenarios.some((each) => each.fixture in vueFixtures))
        .map(({ component }) => component.toLowerCase()),
    );
    const left = listComponentsForFramework("vue")
      .map(({ name }) => name)
      .filter((name) => !covered.has(name.toLowerCase()));
    expect(left.sort()).toEqual(Object.keys(hydrationExclusions).sort());
  });
});
