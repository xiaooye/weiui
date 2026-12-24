import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { componentRegistry } from "@weiui/core/registry";
import { specsOfComponent } from "@weiui/core/spec";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { ApiReference } from "../../src/components/docs/ApiReference";
import type { RuntimeBindings } from "../../src/lib/api-reference-types";
import { MEMBER_EXPORTS, referencedNames, writeApiReference } from "../build-api-reference";
import { ReactProps, readDocumentedProps } from "../docs-props";

/**
 * The component pages' props against the code, in both directions. The pages no longer write
 * props: `<ApiReference component="X" />` renders them from Core's specification and the React
 * types. So the check is on what that renders:
 *
 * - every option of the specification that a runtime takes is shown (none goes unmentioned);
 * - every name shown is an option of the specification or a prop of the React types, which the
 *   TypeScript compiler reports independently of the build script (none is shown that does not exist);
 * - no page still carries a props table written by hand.
 */

const PAGES = join(process.cwd(), "src", "app", "(en)");
const INTERNAL = new Set(["id", "component"]);

/** The names a rendered reference lists, by the table they are in. */
function rendered(component: string): Map<string, Set<string>> {
  const html = renderToStaticMarkup(createElement(ApiReference, { component }));
  const groups = new Map<string, Set<string>>();
  for (const match of html.matchAll(/data-api-prop="([^"]+)" data-api-group="([^"]+)"/g)) {
    const group = match[2] ?? "";
    if (!groups.has(group)) groups.set(group, new Set());
    groups.get(group)?.add(match[1] ?? "");
  }
  return groups;
}

/** The options the specification has that a rendered reference does not show. */
export function missingOptions(shown: ReadonlySet<string>, options: Iterable<string>): string[] {
  return [...options].filter((name) => !INTERNAL.has(name) && !shown.has(name));
}

describe("API reference against the code", () => {
  let react: ReactProps;
  let bindings: RuntimeBindings;
  let fallbackDescriptions = 0;

  beforeAll(async () => {
    react = new ReactProps();
    // The pages read the build's data: make it from the code as it is now.
    const data = await writeApiReference();
    bindings = data.bindings;
    fallbackDescriptions = data.fallbackDescriptions;
  }, 120_000);

  it("shows every option of the specification that a runtime takes", () => {
    const missing: string[] = [];
    let checked = 0;
    for (const entry of componentRegistry) {
      if (entry.component === undefined) continue;
      const groups = rendered(entry.name);
      const shown = new Set([...(groups.get("props") ?? []), ...(groups.get("events") ?? [])]);
      const options = specsOfComponent(entry.component).flatMap((spec) =>
        spec.options.map((option) => option.name),
      );
      checked += options.length;
      const usable = new Set([
        ...react.declared(entry.name).map((prop) => prop.name),
        ...Object.values(bindings[entry.name] ?? {})
          .flat()
          .flatMap((part) => [
            ...part.fields.flatMap((field) => [field.name, field.source]),
            ...part.events,
            ...part.slots.map((slot) => slot.name),
          ]),
      ]);
      for (const name of missingOptions(shown, options))
        if (usable.has(name)) missing.push(`${entry.name}.${name}`);
    }
    expect(checked).toBeGreaterThan(500);
    expect(missing, "usable specification options the reference does not show").toEqual([]);
  });

  it("shows no name that is neither a specification option nor a React prop", () => {
    const invented: string[] = [];
    const names = new Set([...componentRegistry.map((entry) => entry.name), ...referencedNames()]);
    let shownCount = 0;
    for (const name of names) {
      const entry = componentRegistry.find((each) => each.name === name);
      const specified = new Set(
        entry?.component === undefined
          ? []
          : specsOfComponent(entry.component).flatMap((spec) =>
              spec.options.map((option) => option.name),
            ),
      );
      for (const [group, shown] of rendered(name)) {
        const owner = group.startsWith("part:")
          ? `${name}${group.slice(5).replace(/^./, (c) => c.toUpperCase())}`
          : group.startsWith("member:")
            ? group.slice(7)
            : name;
        const reactNames = react.of(owner) ?? new Set<string>();
        for (const prop of shown) {
          shownCount++;
          const known =
            (group === "props" || group === "events") && specified.has(prop)
              ? true
              : reactNames.has(prop);
          if (!known) invented.push(`${name} [${group}] ${prop}`);
        }
      }
    }
    expect(shownCount).toBeGreaterThan(600);
    expect(invented, "shown names with no prop behind them").toEqual([]);
  });

  it("describes every export the pages name, and the charts' members", () => {
    for (const name of referencedNames()) expect(() => rendered(name), name).not.toThrow();
    for (const [chart, members] of Object.entries(MEMBER_EXPORTS))
      for (const member of members)
        expect(rendered(chart).has(`member:${member}`), `${chart} shows ${member}`).toBe(true);
  });

  it("leaves no props table written by hand on any component page", () => {
    const written = readDocumentedProps((name) => react.has(name)).map(
      (prop) => `${prop.page} [${prop.where}] ${prop.name}`,
    );
    expect(written, "props tables the reference should render instead").toEqual([]);
  });

  it("puts a reference on every component section of the pages", () => {
    const missing: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full);
        else if (entry === "page.mdx") {
          const text = readFileSync(full, "utf8");
          for (const match of text.matchAll(/<Runtimes name="([^"]+)" \/>/g)) {
            const name = match[1] ?? "";
            if (!text.includes(`<ApiReference component="${name}" />`))
              missing.push(`${full.slice(PAGES.length + 1)}: ${name}`);
          }
        }
      }
    };
    walk(join(PAGES, "docs"));
    expect(missing).toEqual([]);
  });

  it("documents every component of the registry on some page", () => {
    expect(
      componentRegistry
        .map((entry) => entry.name)
        .filter((name) => !referencedNames().includes(name)),
    ).toEqual([]);
  });

  it("finds an option that is not shown, and a table written by hand (the checks are not vacuous)", () => {
    expect(missingOptions(new Set(["open"]), ["id", "open", "defaultOpen"])).toEqual([
      "defaultOpen",
    ]);
    const root = mkdtempSync(join(tmpdir(), "wui-docs-props-"));
    try {
      mkdirSync(join(root, "stack"), { recursive: true });
      writeFileSync(
        join(root, "stack", "page.mdx"),
        [
          "# Stack",
          "",
          "| Prop | Type | Default | Description |",
          "|------|------|---------|-------------|",
          "| direction | `string` | — | real |",
          "| justify | `string` | — | made up |",
          "",
        ].join("\n"),
      );
      const fake = readDocumentedProps((name) => react.has(name), root);
      expect(fake.map((d) => d.name)).toEqual(["direction", "justify"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("counts the descriptions made from a name and a type (JSDoc still to write)", () => {
    console.warn(
      `[api-reference] ${fallbackDescriptions} props have no JSDoc description: the reference shows one made from the name and type`,
    );
    expect(fallbackDescriptions).toBeGreaterThanOrEqual(0);
  });
});
