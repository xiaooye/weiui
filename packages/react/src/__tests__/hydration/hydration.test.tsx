/*
 * Hydration (F-4): every behavior fixture is rendered as a server renders it — `renderToString`,
 * with the browser's globals out of reach — put in the page, and hydrated with `hydrateRoot`.
 * Nothing may be recovered from (`onRecoverableError`) and nothing printed (`console.error`).
 * Then each component's first scenario runs on what was hydrated: the markup the server sent
 * answers the keyboard and the pointer as a client render does. What is covered is derived, not
 * listed: the components `@weiui/core/registry` says React has, against the scenarios' fixtures.
 */
import {
  behaviorScenarios,
  createDomDriver,
  type RuntimeAdapter,
  requiredFixtures,
  type Scenario,
  tagScenario,
} from "@weiui/scenarios";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { listComponentsForFramework } from "../../../../core/src/registry";
import { installScenarioClock, reactAdapter } from "../behavior/driver";
import { reactFixtures } from "../behavior/fixtures";
import { asServer, hydrationExclusions } from "./server";

/** What went wrong while the fixture last mounted: the server render, then the hydration. */
let problems: string[] = [];
let printed: MockInstance<typeof console.error>;

const hydratingAdapter: RuntimeAdapter = {
  ...reactAdapter,
  async mount(fixture, container) {
    const Fixture = reactFixtures[fixture as keyof typeof reactFixtures];
    if (Fixture === undefined) throw new Error(`React has no fixture "${fixture}"`);
    try {
      container.innerHTML = asServer(() => renderToString(<Fixture />));
    } catch (error) {
      problems.push(`server render threw: ${String(error)}`);
    }
    const root = hydrateRoot(container, <Fixture />, {
      onRecoverableError(error) {
        problems.push(`recoverable: ${String(error)}`);
      },
    });
    return () => root.unmount();
  },
};

const driver = createDomDriver(hydratingAdapter);
installScenarioClock(true);
beforeEach(() => {
  problems = [];
  printed = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  await driver.cleanup();
  printed.mockRestore();
});

/** Everything said while hydrating and running: React's recoveries and console errors. */
const said = () => [
  ...problems,
  ...printed.mock.calls.map((args) => args.map(String).join(" ").slice(0, 300)),
];

/** Each fixture, with the first scenario that mounts it: the one that runs on its hydrated markup. */
const firstScenarios = new Map<string, { component: string; scenario: Scenario }>();
for (const { component, scenarios } of behaviorScenarios)
  for (const scenario of scenarios)
    if (!firstScenarios.has(scenario.fixture))
      firstScenarios.set(scenario.fixture, { component, scenario });

describe("hydration: every fixture, then the first scenario that mounts it, on what was hydrated", () => {
  for (const fixture of requiredFixtures()) {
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
  it("every component React has is hydrated by a fixture, or excluded with its reason", () => {
    const covered = new Set(behaviorScenarios.map(({ component }) => component.toLowerCase()));
    const left = listComponentsForFramework("react")
      .map(({ name }) => name)
      .filter((name) => !covered.has(name.toLowerCase()));
    expect(left.sort()).toEqual(Object.keys(hydrationExclusions).sort());
  });
});
