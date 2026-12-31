import { describe, expect, it } from "vitest";
import { grid } from "../blueprint/components/grid";
import { gridItem } from "../blueprint/components/grid-item";
import { spacingSteps } from "../blueprint/components/shared";
import { stack } from "../blueprint/components/stack";
import { stackItem } from "../blueprint/components/stack-item";
import { core, eq, prop } from "../blueprint/format";

/*
 * The layout components' props are CSS's own properties, each written as a `data-*` attribute that
 * `@weiui/css` selects. This holds the three places that name a value to one another: the
 * blueprint's list, the spacing tokens, and a rule in the stylesheet for every value — under the
 * runtimes' `data-*` attribute and under an element's own attribute (`@weiui/elements`, before it
 * is defined).
 */

// Core declares no Node types: the file system comes in untyped, as the test runner has it.
const { readFileSync } = (await import("node:fs" as string)) as {
  readFileSync(path: URL, encoding: "utf8"): string;
};
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const stylesheet = read("../../../css/src/utilities/layout.css")
  .replace(/\s+/g, " ")
  // The formatter breaks a long selector list over lines.
  .replace(/\( /g, "(")
  .replace(/ \)/g, ")");
const spacingTokens = JSON.parse(read("../../../tokens/src/primitives/spacing.json")) as {
  spacing: Record<string, unknown>;
};

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
/** A token's custom property, escaped as CSS needs it (`--wui-spacing-0\.5`). */
const spacing = (step: number) => `var(--wui-spacing-${String(step).replace(".", "\\.")})`;

/** The CSS property each prop is, and the value it writes for one of the prop's values. */
const PROPERTIES: Record<string, [property: string, write?: (value: string | number) => string]> = {
  direction: ["flex-direction"],
  wrap: ["flex-wrap"],
  gap: ["gap", (step) => spacing(Number(step))],
  rowGap: ["row-gap", (step) => spacing(Number(step))],
  columnGap: ["column-gap", (step) => spacing(Number(step))],
  justifyContent: ["justify-content"],
  alignItems: ["align-items"],
  alignContent: ["align-content"],
  basis: ["flex-basis", (value) => (typeof value === "number" ? spacing(value) : value)],
  alignSelf: ["align-self"],
  autoFlow: ["grid-auto-flow"],
  justifyItems: ["justify-items"],
  justifySelf: ["justify-self"],
};

const LAYOUT = [
  { blueprint: stack, part: "Stack", className: "wui-stack", tag: "wui-stack" },
  { blueprint: stackItem, part: "StackItem", className: "wui-stack__item", tag: "wui-stack-item" },
  { blueprint: grid, part: "Grid", className: "wui-grid", tag: "wui-grid" },
  { blueprint: gridItem, part: "GridItem", className: "wui-grid__item", tag: "wui-grid-item" },
] as const;

describe("layout props", () => {
  it("offer the spacing scale's steps, every one and no other", () => {
    // A JSON object lists its integer keys first: compared as numbers, in order.
    const tokens = Object.keys(spacingTokens.spacing).map(Number);
    expect([...spacingSteps]).toEqual(tokens.sort((a, b) => a - b));
  });

  for (const { blueprint, part, className, tag } of LAYOUT) {
    const spec = blueprint.parts[part];
    if (!spec) throw new Error(`no blueprint part ${part}`);
    for (const [name, declared] of Object.entries(spec.props ?? {})) {
      const type = declared.type;
      if (typeof type !== "object" || !("oneOf" in type)) continue;
      if (name === "tone") {
        it(`${part}'s tone is the theme of what it holds, a class of its own`, () => {
          expect(type.oneOf).toEqual(["dark"]);
          expect(spec.class).toContainEqual({ class: "dark", when: eq(prop("tone"), "dark") });
        });
        continue;
      }
      const [property, write = String] = PROPERTIES[name] ?? [];
      it(`${part}'s ${name} is CSS ${property}, written as data-${kebab(name)}`, () => {
        expect(property, `the CSS property of ${part}'s ${name}`).toBeDefined();
        expect(declared.description).toContain(`\`${property}\``);
        expect(spec.attrs?.[`data-${kebab(name)}`]).toEqual(prop(name));
      });
      it(`${part}'s ${name} has a rule for each of its values`, () => {
        const missing = type.oneOf.filter((value) => {
          // The default needs none: the component's own rule is that value.
          if (value === declared.default) return false;
          const attribute = kebab(name);
          const rule = `.${className}[data-${attribute}="${value}"], ${tag}[${attribute}="${value}"] { ${property}: ${write(value)}; }`;
          return !stylesheet.includes(rule);
        });
        expect(missing).toEqual([]);
      });
    }
  }

  it("Grid writes what CSS writes freely, and its padding, as an inline style of that one property, through Core", () => {
    expect(grid.parts.Grid?.style).toEqual({
      "grid-template-columns": core(
        "atTracks",
        prop("at"),
        "columns",
        prop("templateColumns"),
        prop("columns"),
      ),
      "grid-template-rows": core(
        "atTracks",
        prop("at"),
        "rows",
        prop("templateRows"),
        prop("rows"),
      ),
      "grid-template-areas": core("cssValue", prop("templateAreas")),
      "grid-auto-columns": core("cssValue", prop("autoColumns")),
      "grid-auto-rows": core("cssValue", prop("autoRows")),
      // What `at` may give for one size of its room goes through Core, which weighs both.
      "padding-inline": core("atInset", prop("at"), "paddingInline", prop("paddingInline")),
      "padding-block": core("atInset", prop("at"), "paddingBlock", prop("paddingBlock")),
      "row-gap": core("atGap", prop("at"), "rowGap", prop("rowGap"), prop("gap")),
      "column-gap": core("atGap", prop("at"), "columnGap", prop("columnGap"), prop("gap")),
      "justify-items": core("atValue", prop("at"), "justifyItems", prop("justifyItems"), "normal"),
      "align-items": core("atValue", prop("at"), "alignItems", prop("alignItems"), "normal"),
      "justify-content": core(
        "atValue",
        prop("at"),
        "justifyContent",
        prop("justifyContent"),
        "normal",
      ),
    });
    expect(gridItem.parts.GridItem?.style).toEqual({
      "grid-column": core(
        "atLine",
        prop("at"),
        "column",
        prop("column"),
        prop("columnSpan"),
        prop("area"),
      ),
      "grid-row": core("atLine", prop("at"), "row", prop("row"), prop("rowSpan"), prop("area")),
      "justify-self": core("atValue", prop("at"), "justifySelf", prop("justifySelf"), "auto"),
      "align-self": core("atValue", prop("at"), "alignSelf", prop("alignSelf"), "auto"),
    });
    // Each prop's description names the CSS property it is.
    for (const [name, property] of Object.entries({
      columns: "grid-template-columns",
      rows: "grid-template-rows",
      templateColumns: "grid-template-columns",
      templateRows: "grid-template-rows",
      templateAreas: "grid-template-areas",
      autoColumns: "grid-auto-columns",
      autoRows: "grid-auto-rows",
      inline: "display: inline-grid",
    }))
      expect(grid.parts.Grid?.props?.[name]?.description).toContain(`\`${property}\``);
    for (const [name, property] of Object.entries({
      column: "grid-column",
      row: "grid-row",
      columnSpan: "grid-column",
      rowSpan: "grid-row",
      area: "grid-area",
    }))
      expect(gridItem.parts.GridItem?.props?.[name]?.description).toContain(`\`${property}\``);
  });

  it("Grid is a grid container, inline with inline", () => {
    expect(stylesheet).toContain(".wui-grid, wui-grid { display: grid; }");
    expect(stylesheet).toContain(
      '.wui-grid[data-inline], wui-grid[inline]:not([inline="false"]) { display: inline-grid; }',
    );
  });

  it("Stack's default direction is the stylesheet's own", () => {
    expect(stack.parts.Stack?.props?.direction?.default).toBe("column");
    expect(stylesheet).toContain(
      ".wui-stack, wui-stack { display: flex; flex-direction: column; }",
    );
  });
});
