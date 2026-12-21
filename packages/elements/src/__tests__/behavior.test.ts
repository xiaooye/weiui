/*
 * The shared behavior scenarios (`@weiui/scenarios`) run in each family's own file
 * (`families/*.test.ts`, `html/*.test.ts`, through `run.ts`). This file checks they all run: every
 * scenario component is an element or HTML, has its file, and has each fixture it mounts.
 */
import { behaviorScenarios } from "@weiui/scenarios";
import { describe, expect, it } from "vitest";
import { elementsFixtures } from "./fixtures";
import { elementOf, OWN, PART_OF, TAGS } from "./run";

declare global {
  interface ImportMeta {
    /** Vite's: the text of the modules a pattern matches, by path. */
    glob(
      pattern: string,
      options: { readonly query: "?raw"; readonly import: "default"; readonly eager: true },
    ): Record<string, string>;
  }
}

/** The text of each family's and each HTML component's test file, by path. */
const files = {
  families: import.meta.glob("./families/**/*.test.ts", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  html: import.meta.glob("./html/*.test.ts", { query: "?raw", import: "default", eager: true }),
  own: import.meta.glob("./*.test.ts", { query: "?raw", import: "default", eager: true }),
};

/** What each test file of `files[dir]` runs, by the call it makes: `familyTests("Accordion")`. */
const runIn = (dir: keyof typeof files, call: string): string[] =>
  Object.values(files[dir]).flatMap((text) =>
    [...text.matchAll(new RegExp(`${call}\\("(\\w+)"\\)`, "g"))].map((found) => found[1] as string),
  );

const named = [...new Set(behaviorScenarios.map(({ component }) => component))];

describe("behavior scenarios: wiring", () => {
  it("every scenario component is an element or HTML, and every element is in a scenario", () => {
    const elements = named.map(elementOf);
    expect(elements.filter((name) => name !== null && !(name in TAGS))).toEqual([]);
    const covered = new Set([...elements, ...Object.keys(PART_OF)]);
    expect(Object.keys(TAGS).filter((name) => !covered.has(name))).toEqual([]);
  });

  it("every element has its file, and every component written as HTML its own", () => {
    expect(runIn("families", "familyTests").sort()).toEqual(
      Object.keys(TAGS)
        .filter((name) => !OWN.includes(name))
        .sort(),
    );
    expect(runIn("own", "ownTests").sort()).toEqual([...OWN].sort());
    expect(runIn("html", "htmlTests").sort()).toEqual(
      named.filter((name) => elementOf(name) === null).sort(),
    );
  });

  it("Elements has each fixture the scenarios mount", () => {
    const mounted = new Set(
      behaviorScenarios.flatMap(({ scenarios }) => scenarios.map((each) => each.fixture)),
    );
    expect([...mounted].filter((name) => !(name in elementsFixtures))).toEqual([]);
  });
});
