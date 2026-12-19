import { componentRegistry } from "@weiui/core/registry";
import { ALL_COMPONENTS } from "@weiui/genui";
import { OPT_IN_COMPONENTS } from "@weiui/genui/extended";
import { describe, expect, it } from "vitest";
import { anatomies, elementFamilies, jsxExports, slotNames } from "../bindings.js";
import {
  catalog,
  components,
  holdsText,
  isComponent,
  isContainer,
  notInCatalog,
  rules,
  slotFor,
  takes,
} from "../catalog.js";
import { checkDocument, createDocument } from "../document.js";

interface Inner {
  slot?: string;
  children?: readonly Inner[];
}
const slotsIn = (nodes: readonly Inner[] = []): string[] =>
  nodes.flatMap((node) => (node.slot !== undefined ? [node.slot] : slotsIn(node.children)));
/** Every named slot an element family has, in its root and in all of its parts. */
function slotsOfFamily(name: string): string[] {
  const anatomy = anatomies[name] as unknown as {
    own?: Inner;
    inner?: Inner[];
    parts: Record<string, { inner?: Inner[] }>;
  };
  return [
    ...slotsIn(anatomy.own ? [anatomy.own] : anatomy.inner),
    ...Object.values(anatomy.parts).flatMap((part) => slotsIn(part.inner)),
  ];
}

describe("the catalog's rendering data", () => {
  it.each(components)("%s is an element family and a JSX export", (name) => {
    const entry = catalog[name];
    // A React-only integration has no element: Elements code of it is refused (export.test.ts).
    const elements = entry.runtimes?.includes("elements") ?? true;
    expect(Object.hasOwn(anatomies, entry.family), `family ${entry.family}`).toBe(elements);
    expect(jsxExports).toContain(entry.export);
  });

  it("knows every name it lists, and nothing else", () => {
    expect(components.every(isComponent)).toBe(true);
    expect(isComponent("Nope")).toBe(false);
    expect(isComponent("toString")).toBe(false);
  });

  it("names a slot of the entry's family for every prop that goes to a slot", () => {
    const targets = components.flatMap((name) =>
      Object.entries(catalog[name].to).flatMap(([key, to]) =>
        "slot" in to ? [{ name, key, slot: to.slot }] : [],
      ),
    );
    expect(targets.length).toBeGreaterThan(0);
    for (const { name, key, slot } of targets) {
      // Or a part of that name, which the element writes when the slot is given (a details part).
      const family = catalog[name].family;
      const parts = Object.keys(anatomies[family]?.parts ?? {});
      expect([...slotsOfFamily(family), ...parts], `${name}.${key}`).toContain(slot);
      expect(slotNames).toContain(slot);
    }
  });

  it("names a part of the entry's family for every prop that goes around the children", () => {
    for (const name of components) {
      for (const [key, to] of Object.entries(catalog[name].to)) {
        if (!("on" in to)) continue;
        const anatomy = anatomies[catalog[name].family];
        expect(Object.keys(anatomy?.parts ?? {}), `${name}.${key}`).toContain(to.on);
      }
    }
  });

  it("renders a prop that starts with `on` only through a slot", () => {
    for (const name of components) {
      for (const field of catalog[name].fields) {
        if (/^on/i.test(field.key))
          expect(catalog[name].to[field.key], `${name}.${field.key}`).toHaveProperty("slot");
      }
    }
  });

  it("gives every name its owner, and parts their parent in the catalog", () => {
    for (const name of components) {
      const entry = catalog[name];
      if (!entry.part) {
        expect(entry.owner).toBe(name);
        // A component that works only inside another says so as a part does, from GenUI's data.
        if (entry.parent !== undefined) expect(takes(entry.parent, name), name).toBe(true);
        continue;
      }
      expect(name).toBe(`${entry.owner}.${entry.part}`);
      expect(isComponent(entry.parent ?? ""), `${name}'s parent`).toBe(true);
      expect(takes(entry.parent as (typeof components)[number], name), name).toBe(true);
    }
  });

  it("lists registry components it leaves out, each with a reason", () => {
    const reasons = Object.entries(notInCatalog);
    expect(reasons.length).toBeGreaterThan(0);
    for (const [name, reason] of reasons) {
      expect(isComponent(name)).toBe(false);
      expect(reason.length).toBeGreaterThan(0);
    }
  });
});

describe("what a component holds", () => {
  it("isContainer is true for components that hold child nodes", () => {
    expect(isContainer("Stack")).toBe(true);
    expect(isContainer("Alert")).toBe(true);
    expect(isContainer("Text")).toBe(true);
    expect(isContainer("Tabs.list")).toBe(true);
  });

  it("isContainer is false for text-only and empty components", () => {
    expect(isContainer("Button")).toBe(false);
    expect(isContainer("Heading")).toBe(false);
    expect(isContainer("Slider")).toBe(false);
  });

  it("holdsText covers text and text-or-nodes", () => {
    expect(holdsText("Button")).toBe(true);
    expect(holdsText("Text")).toBe(true);
    expect(holdsText("Tabs.trigger")).toBe(true);
    expect(holdsText("Stack")).toBe(false);
    expect(holdsText("Slider")).toBe(false);
  });

  it("takes is true for ordinary children and for slot fillers", () => {
    expect(takes("Stack", "Button")).toBe(true);
    expect(takes("Alert", "Text")).toBe(true);
    expect(takes("Alert", "Button")).toBe(true);
    expect(takes("Tabs", "Tabs.list")).toBe(true);
  });

  it("takes is false for what the parent does not accept", () => {
    expect(takes("Button", "Text")).toBe(false);
    expect(takes("Stack", "Tabs.trigger")).toBe(false);
    expect(takes("Alert", "Card")).toBe(false);
  });

  it("slotFor names the slot only for a child that is not an ordinary one", () => {
    expect(slotFor("Alert", "Button")).toBe("action");
    expect(slotFor("Alert", "Text")).toBeUndefined();
    expect(slotFor("Stack", "Button")).toBeUndefined();
    expect(slotFor("Button", "Alert")).toBeUndefined();
  });

  it("gives a field its default only where the rendering says so", () => {
    const withDefault = components.flatMap((name) =>
      catalog[name].fields.filter((field) => field.default !== undefined),
    );
    for (const field of withDefault)
      expect(["boolean", "string", "number"]).toContain(typeof field.default);
  });

  it("types a state the design can only start as one date as one date", () => {
    const dated = components.filter((name) =>
      catalog[name].fields.some((field) => field.key === catalog[name].state),
    );
    for (const name of dated) {
      const state = catalog[name].fields.find((field) => field.key === catalog[name].state);
      expect(state?.type.type).not.toBe("dateOrRange");
    }
    const calendar = catalog.Calendar.fields.find((field) => field.key === "value");
    expect(calendar?.type).toEqual({ type: "string", format: "date" });
    const blank = createDocument("en", "blank");
    const withValue = (value: unknown) => ({
      ...blank,
      nodes: [
        { ...blank.nodes[0], children: ["c"] },
        { id: "c", component: "Calendar", props: { value } },
      ],
    });
    const range = withValue({ start: "2026-01-01", end: "2026-01-02" });
    expect(checkDocument(range).issues.map((issue) => issue.code)).toContain("invalid-prop");
    const one = withValue("2026-01-01");
    expect(checkDocument(one).issues).toEqual([]);
  });
});

describe("the opt-in components", () => {
  const optIn = Object.keys(OPT_IN_COMPONENTS);
  const roots = components.filter((name) => !catalog[name].part);

  it("holds every component GenUI maps, the opt-in ones too, and every part of each", () => {
    expect(optIn.length).toBeGreaterThan(0);
    expect(new Set(roots)).toEqual(new Set([...ALL_COMPONENTS, ...optIn]));
    expect(new Set(components)).toEqual(new Set(rules.components.keys()));
  });

  it("renders them with families and exports derived from the data", () => {
    const families = new Set(
      components
        .filter((name) => catalog[name].runtimes?.includes("elements") ?? true)
        .map((name) => catalog[name].family),
    );
    expect(new Set(elementFamilies.map((family) => family.name))).toEqual(families);
    for (const name of components) expect(jsxExports).toContain(catalog[name].export);
  });

  it("leaves out only what the registry has and GenUI does not map, with the registry's reason", () => {
    const owners = new Set(components.map((name) => catalog[name].owner));
    const missing = componentRegistry.map((item) => item.name).filter((name) => !owners.has(name));
    expect(Object.keys(notInCatalog).sort()).toEqual(missing.sort());
    for (const reason of Object.values(notInCatalog))
      expect(reason).toMatch(/^(registry status|GenUI maps it as) /);
  });

  it("gives each opt-in component and its parts the risk GenUI states, and no other one any", () => {
    for (const name of components) {
      const risk = OPT_IN_COMPONENTS[catalog[name].owner];
      expect(catalog[name].optIn, name).toBe(risk);
    }
  });

  it("knows a part that holds exactly one node, and how its child takes the part's element", () => {
    const single = components.filter((name) => catalog[name].children === "node");
    expect(single.length).toBeGreaterThan(0);
    for (const name of single) expect(isContainer(name), name).toBe(true);
    expect(catalog["Dialog.trigger"].merge).toBe("asChild");
    expect(catalog["Tooltip.trigger"].merge).toBe("child");
    // A node rule alone merges nothing: an aspect ratio's box holds its child.
    expect(catalog.AspectRatio.merge).toBeUndefined();
  });

  it("says each one's status and, for one only React has, that it is React only", () => {
    for (const name of components) {
      const entry = catalog[name];
      const data = rules.components.get(name);
      expect(entry.status, name).toBe(data?.status);
      expect(entry.reactOnly === true, name).toBe(data?.reactOnly === true);
      if (entry.reactOnly) expect(entry.runtimes, name).toEqual(["react"]);
      else expect(entry.runtimes, name).toBeUndefined();
    }
    expect(catalog.PromptInput.status).toBe("preview");
    expect(catalog.Chart).toMatchObject({ status: "ecosystem", reactOnly: true });
    expect(catalog.Button.status).toBe("stable");
  });

  it("knows a part that draws nothing and a prop only the shape reads", () => {
    expect(catalog["Confirmation.approve"].silent).toBe(true);
    expect(catalog.Chart.to.kind).toEqual({ read: true });
    expect(catalog.SourceCard.to.url).toEqual({ in: "source" });
    expect(catalog.ToolCall.slots.approval).toContain("Confirmation");
    expect(catalog.Confirmation.to.details).toEqual({ slot: "details" });
  });

  it("knows the parts a part requires", () => {
    expect(catalog["Dialog.content"].requires).toEqual(["Dialog.title"]);
    expect(catalog["Drawer.content"].requires).toBeUndefined();
  });
});
