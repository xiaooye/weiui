/*
 * Hydration (F-4), Svelte's way: every behavior fixture is rendered as a server renders it — with
 * `svelte/server`, in plain Node, by this project's `globalSetup` (`server-render.ts`) — put in the
 * page, and hydrated with `hydrate`. Nothing may be warned of or printed (`console.warn`,
 * `console.error`: Svelte's `hydration_mismatch`, `hydration_attribute_changed`,
 * `hydration_html_changed` are warnings, after which it renders the fixture afresh). Then each
 * component's first scenario runs on what was hydrated. What is covered is derived, not listed:
 * the components `@weiui/core/registry` says Svelte has, against the scenarios' fixtures.
 */

import { resetDiagnostics } from "@weiui/core";
import {
  behaviorScenarios,
  createDomDriver,
  type RuntimeAdapter,
  type Scenario,
  tagScenario,
} from "@weiui/scenarios";
import { type Component, flushSync, hydrate, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, inject, it, type MockInstance, vi } from "vitest";
import { listComponentsForFramework } from "../../../../core/src/registry";
import { svelteAdapter } from "../behavior/driver.ts";
import { svelteFixtures } from "../behavior/fixtures.ts";

/**
 * The components Svelte has (`@weiui/core/registry`) that no behavior scenario mounts, so no
 * fixture hydrates them here, each with why.
 */
const hydrationExclusions: Record<string, string> = {
  AppShell: "no behavior scenario or fixture renders it",
  AppShellNotice: "no behavior scenario or fixture renders it",
  Avatar: "no behavior scenario or fixture renders it",
  AvatarGroup: "no behavior scenario or fixture renders it",
  Form: "no behavior scenario of its own (the scenarios' form harness is a plain <form>)",
  GridItem: "a part of Grid, with no scenario of its own: hydrated inside Grid's fixture",
  Image: "no behavior scenario or fixture renders it",
  List: "no behavior scenario or fixture renders it",
  ListGroup: "no behavior scenario or fixture renders it",
  ListItem: "no behavior scenario or fixture renders it",
  Prose: "no behavior scenario or fixture renders it",
  ScrollArea: "no behavior scenario or fixture renders it",
  StackItem: "a part of Stack, with no scenario of its own: hydrated inside Stack's fixture",
  SidebarSubMenu:
    "a part of Sidebar, with no scenario of its own: hydrated inside Sidebar's fixture",
  Toaster: "the region Toast's fixture renders, with no scenario of its own: hydrated there",
  TooltipProvider: "no behavior scenario or fixture renders it",
  VirtualList: "no behavior scenario or fixture renders it",
};

/**
 * Fixtures that misuse a component on purpose, for a scenario that shows what it does then, by
 * name, with the WeiUI diagnostic that misuse raises (on a client mount as on this one). That one
 * is expected; each must still be raised, or the entry comes out.
 */
const deliberateDiagnostics: Record<string, { code: string; why: string }> = {
  "ai-citations": {
    code: "WUI207",
    why: 'a marker cites the source "gone", which the message lacks: it renders as text',
  },
  "ai-confirmation-destructive": {
    code: "WUI205",
    why: "a destructive confirmation asked to focus Approve first: Deny is focused instead",
  },
};

const served = inject("svelteServerRender");

/** What went wrong while the fixture last mounted: the server render, then the hydration. */
let problems: string[] = [];
let warned: MockInstance<typeof console.warn>;
let printed: MockInstance<typeof console.error>;

const hydratingAdapter: RuntimeAdapter = {
  ...svelteAdapter,
  async mount(fixture, container) {
    const found = svelteFixtures[fixture as keyof typeof svelteFixtures];
    if (found === undefined) throw new Error(`Svelte has no fixture "${fixture}"`);
    const [load, props = {}] = found;
    const Fixture = (await load()).default as Component<Record<string, unknown>>;
    const sent = served[fixture];
    if (sent === undefined) problems.push("the server rendered nothing for it");
    else {
      problems.push(...sent.said.map((words) => `server said: ${words}`));
      if ("error" in sent) problems.push(`server render threw: ${sent.error.slice(0, 600)}`);
      else container.innerHTML = sent.html;
    }
    // Not recovered from: a mismatch Svelte would mend by rendering afresh — at times without a
    // word (no start marker found) — throws `hydration_failed` instead.
    const app = hydrate(Fixture, { target: container, props, recover: false });
    flushSync();
    return () => unmount(app);
  },
};

const driver = createDomDriver(hydratingAdapter);
beforeEach(() => {
  problems = [];
  // Each fixture's diagnostics are its own: one raised by an earlier fixture is raised again.
  resetDiagnostics();
  // As the behavior scenarios run: fake timeouts, intervals and `Date`, following the real clock.
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
    shouldAdvanceTime: true,
  });
  warned = vi.spyOn(console, "warn").mockImplementation(() => {});
  printed = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  await driver.cleanup();
  for (let round = 0; round < 10 && vi.getTimerCount() > 0; round += 1) vi.runOnlyPendingTimers();
  vi.useRealTimers();
  warned.mockRestore();
  printed.mockRestore();
  document.body.replaceChildren();
});

/** Everything said while hydrating and running: the server's failure, the console's words. */
const said = () => [
  ...problems,
  ...[...warned.mock.calls, ...printed.mock.calls].map((args) =>
    args.map(String).join(" ").slice(0, 300),
  ),
];

/** Each fixture, with the first scenario that mounts it: the one that runs on its hydrated markup. */
const firstScenarios = new Map<string, { component: string; scenario: Scenario }>();
for (const { component, scenarios } of behaviorScenarios)
  for (const scenario of scenarios)
    if (!firstScenarios.has(scenario.fixture))
      firstScenarios.set(scenario.fixture, { component, scenario });

describe("hydration: every fixture, then the first scenario that mounts it, on what was hydrated", () => {
  for (const fixture of Object.keys(svelteFixtures)) {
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
        const deliberate = deliberateDiagnostics[fixture];
        const mark = deliberate && `[WeiUI ${deliberate.code}]`;
        const words = said();
        if (mark !== undefined)
          expect(
            words.some((each) => each.includes(mark)),
            `${fixture} raises ${mark}`,
          ).toBe(true);
        // What hydrating said first: a scenario that fails after a mismatch fails because of it.
        expect(words.filter((each) => mark === undefined || !each.includes(mark))).toEqual([]);
        if (failure !== undefined) throw failure;
      },
    );
  }
});

describe("hydration: coverage", () => {
  it("the server rendered every fixture, and nothing else", () => {
    expect(Object.keys(served).sort()).toEqual(Object.keys(svelteFixtures).sort());
  });

  it("every component Svelte has is hydrated by a fixture, or excluded with its reason", () => {
    const covered = new Set(
      behaviorScenarios
        .filter(({ scenarios }) => scenarios.some((each) => each.fixture in svelteFixtures))
        .map(({ component }) => component.toLowerCase()),
    );
    const left = listComponentsForFramework("svelte")
      .map(({ name }) => name)
      .filter((name) => !covered.has(name.toLowerCase()));
    expect(left.sort()).toEqual(Object.keys(hydrationExclusions).sort());
  });
});
