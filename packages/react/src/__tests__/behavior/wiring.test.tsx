import { componentSpecs } from "@weiui/core/spec";
import { requiredFixtures, scenarioCases, scenarioIds } from "@weiui/scenarios";
import { describe, expect, it } from "vitest";
import { reactFixtures } from "./fixtures";
import { knownFailures, withoutController } from "./run";

declare global {
  interface ImportMeta {
    /** Vite's: the modules a pattern matches, by path, not loaded. */
    glob(pattern: string): Record<string, () => Promise<unknown>>;
  }
}

/** The per-component scenario files, by component. */
const files = Object.keys(import.meta.glob("./components/*.test.tsx")).map((path) =>
  path.replace(/^\.\/components\/(.*)\.test\.tsx$/, "$1"),
);

describe("behavior scenarios: wiring", () => {
  it("every component with scenarios has its own test file, and every file a component", () => {
    const components = [...new Set(scenarioCases(knownFailures).map((each) => each.component))];
    expect([...files].sort()).toEqual([...components].sort());
  });

  it("React provides every fixture the scenarios mount", () => {
    expect(requiredFixtures().filter((name) => reactFixtures[name] === undefined)).toEqual([]);
  });

  it("the specification records exactly the scenarios each component has", () => {
    const recorded = Object.fromEntries(
      componentSpecs
        .filter((spec) => spec.facts.scenarios !== undefined)
        .map((spec) => [spec.name, spec.facts.scenarios]),
    );
    // A component with no Core controller has no entry in the specification to record its
    // scenarios in: exactly those listed here; every other one records exactly its own.
    const specified = new Set(componentSpecs.map((spec) => spec.name));
    const ids = scenarioIds();
    expect(Object.keys(ids).filter((name) => !specified.has(name))).toEqual(withoutController);
    expect(recorded).toEqual(
      Object.fromEntries(Object.entries(ids).filter(([name]) => specified.has(name))),
    );
  });
});
