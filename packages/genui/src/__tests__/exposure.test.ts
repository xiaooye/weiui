import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ALL_COMPONENTS, createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { describeCatalog } from "../describe";
import { extendedCatalog, OPT_IN_COMPONENTS } from "../extended";
import type { GenDocumentInput, GenNodeInput } from "../format";
import { documentSchema } from "../schema";
import { validateDocument } from "../validate";

const OVERLAYS = ["Dialog", "Drawer", "Popover", "Tooltip", "Menu"];
const overlays = createCatalog({
  extend: extendedCatalog,
  components: [...DEFAULT_COMPONENTS, ...OVERLAYS],
  actions: { archive: { description: "Archive it." } },
});

const doc = (nodes: GenNodeInput[]): GenDocumentInput => ({
  version: 1,
  root: nodes[0]?.id ?? "root",
  nodes,
});
const codes = (nodes: GenNodeInput[], catalog = overlays) =>
  validateDocument(doc(nodes), catalog).errors.map((error) => `${error.code} ${error.path}`);

/** A Dialog: its trigger's Button, and content named by its title. */
const dialog: GenNodeInput[] = [
  { id: "root", component: "Dialog", children: ["t", "c"] },
  { id: "t", component: "Dialog.trigger", children: ["open"] },
  { id: "open", component: "Button", children: "Open" },
  { id: "c", component: "Dialog.content", children: ["title", "body"] },
  { id: "title", component: "Dialog.title", children: "Details" },
  { id: "body", component: "Text", children: "Everything about it." },
];

describe("the default catalog", () => {
  it("offers the same components as before the opt-in ones were mapped", () => {
    expect(DEFAULT_COMPONENTS).toEqual(
      "Stack Grid Container Card Divider Heading Text Code Kbd Link Badge Chip Alert ProgressBar Spinner Skeleton EmptyState Avatar Button ButtonGroup Field Input Textarea Checkbox Switch RadioGroup Select Slider InputNumber ToggleGroup Tabs Accordion Combobox AutoComplete MultiSelect Transfer TreeView ColorPicker Rating Calendar DatePicker TimePicker Pagination Stepper Timeline Splitter".split(
        " ",
      ),
    );
    expect([...createCatalog().components.values()].some((entry) => entry.optIn)).toBe(false);
  });

  // Changed on purpose (2026-12-19): Stack and Grid say flexbox and grid in full (direction with
  // its reverses, wrap as nowrap|wrap|wrap-reverse, the alignment props; Grid's rows and autoFlow),
  // every gap on the one spacing scale gap has, each alignment prop narrowed to one way to say a
  // thing (start/end, no flex-start/flex-end, normal, self-* or first/last baseline), and Grid's
  // free CSS strings still left out. How a container places its children is these props now, no
  // longer its layout's alignItems/justify.
  // And on purpose (2026-12-31): documents are 1.2, TimePicker is offered beside DatePicker, and Text,
  // Button, Grid and others have the props they gained since.
  it("describes itself to a model byte for byte as before", () => {
    const before = readFileSync(new URL("./fixtures/default-prompt.txt", import.meta.url), "utf8");
    expect(describeCatalog(createCatalog())).toBe(before);
  });

  it("gives the same JSON schema as before, but for EmptyState's slot filler", () => {
    const schema = documentSchema(createCatalog()) as {
      $defs: Record<string, { properties: Record<string, unknown> }>;
    };
    // EmptyState's `action` slot is filled by a child it lists: a change on purpose. The hash
    // changed on purpose too (2026-12-19), with Stack's and Grid's props as the prompt above says,
    // and once more (2026-12-31) with what it says of that day.
    expect(schema.$defs.EmptyState?.properties.children).toEqual({ $ref: "#/$defs/children" });
    delete schema.$defs.EmptyState?.properties.children;
    expect(createHash("sha256").update(JSON.stringify(schema)).digest("hex")).toBe(
      "64d2231cd10c3b033e4c6a1d3cd1623600654dca1a9eeb9fef8ece5d06014d57",
    );
  });

  it("refuses an opt-in component as a component it does not hold", () => {
    expect(codes(dialog, createCatalog())).toContain("unknown-component nodes.root.component");
  });

  it("does not know the opt-in names, by default or in ALL_COMPONENTS", () => {
    for (const name of OVERLAYS) {
      expect(DEFAULT_COMPONENTS).not.toContain(name);
      expect(ALL_COMPONENTS).not.toContain(name);
      expect(createCatalog().components.has(name)).toBe(false);
    }
    const all = createCatalog({ components: ALL_COMPONENTS, preview: true });
    expect([...all.components.keys()].some((name) => name.startsWith("Dialog"))).toBe(false);
  });
});

describe("opt-in components", () => {
  it("lists each overlay with the risk a host takes on, and the catalog keeps it", () => {
    expect(Object.keys(OPT_IN_COMPONENTS)).toEqual(expect.arrayContaining(OVERLAYS));
    expect(OPT_IN_COMPONENTS.Dialog).toMatch(/could cover the host's interface/);
    expect(overlays.components.get("Menu")?.optIn?.risk).toBe(OPT_IN_COMPONENTS.Menu);
    expect(overlays.components.get("Menu.item")?.optIn).toBeUndefined();
  });

  it("are allowed only with their data and their name together", () => {
    expect(validateDocument(doc(dialog), overlays, { mode: "strict" }).errors).toEqual([]);
    expect(() => createCatalog({ components: [...DEFAULT_COMPONENTS, "Dialog"] })).toThrow(
      /"Dialog" is not a component the catalog maps.*extend: extendedCatalog/,
    );
    expect(() =>
      createCatalog({ extend: extendedCatalog, components: [...DEFAULT_COMPONENTS, "Nope"] }),
    ).toThrow(/"Nope" is not a component the catalog maps/);
    // The data alone opens nothing: the document is refused.
    const brought = createCatalog({ extend: extendedCatalog });
    expect(brought.components.has("Dialog")).toBe(false);
    expect(codes(dialog, brought)).toContain("unknown-component nodes.root.component");
  });

  it("refuses an extend entry that takes the name of a built-in one", () => {
    const stack = createCatalog().components.get("Stack");
    expect(stack).toBeDefined();
    const clash = [{ ...extendedCatalog[0], name: "Stack" }] as typeof extendedCatalog;
    expect(() => createCatalog({ extend: clash })).toThrow(/"Stack" is already a component/);
    expect(() => createCatalog({ extend: [...extendedCatalog, ...extendedCatalog] })).toThrow(
      /already a component/,
    );
  });

  it("are all there with everything named, as the extend idiom says", () => {
    const all = createCatalog({
      extend: extendedCatalog,
      components: [...ALL_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
      preview: true,
    });
    expect([...all.components.keys()]).toEqual(expect.arrayContaining([...OVERLAYS, "UsageMeter"]));
  });

  it("states each one's risk once in the prompt", () => {
    const prompt = describeCatalog(overlays);
    for (const name of OVERLAYS) {
      const line = prompt.split("\n").find((text) => text.startsWith(`- ${name}:`)) ?? "";
      expect(line).toContain(`Opt-in, mind the risk: ${OPT_IN_COMPONENTS[name]}.`);
    }
    expect(prompt.split("Opt-in, mind the risk").length - 1).toBe(OVERLAYS.length);
    expect(prompt).toContain("- Dialog.trigger (in Dialog): Holds the one Button");
    expect(prompt).toContain("children: the id of one Button.");
  });
});

describe("the root entry", () => {
  it("reaches no module that holds the opt-in data", () => {
    const entry = fileURLToPath(new URL("../index.ts", import.meta.url));
    const IMPORT =
      /\b(?:import|export)\b[^;]*?\bfrom\s*["'](\.[^"']*)["']|\bimport\s*["'](\.[^"']*)["']/g;
    const seen = new Set<string>();
    const walk = (file: string): void => {
      if (seen.has(file)) return;
      seen.add(file);
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(IMPORT)) {
        const base = resolve(dirname(file), (match[1] ?? match[2]) as string);
        const next = [`${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")].find(existsSync);
        if (next !== undefined) walk(next);
      }
    };
    walk(entry);
    const names = [...seen].map((file) => file.replaceAll("\\", "/").split("/").pop());
    expect(seen.size).toBeGreaterThan(10);
    expect(names).toContain("catalog.generated.ts");
    expect(names).not.toContain("catalog-extended.generated.ts");
    expect(names).not.toContain("extended.ts");
  });
});

describe("overlay structure", () => {
  it("refuses a trigger with no child", () => {
    expect(
      codes([
        { id: "root", component: "Menu", children: ["t"] },
        { id: "t", component: "Menu.trigger" },
      ]),
    ).toEqual(["invalid-children nodes.t.children"]);
  });

  it("refuses a trigger's second child", () => {
    expect(
      codes([
        { id: "root", component: "Tooltip", children: ["t"] },
        { id: "t", component: "Tooltip.trigger", children: ["a", "b"] },
        { id: "a", component: "Button", children: "A" },
        { id: "b", component: "Button", children: "B" },
      ]),
    ).toEqual(["invalid-children nodes.t.children", "unreachable nodes.b"]);
  });

  it("refuses anything but a Button in a trigger, and a repeated one", () => {
    expect(
      codes([
        { id: "root", component: "Popover", children: ["t"] },
        { id: "t", component: "Popover.trigger", children: ["a"] },
        { id: "a", component: "Text", children: "Hover" },
      ]),
    ).toEqual([
      "disallowed-child nodes.t.children",
      "invalid-children nodes.t.children",
      "unreachable nodes.a",
    ]);
    expect(
      codes([
        { id: "root", component: "Popover", children: ["t"] },
        { id: "t", component: "Popover.trigger", children: ["a"] },
        { id: "a", component: "Button", each: { in: "/items" }, children: "Open" },
      ]),
    ).toContain("invalid-repeat nodes.a.each");
  });

  it("refuses a dialog's content without its title", () => {
    const untitled = dialog.map((node) =>
      node.id === "c" ? { ...node, children: ["body"] } : node,
    );
    const errors = validateDocument(doc(untitled), overlays).errors;
    expect(errors.map((error) => error.code)).toContain("invalid-children");
    expect(errors[0]).toMatchObject({
      path: "nodes.c.children",
      message: "Dialog.content needs a Dialog.title: it is what names it.",
    });
  });

  it("refuses a drawer's or a popover's content without its label", () => {
    expect(
      codes([
        { id: "root", component: "Drawer", children: ["c"] },
        { id: "c", component: "Drawer.content", children: ["x"] },
        { id: "x", component: "Text", children: "Filters" },
      ]),
    ).toEqual(["missing-prop nodes.c.props.label"]);
  });

  it("refuses parts outside their owner", () => {
    expect(
      codes([
        { id: "root", component: "Dialog", children: ["title"] },
        { id: "title", component: "Dialog.title", children: "Lost" },
      ]),
    ).toEqual(["disallowed-child nodes.root.children", "unreachable nodes.title"]);
    expect(
      codes([
        { id: "root", component: "Stack", children: ["i"] },
        { id: "i", component: "Menu.item", children: "Archive" },
      ]),
    ).toEqual(["disallowed-child nodes.root.children", "unreachable nodes.i"]);
  });

  it("gives a menu item an action as a Button, and only a declared one", () => {
    const menu = (action: string): GenNodeInput[] => [
      { id: "root", component: "Menu", children: ["c"] },
      { id: "c", component: "Menu.content", children: ["i"] },
      { id: "i", component: "Menu.item", on: { press: { action } }, children: "Archive" },
    ];
    expect(codes(menu("archive"))).toEqual([]);
    expect(codes(menu("wipe"))).toEqual(["unknown-action nodes.i.on.press.action"]);
  });

  it("keeps refusing script and markup in an overlay", () => {
    expect(
      codes([
        { id: "root", component: "Dialog", props: { onOpenChange: "alert(1)" }, children: [] },
      ]),
    ).toEqual(["unknown-prop nodes.root.props.onOpenChange"]);
    expect(
      codes([
        { id: "root", component: "Menu", children: ["c"] },
        { id: "c", component: "Menu.content", props: { to: "#host-header" }, children: [] },
      ]),
    ).toEqual(["unknown-prop nodes.c.props.to"]);
  });
});
