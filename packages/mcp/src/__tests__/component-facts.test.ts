import { componentRegistry } from "@weiui/core/registry";
import { componentSpecs, getComponentSpec } from "@weiui/core/spec";
import { describe, expect, it } from "vitest";
import {
  componentFacts,
  distance,
  nearest,
  plainType,
  renderComponent,
  renderSpec,
} from "../component-facts.js";

describe("componentFacts", () => {
  it("gives a specified component's parts, in the specification's order, as a tree", () => {
    const facts = componentFacts("Tabs");
    expect(facts?.specified).toBe(true);
    expect(facts?.parts.map((p) => p.name)).toEqual(["root"]);
    expect(facts?.parts[0]?.children.map((p) => p.name)).toEqual(["list", "content"]);
    expect(facts?.parts[0]?.children[0]?.children.map((p) => p.name)).toEqual(["trigger"]);
    expect(facts?.partNames.sort()).toEqual(
      [...(getComponentSpec("Tabs")?.parts.map((p) => p.name) ?? [])].sort(),
    );
  });

  it("takes stability, class and runtimes from the registry", () => {
    const facts = componentFacts("Heading");
    expect(facts).toMatchObject({
      status: "stable",
      portability: "A",
      runtimes: ["react", "vue", "svelte", "elements"],
    });
    expect(componentFacts("Editor")?.status).toBe("ecosystem");
    expect(componentFacts("nope")).toBeUndefined();
  });

  it("keeps every part of every specified component, once", () => {
    for (const entry of componentRegistry) {
      const facts = componentFacts(entry.name);
      expect(facts, entry.name).toBeDefined();
      expect(new Set(facts?.partNames).size, entry.name).toBe(facts?.partNames.length);
      expect([...(facts?.partNames ?? [])].sort(), entry.name).toEqual([...entry.parts].sort());
    }
  });

  it("nests every part in a part of its own component, as the specification says", () => {
    for (const spec of componentSpecs) {
      if (spec.component === null) continue;
      const parts = new Set(
        componentSpecs
          .filter((s) => s.component === spec.component)
          .flatMap((s) => s.parts.map((p) => p.name)),
      );
      for (const part of spec.parts) {
        if (part.unmarked) continue;
        expect(part.parent, `${spec.name}.${part.name}`).not.toBeUndefined();
        if (part.parent !== null && part.parent !== undefined)
          expect(parts.has(part.parent), `${spec.name}.${part.name}`).toBe(true);
      }
    }
  });

  it("shows option types as framework props take them", () => {
    expect(plainType("() => boolean | undefined")).toBe("boolean");
    expect(plainType("Live<boolean>")).toBe("boolean");
    expect(plainType("TabsOrientation | (() => TabsOrientation)")).toBe("TabsOrientation");
    expect(plainType("(open: boolean) => void")).toBe("(open: boolean) => void");
    const open = componentFacts("Dialog")?.options.find((o) => o.name === "open");
    expect(open?.type).toBe("boolean");
  });

  it("measures: the three described components stay compact", () => {
    for (const name of ["Dialog", "Select", "Tabs"]) {
      const facts = componentFacts(name);
      if (!facts) throw new Error(name);
      expect(renderSpec(facts).length, name).toBeLessThan(1700);
      expect(renderComponent(facts).length, name).toBeLessThan(1700);
    }
  });
});

describe("nearest", () => {
  it("finds slips of the pen, not other words", () => {
    expect(distance("kitten", "sitting")).toBe(3);
    expect(distance("Dialgo", "Dialog")).toBe(1);
    expect(nearest("defualtValue", ["defaultValue", "value"])).toBe("defaultValue");
    expect(nearest("Buton", ["Button", "Badge"])).toBe("Button");
    expect(nearest("variantX", ["size", "tone"])).toBeUndefined();
    expect(nearest("Share", ["Chart", "Slider"])).toBeUndefined();
  });
});
