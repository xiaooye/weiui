import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  type Blueprint,
  blueprint,
  blueprints,
  escapeHatches,
  planBlueprints,
  prop,
  validateBlueprints,
} from "../blueprint";
import { accordion } from "../blueprint/components/accordion";
import { menu } from "../blueprint/components/menu";
import { tooltip } from "../blueprint/components/tooltip";
import { tooltipProvider } from "../blueprint/components/tooltip-provider";
import { componentSpecs } from "../spec";

/** The kinds of every named type, as a generator reads them: enough here to be strings. */
const kinds = () => ["string"] as const;

describe("blueprints", () => {
  it("every blueprint holds against the specification", () => {
    expect(validateBlueprints(blueprints, componentSpecs, kinds)).toEqual([]);
  });

  it("each blueprint is one component, named once", () => {
    const names = blueprints.map((each) => each.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("names a part the specification does not have", () => {
    const broken: Blueprint = {
      ...accordion,
      parts: {
        ...accordion.parts,
        AccordionTrigger: { ...accordion.parts.AccordionTrigger, part: "header" },
      },
    };
    expect(validateBlueprints([broken], componentSpecs, kinds).join("\n")).toMatch(/header/);
  });

  it("leaves an option of the controller unbound", () => {
    const { type: _, ...options } = accordion.options ?? {};
    const broken: Blueprint = { ...accordion, options };
    expect(validateBlueprints([broken], componentSpecs, kinds).join("\n")).toMatch(
      /option "type".*not bound/,
    );
  });

  it("reads a prop no part declares", () => {
    const broken = blueprint({
      name: "Badge",
      parts: { Badge: { tag: "span", attrs: { title: prop("missing") } } },
    });
    expect(validateBlueprints([broken], componentSpecs, kinds).join("\n")).toMatch(/missing/);
  });

  it("names a fragment that is not on the escape-hatch list", () => {
    const broken: Blueprint = {
      ...accordion,
      parts: { ...accordion.parts, Accordion: { ...accordion.parts.Accordion, fragments: ["x"] } },
    };
    expect(validateBlueprints([broken], componentSpecs, kinds).join("\n")).toMatch(
      /fragment "x" is not on the escape-hatch list/,
    );
  });

  it("plans a group's own instance ID, given to its label where there is a group (2026-12-17)", () => {
    const [plan] = planBlueprints([menu], componentSpecs, kinds);
    const group = plan?.parts.find((part) => part.name === "MenuGroup");
    expect(group?.own).toEqual({ key: { $: "partId" } });
    expect(group?.provides).toEqual([
      { name: "key", type: { ts: "string", kinds: ["string"], names: [] }, own: true },
    ]);
    const label = plan?.parts.find((part) => part.name === "MenuLabel");
    expect(label?.uses.items).toEqual({ MenuGroup: ["key"] });
    const content = plan?.parts.find((part) => part.name === "MenuContent");
    expect(content?.collect?.through).toEqual(["MenuGroup"]);
  });

  it("refuses what a part provides that is not its own, and a group to look through that is no part", () => {
    const broken: Blueprint = {
      ...menu,
      parts: {
        ...menu.parts,
        MenuGroup: { ...menu.parts.MenuGroup, own: {} },
        MenuContent: {
          ...menu.parts.MenuContent,
          collect: { parts: ["MenuItem"], into: "setItems", by: "index", through: ["Nope"] },
        },
      },
    };
    const problems = validateBlueprints([broken], componentSpecs, kinds).join("\n");
    expect(problems).toMatch(/provides "key"/);
    expect(problems).toMatch(/through "Nope"/);
  });

  it("binds a tooltip to the provider around it, a group of the specification (2026-12-17)", () => {
    const plans = planBlueprints([tooltip, tooltipProvider], componentSpecs, kinds);
    const tip = plans.find((plan) => plan.name === "Tooltip");
    expect(tip?.contexts).toEqual(["TooltipProvider"]);
    expect(tip?.options.find((option) => option.name === "group")?.value).toEqual({
      $: "context",
      component: "TooltipProvider",
    });
    expect(plans.find((plan) => plan.name === "TooltipProvider")?.controller?.factory).toBe(
      "createTooltipGroupController",
    );
  });

  it("plans a model as an owner value, a default and a change", () => {
    const [plan] = planBlueprints([accordion], componentSpecs, kinds);
    expect(plan?.options.map((option) => option.name)).toEqual(
      expect.arrayContaining(["value", "defaultValue", "onValueChange"]),
    );
  });

  it("lists each escape hatch once, with what would remove it", () => {
    const keys = escapeHatches.map((each) => `${each.component}/${each.fragment}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const each of escapeHatches) expect(each.until.length).toBeGreaterThan(0);
  });
});

/** Every member an HTML element has (its own, `Element`'s, `Node`'s, ARIA's, the handlers'). */
function htmlElementMembers(): ReadonlySet<string> {
  const file = "host.ts";
  const host = ts.createCompilerHost({});
  const read = host.getSourceFile;
  host.getSourceFile = (name, ...rest) =>
    name === file
      ? ts.createSourceFile(file, "declare const host: HTMLElement;", ts.ScriptTarget.ES2022)
      : read.call(host, name, ...rest);
  const program = ts.createProgram(
    [file],
    { lib: ["lib.es2022.d.ts", "lib.dom.d.ts"], types: [], noEmit: true },
    host,
  );
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file) as ts.SourceFile;
  const statement = source.statements[0] as ts.VariableStatement;
  const declaration = statement.declarationList.declarations[0] as ts.VariableDeclaration;
  const type = checker.getTypeAtLocation(declaration.name);
  return new Set(checker.getPropertiesOfType(type).map((member) => member.getName()));
}

describe("host names", () => {
  // A component that is its host element (a custom element: its root) cannot take a prop by a
  // name every HTML element already has (`title`, `role`): the blueprint names it for the host
  // (`hostName`). `id` is the host's own on purpose.
  it("every root prop named as an HTML element's member has a hostName", () => {
    const members = htmlElementMembers();
    expect(members.has("title")).toBe(true);
    const missing = planBlueprints(blueprints, componentSpecs, kinds).flatMap((plan) =>
      plan.parts
        .filter((part) => part.root)
        .flatMap((part) =>
          part.props
            .filter((each) => each.name !== "id" && members.has(each.name))
            .filter((each) => each.hostName === undefined)
            .map((each) => `${plan.name}.${each.name}`),
        ),
    );
    expect(missing).toEqual([]);
  });

  it("a hostName is kebab case and starts with its component's name", () => {
    const wrong = planBlueprints(blueprints, componentSpecs, kinds).flatMap((plan) => {
      const kebab = plan.name.replace(
        /[A-Z]/g,
        (letter, at: number) => `${at === 0 ? "" : "-"}${letter.toLowerCase()}`,
      );
      return plan.parts.flatMap((part) =>
        part.props
          .filter((each) => each.hostName !== undefined)
          .filter((each) => each.hostName !== `${kebab}-${each.name.toLowerCase()}`)
          .map((each) => `${plan.name}.${each.name}: ${each.hostName}`),
      );
    });
    expect(wrong).toEqual([]);
  });
});
