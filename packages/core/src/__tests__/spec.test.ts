import { describe, expect, it } from "vitest";
import { anatomy } from "../anatomy";
import { createTabsController } from "../controllers";
import { componentRegistry, getComponentMetadata } from "../registry";
import { componentSpecs, getComponentSpec, specsOfComponent } from "../spec";
import { introspect } from "../spec/introspect";
import { componentParts } from "../spec/parts.generated";

describe("component specification", () => {
  it("gives the registry and the anatomy the parts the controllers derive", () => {
    expect(getComponentMetadata("Select")).toMatchObject({
      component: "select",
      parts: componentParts.select,
    });
    expect(getComponentMetadata("SearchInput")?.parts).toEqual(componentParts.input);
    expect(anatomy.select.parts).toEqual(componentParts.select);
    expect(anatomy.button.parts).toEqual(["root"]);
    // A component without a Core controller keeps its hand-written parts.
    expect(getComponentMetadata("Card")).toMatchObject({
      parts: ["root", "header", "content", "footer"],
    });
    expect(getComponentMetadata("Card")).not.toHaveProperty("component");
    for (const entry of componentRegistry)
      if (entry.component !== undefined) expect(componentParts).toHaveProperty(entry.component);
  });

  it("joins every controller of a component", () => {
    expect(specsOfComponent("sidebar").map((spec) => spec.name)).toEqual([
      "Sidebar",
      "SidebarSubmenu",
    ]);
    expect(componentParts.sidebar).toEqual(expect.arrayContaining(["root", "submenuTrigger"]));
    expect(getComponentSpec("select")).toMatchObject({ stability: "stable", facts: {} });
    expect(getComponentSpec("Disclosure")?.stability).toBe("preview");
    expect(componentSpecs.map((spec) => spec.name)).toEqual(
      [...componentSpecs.map((spec) => spec.name)].sort(),
    );
  });

  it("records a part's roles, attributes, enumerated values, listeners and style", () => {
    const thumb = getComponentSpec("Slider")?.parts.find((part) => part.name === "thumb");
    expect(thumb).toMatchObject({ roles: ["slider"], methods: ["getThumbProps"] });
    expect(thumb?.attributes).toContainEqual({
      name: "aria-orientation",
      values: ["horizontal", "vertical"],
    });
    expect(thumb?.attributes).toContainEqual({ name: "aria-valuenow" });
    expect(thumb?.listeners).toContain("keydown");
    expect(thumb?.style).toContain("insetInlineStart");
  });

  it("asks for the arguments a part method cannot do without", () => {
    const methods = [
      { name: "getRootProps", required: 0, parameters: "" },
      { name: "getTriggerProps", required: 1, parameters: "value: string" },
    ];
    const sample = { create: () => createTabsController({ id: "t" }) };
    expect(() => introspect("Tabs", sample, methods)).toThrow(/give args\.getTriggerProps/);
    const given = introspect("Tabs", { ...sample, args: { getTriggerProps: [["a"]] } }, methods);
    expect(given.component).toBe("tabs");
    expect(given.parts.map((part) => part.name)).toEqual(["root", "trigger"]);
  });
});
