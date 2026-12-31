/*
 * That the shared scenarios are all run: every fixture provided, every component's scenarios in a
 * test file of its own, and the specification recording exactly the scenarios there are.
 */
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { componentSpecs } from "@weiui/core/spec";
import { requiredFixtures, scenarioIds } from "@weiui/scenarios";
import { describe, expect, it } from "vitest";
import { svelteFixtures } from "./fixtures.ts";
import { svelteCases } from "./scenarios.ts";

/**
 * Components with scenarios but no Core controller, so no entry in the specification to record
 * them in: their markup is the runtime's own. As React's and Vue's behavior tests have it.
 */
const withoutController = [
  "AppBar",
  "AspectRatio",
  "Badge",
  "BottomNav",
  "Breadcrumb",
  "Button",
  "ButtonGroup",
  "Card",
  "Chip",
  "Code",
  "Collapse",
  "Container",
  "Divider",
  "EmptyState",
  "Grid",
  "Heading",
  "HeroCard",
  "IconTile",
  "Kbd",
  "Label",
  "Link",
  "List",
  "PlayingMark",
  "Portal",
  "PosterCard",
  "ProgressBar",
  "SearchInput",
  "Skeleton",
  "Spacer",
  "Spinner",
  "Stack",
  "Text",
  "Timeline",
  "VisuallyHidden",
];

describe("behavior scenarios: wiring", () => {
  it("Svelte provides every fixture the scenarios mount", () => {
    expect(requiredFixtures().filter((name) => !(name in svelteFixtures))).toEqual([]);
  });

  it("every component with scenarios has its test file, and no other component has one", () => {
    // This file's own folder, as the test runner knows it (in jsdom `import.meta.url` is no file).
    const here = dirname(expect.getState().testPath ?? "");
    const files = readdirSync(join(here, "components"))
      .filter((file) => file.endsWith(".test.ts"))
      .map((file) => file.slice(0, -".test.ts".length));
    const components = [...new Set(svelteCases().map((each) => each.component))];
    expect(files.sort()).toEqual(components.sort());
  });

  it("the specification records exactly the scenarios each component has", () => {
    const recorded = Object.fromEntries(
      componentSpecs
        .filter((spec) => spec.facts.scenarios !== undefined)
        .map((spec) => [spec.name, spec.facts.scenarios]),
    );
    const specified = new Set(componentSpecs.map((spec) => spec.name));
    const ids = scenarioIds();
    expect(Object.keys(ids).filter((name) => !specified.has(name))).toEqual(withoutController);
    expect(recorded).toEqual(
      Object.fromEntries(Object.entries(ids).filter(([name]) => specified.has(name))),
    );
  });
});
