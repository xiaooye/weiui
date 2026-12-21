import ts from "typescript";
import { describe, expect, it } from "vitest";
import { type Component, catalog, components, slotFor, type Value } from "../catalog.js";
import {
  createDocument,
  type DesignNode,
  type Document,
  DocumentError,
  makeNodes,
  readDocument,
} from "../document.js";
import { edit, openEditor, starter } from "../editor.js";
import { exportCode, exportIssues } from "../export.js";
import { type PlanNode, type Runtime, renderPlan } from "../plan.js";

const TARGETS: Runtime[] = ["react", "vue", "svelte", "elements"];
interface Spec {
  c: Component;
  id?: string;
  props?: Record<string, Value>;
  text?: string;
  kids?: Spec[];
  slot?: string;
}
function build(top: Spec): Document {
  const nodes: Record<string, unknown>[] = [];
  let serial = 0;
  const visit = (spec: Spec, isRoot = false): string => {
    const id = spec.id ?? (isRoot ? "root" : `n${++serial}`);
    const node: Record<string, unknown> = { id, component: spec.c };
    if (spec.props) node.props = spec.props;
    if (spec.slot) node.slot = spec.slot;
    nodes.push(node);
    if (spec.text !== undefined) node.children = spec.text;
    else if (spec.kids) node.children = spec.kids.map((kid) => visit(kid));
    return id;
  };
  visit(top, true);
  return readDocument({ ...createDocument("en", "blank"), nodes });
}
const code = (top: Spec, target: Runtime) => exportCode(renderPlan(build(top)), target);
const stack = (...kids: Spec[]): Spec => ({ c: "Stack", kids });
const button: PlanNode = { family: "Button", export: "Button", props: {}, children: ["Go"] };

/** Names an import brings in, from the line that imports from the given module. */
function imported(source: string, module: string): string[] {
  const line = new RegExp(`import \\{([^}]*)\\} from "[^"]*${module}";`).exec(source);
  return (line?.[1] ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}
const tagsUsed = (source: string) => [
  ...new Set([...source.matchAll(/<([A-Z][A-Za-z0-9]*)/g)].map((match) => match[1] as string)),
];
/** The code with its string literals taken out. */
const outsideLiterals = (source: string) => source.replace(/"(?:[^"\\\n]|\\.)*"/g, '""');

describe("exportCode imports", () => {
  const doc = stack(
    { c: "Heading", text: "Hi" },
    {
      c: "Select",
      props: { label: "x" },
      kids: [{ c: "Select.item", props: { value: "a" }, text: "A" }],
    },
    { c: "Alert", kids: [{ c: "Button", text: "Undo", slot: "action" }] },
    {
      c: "Stepper",
      kids: [
        { c: "Stepper.step", props: { label: "a" } },
        { c: "Stepper.step", props: { label: "b" } },
      ],
    },
  );

  it.each(["react", "vue", "svelte"] as const)(
    "%s imports exactly the exports it uses, once each",
    (target) => {
      const source = code(doc, target);
      const names = imported(source, target);
      expect(names.slice().sort()).toEqual(tagsUsed(source).sort());
      expect(new Set(names).size).toBe(names.length);
      expect(names).toEqual(
        expect.arrayContaining([
          "SelectTrigger",
          "SelectValue",
          "SelectContent",
          "SelectItem",
          "StepSeparator",
        ]),
      );
      expect(source).toContain('import "@wx-dev/ui/css";');
    },
  );

  it("elements defines exactly the families it uses", () => {
    const source = code(doc, "elements");
    const defined = [...source.matchAll(/^define(\w+)\(\);$/gm)].map((match) => match[1]);
    expect(defined).toEqual(["Stack", "Heading", "Select", "Alert", "Button", "Step"]);
    const imports = [...source.matchAll(/import \{ define(\w+) \} from "([^"]+)";/g)];
    expect(imports.map((match) => match[1])).toEqual(defined);
    expect(imports.every((match) => /\/elements\/[a-z0-9-]+$/.test(match[2] as string))).toBe(true);
  });

  it("elements defines a family once, however many nodes use it", () => {
    const source = code(stack({ c: "Divider" }, { c: "Divider" }, { c: "Divider" }), "elements");
    expect(source.match(/defineDivider\(\);/g)).toHaveLength(1);
  });
});

describe("exportCode slots", () => {
  const alert: Spec = stack({
    c: "Alert",
    kids: [
      { c: "Text", text: "hi" },
      { c: "Button", text: "Undo", slot: "action" },
    ],
  });
  const text: Spec = stack({ c: "Switch", props: { label: "L", onLabel: "On" } });

  it("react writes a slot as a prop holding an element or a string", () => {
    expect(code(alert, "react")).toContain('<Alert action={<Button>{"Undo"}</Button>}>');
    expect(code(text, "react")).toContain('onLabel={"On"}');
  });

  it("vue writes a slot as a <template #name>", () => {
    const source = code(alert, "vue");
    expect(source).toContain("<template #action>");
    expect(source).toContain("</template>");
    expect(code(text, "vue")).toContain('<template #onLabel>{{ "On" }}</template>');
  });

  it("svelte writes a slot as a {#snippet name()}", () => {
    expect(code(alert, "svelte")).toMatch(
      /\{#snippet action\(\)\}[\s\S]*<Button>[\s\S]*\{\/snippet\}/,
    );
    expect(code(text, "svelte")).toContain('{#snippet onLabel()}{"On"}{/snippet}');
  });

  it("elements writes a text slot as an element with slot=…", () => {
    expect(code(text, "elements")).toContain('<span slot="on-label"');
  });

  it("elements marks a slot in the element's own element: a Button's icons in its <button>", () => {
    const icons = stack({ c: "Button", props: { startIcon: "★", endIcon: "→" }, text: "Save" });
    expect(code(icons, "elements")).toMatch(
      /<button type="button">\s*<span slot="start-icon" aria-hidden="true">★<\/span>Save\s*<span slot="end-icon" aria-hidden="true">→<\/span>\s*<\/button>/,
    );
  });

  it("elements writes an element slot as the part that holds it", () => {
    const source = code(alert, "elements");
    expect(source).toMatch(/<div data-part="action">\s*<wui-button>/);
    expect(source).toMatch(/<div data-part="body">\s*<wui-text>/);
  });

  it("refuses a slot that no family has", () => {
    const plan: PlanNode = { ...button, slots: { "x y": [button] } };
    for (const target of ["react", "vue", "svelte"] as const)
      expect(() => exportCode(plan, target)).toThrow(/Invalid slot/);
  });
});

describe("exportCode data props", () => {
  const data = stack(
    {
      c: "Combobox",
      props: { label: "C" },
      kids: [{ c: "Combobox.item", props: { value: "a", label: "A" } }],
    },
    { c: "Calendar", props: { value: "2026-03-04" } },
    { c: "Slider", props: { value: [30] } },
  );

  it("react, vue and svelte write data as expressions and dates as Date", () => {
    expect(code(data, "react")).toContain('options={[{ value: "a", label: "A" }]}');
    expect(code(data, "react")).toContain("defaultValue={new Date(2026, 2, 4)}");
    expect(code(data, "vue")).toContain(`:options='[{ value: "a", label: "A" }]'`);
    expect(code(data, "vue")).toContain(":defaultValue='new Date(2026, 2, 4)'");
    expect(code(data, "svelte")).toContain("defaultValue={new Date(2026, 2, 4)}");
  });

  it("elements assigns data to the element's property, and writes a date as an attribute", () => {
    const source = code(data, "elements");
    expect(source).toMatch(/<wui-auto-complete id="n1" label="C"><\/wui-auto-complete>/);
    expect(source).toContain(
      'document.getElementById("n1").options = [{ value: "a", label: "A" }];',
    );
    expect(source).toContain('<wui-calendar value="2026-03-04" locale="en">');
  });

  it("writes a true prop bare and a number as an expression", () => {
    expect(code(stack({ c: "Switch", props: { checked: true } }), "react")).toContain(
      "<Switch defaultChecked />",
    );
    expect(code(stack({ c: "Stack", kids: [] }), "react")).toContain("<Stack>");
    expect(code({ c: "Stack", props: { gap: 4 }, kids: [] }, "react")).toContain(
      "<Stack gap={4} />",
    );
    expect(code({ c: "Stack", props: { gap: 4 }, kids: [] }, "vue")).toContain(":gap='4'");
  });
});

describe("exportCode with hostile strings", () => {
  const dollarBrace = ["$", "{x}"].join("");
  const hostile = `</script><img src=x onerror=1> {{x}} "q" 'a' \`b\` ${dollarBrace} \\ \u2028`;
  const doc: Spec = stack(
    { c: "Text", text: hostile },
    { c: "Input", props: { label: hostile, placeholder: hostile } },
    {
      c: "Select",
      props: { label: "x", value: "a" },
      kids: [{ c: "Select.item", props: { value: "a" }, text: hostile }],
    },
  );
  const MARKERS = ["<img", "onerror", "{{x}}", dollarBrace, "`", "</script><"];

  it.each(["react", "vue", "svelte"] as const)("%s keeps it inside string literals", (target) => {
    const source = code(doc, target);
    const bare = outsideLiterals(source);
    for (const marker of MARKERS) expect(bare, marker).not.toContain(marker);
    expect(source).not.toContain("</script><img");
    // The script block closes once, where the template says.
    expect(source.match(/<\/script>/g) ?? []).toHaveLength(target === "react" ? 0 : 1);
  });

  it.each(["react", "vue", "svelte"] as const)(
    "%s writes the text as a literal that reads back as the original",
    (target) => {
      const source = code(doc, target);
      const literal = /<Text>(?:\{\{ |\{)("(?:[^"\\\n]|\\.)*")(?: \}\}|\})<\/Text>/.exec(
        source,
      )?.[1];
      expect(JSON.parse(literal ?? "null")).toBe(hostile);
      const label = /aria-label=\{?'?("(?:[^"\\\n]|\\.)*")/.exec(source)?.[1];
      expect(JSON.parse(label ?? "null")).toBe(hostile);
    },
  );

  it("vue keeps a quote of the attribute out of a single-quoted prop", () => {
    const source = code(stack({ c: "Input", props: { label: "it's" } }), "vue");
    expect(source).not.toMatch(/'[^']*it's/);
  });

  it("elements escapes text, and no tag but the design's own appears", () => {
    const source = code(doc, "elements");
    expect(source).toContain("&lt;/script&gt;&lt;img src=x onerror=1&gt;");
    // Skip the exporter's module bodies in place, without joining separate HTML fragments.
    const tokens = source.matchAll(
      /<script type="module">[\s\S]*?<\/script>|<\/?([A-Za-z][\w-]*)(?:"[^"]*"|[^">])*>/g,
    );
    const tags = new Set([...tokens].flatMap(([, tag]) => (tag ? [tag] : [])));
    expect([...tags].sort()).toEqual([
      "button",
      "div",
      "input",
      "p",
      "span",
      "wui-input",
      "wui-select",
      "wui-stack",
      "wui-text",
    ]);
  });

  it("elements keeps it out of the script that sets properties", () => {
    const source = code(
      stack({
        c: "Combobox",
        kids: [{ c: "Combobox.item", props: { value: "a", label: hostile } }],
      }),
      "elements",
    );
    expect(source.match(/<\/script>/g)).toHaveLength(2);
    expect(source.match(/<script/g)).toHaveLength(2);
    const script = source.slice(source.lastIndexOf('<script type="module">'));
    expect(script).not.toContain("<img");
    expect(script).toContain('.options = [{ value: "a", label: "\\u003c/script>');
  });

  // The page printer cuts a tag at each `>`: a `>` followed by a `<` inside an attribute value
  // starts a new line there, and the newline and indent become part of the value.
  it("elements writes an attribute value that reads back as the original", () => {
    const source = code(stack({ c: "Input", props: { label: "x><y" } }), "elements");
    const written = /<input[^"]*aria-label="([^"]*)"/.exec(source)?.[1];
    expect(written).toBe("x&gt;&lt;y");
    expect(written).not.toContain("\n");
    expect(written?.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&")).toBe(
      "x><y",
    );
  });

  it("elements keeps a quote out of the attribute it is in", () => {
    const source = code(stack({ c: "Input", props: { label: 'say "hi"' } }), "elements");
    expect(source).toContain('aria-label="say &quot;hi&quot;"');
  });
});

describe("exportCode prop names", () => {
  it.each(["react", "vue", "svelte"] as const)(
    "%s rejects a prop that starts with on",
    (target) => {
      for (const name of ["onclick", "onClick", "onerror", "ONLOAD"])
        expect(() => exportCode({ ...button, props: { [name]: "x" } }, target), name).toThrow(
          /Invalid prop name/,
        );
    },
  );

  it.each(["react", "vue", "svelte"] as const)("%s rejects a name that is not a name", (target) => {
    for (const name of ["a b", "x=y", '"', "1a", "A", ""])
      expect(() => exportCode({ ...button, props: { [name]: "x" } }, target), name).toThrow();
  });

  it.each(["react", "vue", "svelte"] as const)(
    "%s rejects a component name that is not a name",
    (target) => {
      expect(() => exportCode({ ...button, export: "bad name" }, target)).toThrow(
        /Invalid component/,
      );
      expect(() => exportCode({ ...button, export: "A><script" }, target)).toThrow(
        /Invalid component/,
      );
    },
  );

  // A plan from a document cannot hold such a prop (no catalog field starts with `on` and is not a
  // slot), but a plan is data: Elements refuses the names the other targets refuse.
  it("elements rejects a prop that starts with on", () => {
    for (const name of ["onclick", "onClick", "onerror", "ONLOAD"])
      expect(() => exportCode({ ...button, props: { [name]: "x" } }, "elements"), name).toThrow(
        /Invalid prop name/,
      );
    const nested = { ...button, props: {}, children: [{ ...button, props: { onclick: "x" } }] };
    expect(() => exportCode(nested, "elements")).toThrow(/Invalid prop name/);
  });

  it("elements rejects an element family that does not exist", () => {
    expect(() => exportCode({ ...button, family: "Nope" }, "elements")).toThrow();
  });
});

describe("exportCode of a Stack's flexbox props", () => {
  // How a Stack places its children is its props, not its layout: each runtime writes them as
  // the component takes them, and no style for them.
  const row = build({
    c: "Stack",
    props: {
      direction: "row-reverse",
      wrap: "wrap",
      gap: 2,
      rowGap: 4,
      justifyContent: "space-between",
      alignItems: "center",
    },
    kids: [
      { c: "Button", text: "A" },
      { c: "Button", text: "B" },
    ],
  });
  const code = (target: Runtime) => exportCode(renderPlan(row), target);

  it("writes them as props in React, Vue and Svelte", () => {
    expect(code("react")).toContain(
      '<Stack direction="row-reverse" wrap="wrap" gap={2} rowGap={4} justifyContent="space-between" alignItems="center">',
    );
    expect(code("vue")).toContain(
      '<Stack direction="row-reverse" wrap="wrap" :gap=\'2\' :rowGap=\'4\' justifyContent="space-between" alignItems="center">',
    );
    expect(code("svelte")).toContain(
      '<Stack direction="row-reverse" wrap="wrap" gap={2} rowGap={4} justifyContent="space-between" alignItems="center">',
    );
    for (const target of ["react", "vue", "svelte"] as const)
      expect(code(target), target).not.toMatch(/style|align-items|justify-content:/);
  });

  it("writes them as wui-stack's attributes in Elements", () => {
    expect(code("elements")).toContain(
      '<wui-stack direction="row-reverse" wrap="wrap" gap="2" row-gap="4" justify-content="space-between" align-items="center">',
    );
    expect(code("elements")).not.toMatch(/style=/);
  });
});

describe("exportCode", () => {
  /**
   * One node of every catalog name, each under the parents it needs, all in one document; with
   * `target`, of every name that runtime has.
   */
  function everything(target?: Runtime): Document {
    const nodes: DesignNode[] = [{ id: "root", component: "Stack", children: [] }];
    const rootChildren: string[] = [];
    for (const [index, name] of components.entries()) {
      if (target && !(catalog[name].runtimes ?? TARGETS).includes(target)) continue;
      const chain: Component[] = [];
      for (let at: Component | undefined = name; at; at = catalog[at].parent) chain.unshift(at);
      // A part another family renders (a sidebar's item in its submenu) sits inside that family:
      // the chain goes in the part of it that accepts the chain's top.
      const top = chain[0] as Component;
      const host = components.find(
        (part) =>
          catalog[part].part &&
          catalog[part].accepts.includes(top) &&
          chain.some((each) => catalog[each].family === catalog[part].family),
      );
      for (let at = host; at; at = catalog[at].parent) chain.unshift(at);
      let before: Component = "Stack";
      for (const [depth, component] of chain.entries()) {
        const id = `n${index}x${depth}`;
        const [node, ...held] = makeNodes(id, component, "en") as [DesignNode];
        const slot = slotFor(before, component);
        if (slot !== undefined) node.slot = slot;
        const own = Array.isArray(node.children) ? node.children : [];
        if (depth < chain.length - 1) node.children = [...own, `n${index}x${depth + 1}`];
        if (depth === 0) rootChildren.push(id);
        nodes.push(node, ...held);
        before = component;
      }
    }
    (nodes[0] as DesignNode).children = rootChildren;
    return readDocument({ ...createDocument("en", "blank"), nodes });
  }

  it("exports a document holding every catalog name to each target that has them all", () => {
    const doc = everything();
    expect(doc.nodes.length).toBeGreaterThan(components.length);
    const plan = renderPlan(doc);
    expect(exportCode(plan, "react").length).toBeGreaterThan(components.length);
    for (const target of TARGETS) {
      const source = exportCode(renderPlan(everything(target)), target);
      expect(source.length, target).toBeGreaterThan(components.length);
    }
  });

  it("refuses code for a runtime that lacks a node's component, naming each such node", () => {
    const doc = everything();
    const plan = renderPlan(doc);
    const reactOnly = doc.nodes.filter((node) => catalog[node.component].reactOnly);
    expect(reactOnly.map((node) => node.component).sort()).toEqual([
      "Chart",
      "DataTable",
      "Editor",
    ]);
    expect(exportIssues(plan, "react")).toEqual([]);
    for (const target of ["vue", "svelte", "elements"] as const) {
      const issues = exportIssues(plan, target);
      expect(issues.map((issue) => issue.nodeId).sort(), target).toEqual(
        reactOnly.map((node) => node.id).sort(),
      );
      for (const issue of issues) {
        expect(issue).toMatchObject({
          code: "not-in-runtime",
          path: "target",
          severity: "error",
          allowed: ["react"],
        });
        expect(issue.message).toMatch(/is an? (Chart|DataTable|Editor), which is React only/);
      }
      expect(() => exportCode(plan, target)).toThrow(DocumentError);
    }
  });

  it("gives the same code for the same plan", () => {
    for (const target of TARGETS) {
      const plan = renderPlan(everything(target));
      expect(exportCode(plan, target)).toBe(exportCode(plan, target));
    }
  });

  it("ends the React component with a return of the markup", () => {
    const source = code(stack({ c: "Divider" }), "react");
    expect(source).toContain("export default function App()");
    expect(source).toContain("<Stack>");
  });

  it("makes a Vue and a Svelte file with the script before the markup", () => {
    expect(code(stack({ c: "Divider" }), "vue")).toMatch(
      /^<script setup lang="ts">[\s\S]*<template>[\s\S]*<\/template>\n$/,
    );
    expect(code(stack({ c: "Divider" }), "svelte")).toMatch(
      /^<script lang="ts">[\s\S]*<\/script>\n\n<Stack>/,
    );
  });
});

describe("exportCode of the opt-in components", () => {
  /** Parts another family renders (a submenu's items are the sidebar's) need that family around. */
  const foreign = (name: Component) =>
    components.some(
      (part) => catalog[part].owner === name && catalog[part].family !== catalog[name].family,
    );
  const roots = components.filter(
    (name) => catalog[name].optIn && !catalog[name].part && !foreign(name),
  );
  /** A component as the palette adds it, under the root (or in the node it must sit in). */
  function started(name: Component): Document {
    let state = openEditor(createDocument("en", "blank"));
    let where = { parent: "root", index: 0 };
    const holder = catalog[name].parent;
    if (!catalog[name].part && holder !== undefined) {
      for (const command of starter(state.doc, catalog[holder].owner as Component, where))
        state = edit(state, command);
      const node = state.doc.nodes.find((item) => item.component === holder) as DesignNode;
      where = { parent: node.id, index: 0 };
    }
    for (const command of starter(state.doc, name, where)) state = edit(state, command);
    return state.doc;
  }
  const exported = (name: Component, target: Runtime) =>
    exportCode(renderPlan(started(name)), target);

  const targetsOf = (name: Component) => catalog[name].runtimes ?? TARGETS;

  it.each(roots)("%s exports to each runtime that has it, and is refused by the others", (name) => {
    for (const target of TARGETS) {
      if (targetsOf(name).includes(target))
        expect(exported(name, target).length).toBeGreaterThan(0);
      else expect(() => exported(name, target), target).toThrow(/React only/);
    }
  });

  it("merges a trigger's Button into it as each runtime expects", () => {
    expect(exported("Dialog", "react")).toMatch(/<DialogTrigger asChild>\s*<Button>/);
    expect(exported("Dialog", "vue")).toMatch(/<DialogTrigger asChild>\s*<Button>/);
    expect(exported("Dialog", "svelte")).toMatch(
      /<DialogTrigger>\s*\{#snippet child\(\{ props \}\)\}\s*<Button \{\.\.\.props\}>/,
    );
    const elements = exported("Dialog", "elements");
    // Elements has no asChild: the trigger is its own button, holding the Button's text.
    expect(elements).toMatch(/<button data-part="trigger" type="button">Button<\/button>/);
    expect(elements).not.toContain("<wui-button");
    expect(exported("Tooltip", "elements")).toMatch(/<button type="button" data-part="trigger"/);
    // A trigger with no element of its own passes its props on without asking.
    expect(exported("Tooltip", "react")).toMatch(/<TooltipTrigger>\s*<Button>/);
    expect(exported("Tooltip", "svelte")).toContain("{#snippet child({ props })}");
  });

  it("opens a command palette on its element, not on the dialog the element holds", () => {
    let state = openEditor(started("CommandPalette"));
    state = edit(state, { type: "prop", id: "n1", key: "open", value: true });
    const elements = exportCode(renderPlan(state.doc), "elements");
    expect(elements).toMatch(/<wui-command-palette[^>]*\sopen[\s>]/);
    expect(elements).not.toMatch(/<dialog[^>]*\sopen/);
  });

  it("writes a speed dial's actions in the menu Elements' markup asks for", () => {
    expect(exported("SpeedDial", "elements")).toMatch(
      /<div data-part="menu">\s*(<span>\s*)?<button[^>]*data-part="action"/,
    );
    expect(exported("SpeedDial", "react")).not.toContain("SpeedDialMenu");
  });

  it("writes a submenu only inside a sidebar's group, where GenUI's catalog keeps it", () => {
    // Its items are a Sidebar's: each runtime needs the Sidebar around them (React's SidebarItem
    // throws without one), and the catalog says where it sits.
    expect(components.filter(foreign)).toEqual(["SidebarSubMenu"]);
    expect(catalog.SidebarSubMenu.parent).toBe("Sidebar.group");
    for (const target of TARGETS) {
      const code = exported("SidebarSubMenu", target);
      expect(code, target).toMatch(/SidebarSubMenu|wui-sidebar-sub-menu|sub-menu/i);
    }
  });

  it("keeps hostile strings in every text and free string of them inert", () => {
    const dollarBrace = ["$", "{x}"].join("");
    const hostile = `</script><img src=x onerror=1> {{x}} "q" 'a' \`b\` ${dollarBrace}`;
    for (const name of roots) {
      const doc = started(name);
      const nodes = doc.nodes.map((node) => {
        const entry = catalog[node.component];
        const props = { ...node.props };
        for (const field of entry.fields) {
          const { type } = field;
          if (
            type.type === "string" &&
            !type.enum &&
            !type.format &&
            !type.pattern &&
            field.key !== "value"
          )
            props[field.key] = hostile;
        }
        return {
          ...node,
          ...(Object.keys(props).length ? { props } : {}),
          ...(typeof node.children === "string" ? { children: hostile } : {}),
        };
      });
      const plan = renderPlan(readDocument({ ...doc, nodes }));
      for (const target of targetsOf(name)) {
        const source = exportCode(plan, target);
        if (target === "elements") expect(source, name).not.toMatch(/<img|<\/script><img/);
        else
          for (const marker of ["<img", "onerror", "{{x}}", dollarBrace])
            expect(outsideLiterals(source), `${name} ${target}`).not.toContain(marker);
      }
    }
  });
});

describe("exportCode of the AI and ecosystem components", () => {
  const conversation = stack(
    { c: "PromptInput", props: { label: "Ask", name: "q", value: "Hi" } },
    { c: "PromptAttachments" },
    {
      c: "MessageList",
      kids: [
        { c: "Message", props: { role: "user" }, kids: [{ c: "Text", text: "Hello" }] },
        {
          c: "Message",
          props: { role: "assistant" },
          kids: [
            { c: "Reasoning", text: "Because" },
            {
              c: "ToolCall",
              props: { name: "search", status: "awaiting-approval" },
              kids: [
                {
                  c: "Confirmation",
                  slot: "approval",
                  props: { title: "Run it?", status: "pending", details: "rm -rf" },
                  kids: [{ c: "Confirmation.approve" }, { c: "Confirmation.deny" }],
                },
              ],
            },
            {
              c: "Citations",
              kids: [{ c: "Citations.source", props: { sourceId: "1", url: "https://a.test" } }],
            },
          ],
        },
      ],
    },
    { c: "SourceCard", id: "card", props: { url: "https://b.test", title: "B" } },
    { c: "UsageMeter", props: { used: 3, max: 10 } },
  );
  const plan = renderPlan(build(conversation));
  const all = (target: Runtime) => exportCode(plan, target);

  it.each(["react", "vue", "svelte"] as const)(
    "%s imports them from its AI entry, the rest from its root",
    (target) => {
      const source = all(target);
      const ai = imported(source, `${target}/ai`);
      expect(ai).toEqual(
        expect.arrayContaining([
          "PromptInput",
          "PromptInputTextarea",
          "PromptInputToolbar",
          "PromptInputSubmit",
          "PromptAttachmentsPick",
          "MessageList",
          "Message",
          "ReasoningTrigger",
          "ReasoningContent",
          "ToolCall",
          "Confirmation",
          "Citations",
          "CitationSources",
          "SourceCard",
          "UsageMeter",
        ]),
      );
      expect(imported(source, target)).toEqual(["Stack", "Text"]);
      expect([...imported(source, target), ...ai].sort()).toEqual(tagsUsed(source).sort());
    },
  );

  it("writes the parts each adapter writes, in every runtime", () => {
    for (const target of ["react", "vue", "svelte"] as const) {
      const source = all(target);
      expect(source, target).toMatch(
        /<PromptInputTextarea \/>\s*<PromptInputToolbar>\s*<PromptInputSubmit \/>/,
      );
      expect(source, target).toMatch(/<PromptAttachmentsPick \/>\s*<PromptAttachmentsList \/>/);
      expect(source, target).toMatch(/<ReasoningTrigger \/>\s*<ReasoningContent>/);
      expect(source, target).toContain("<CitationSources />");
    }
    const elements = all("elements");
    expect(elements).toMatch(/<textarea data-part="textarea"><\/textarea>/);
    expect(elements).toMatch(/<div data-part="toolbar">\s*<button data-part="submit">/);
    expect(elements).toMatch(/<button data-part="trigger" type="button"><\/button>/);
    expect(elements).toContain("ai/prompt-input");
  });

  it("counts a message list's messages, and cites each source and a card as a source", () => {
    const list = JSON.stringify(plan).match(/"count":(\d+)/);
    expect(list?.[1]).toBe("2");
    expect(all("react")).toContain(
      'sources={[{ sourceId: "1", url: "https://a.test/", type: "source" }]}',
    );
    expect(all("react")).toContain(
      'source={{ url: "https://b.test/", title: "B", type: "source", sourceId: "card" }}',
    );
    expect(all("elements")).toMatch(
      /getElementById\("card"\)\.source = \{[^}]*sourceId: "card" \}/,
    );
  });

  it("fills a tool call's approval and a confirmation's details, and draws no approve node", () => {
    expect(all("react")).toMatch(
      /<ToolCall [^>]*approval=\{<Confirmation [^>]*details=\{"rm -rf"\}/,
    );
    expect(all("vue")).toMatch(/<template #approval>\s*<Confirmation[^>]*>\s*<template #details>/);
    expect(all("svelte")).toMatch(
      /\{#snippet approval\(\)\}\s*<Confirmation[^>]*>\s*\{#snippet details\(\)\}/,
    );
    expect(all("elements")).toMatch(
      /<span slot="approval">\s*<wui-confirmation[^>]*>\s*<span slot="details">rm -rf<\/span>/,
    );
    for (const target of TARGETS)
      expect(all(target)).not.toMatch(/ConfirmationApprove|data-part="approve"/);
  });

  const chart = (kind: string) =>
    stack({
      c: "Chart",
      props: {
        kind,
        data: [
          { month: "Jan", sales: 3, cost: 1 },
          { month: "Feb", sales: 5, cost: 2 },
        ],
        dataKeys: ["sales", "cost"],
        xKey: "month",
      },
    });

  it("draws a chart with the export its kind picks, from React's chart entry", () => {
    const bar = code(chart("bar"), "react");
    expect(imported(bar, "react/chart")).toEqual(["BarChart"]);
    expect(bar).toMatch(
      /<BarChart data=\{\[[^\]]*\]\} dataKeys=\{\["sales", "cost"\]\} xKey="month" \/>/,
    );
    expect(bar).not.toContain("kind=");
    const pie = code(chart("pie"), "react");
    expect(imported(pie, "react/chart")).toEqual(["PieChart"]);
    expect(pie).toContain('data={[{ name: "Jan", value: 3 }, { name: "Feb", value: 5 }]}');
    expect(code(chart("radar"), "react")).toMatch(/<RadarChart [^>]*angleKey="month"/);
    expect(code(chart("donut"), "react")).toContain("<DonutChart");
  });

  it("writes a table and an editor from their own React entries, and nothing else", () => {
    const table = code(
      stack({
        c: "DataTable",
        props: {
          data: [{ name: "Ada", age: 36 }],
          columns: [{ accessorKey: "name", header: "Name" }],
        },
      }),
      "react",
    );
    expect(imported(table, "react/data-table")).toEqual(["DataTable"]);
    expect(table).toContain('columns={[{ accessorKey: "name", header: "Name" }]}');
    const editor = code(stack({ c: "Editor", props: { label: "Notes" } }), "react");
    expect(imported(editor, "react/editor")).toEqual(["Editor"]);
    for (const target of ["vue", "svelte", "elements"] as const)
      expect(() => code(chart("bar"), target), target).toThrow(
        /"n1" is a Chart, which is React only/,
      );
  });
});

describe("exportCode with rows", () => {
  const dollarBrace = ["$", "{x}"].join("");
  const hostile = `</script><img src=x onerror=1> {{x}} "q" 'a' \`b\` ${dollarBrace} \\ \u2028 */ //`;
  const rows = [
    { [hostile]: hostile, plain: 1.5, yes: true, none: null, "a-b": "x" },
    { [hostile]: "", plain: -2, yes: false, none: null, "a-b": hostile },
  ];
  const columns = [{ accessorKey: hostile, header: hostile, enableSorting: false, size: 120 }];
  const doc = stack(
    { c: "DataTable", props: { data: rows, columns } },
    { c: "Chart", props: { kind: "bar", data: rows, dataKeys: ["plain"], xKey: hostile } },
  );

  /** The props each element of the React code is made with, the code run as TSX compiles it. */
  function rendered(source: string) {
    const out = ts.transpileModule(source, {
      fileName: "Design.tsx",
      reportDiagnostics: true,
      compilerOptions: {
        jsx: ts.JsxEmit.React,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    });
    expect(out.diagnostics?.map((each) => each.messageText) ?? []).toEqual([]);
    const made: { type: unknown; props: Record<string, unknown> }[] = [];
    const React = {
      createElement: (type: unknown, props: Record<string, unknown> | null) => {
        made.push({ type, props: props ?? {} });
        return null;
      },
      Fragment: "Fragment",
    };
    // Every imported component is its own name.
    const modules = new Proxy({}, { get: (_, name) => (name === "__esModule" ? false : name) });
    const module = { exports: {} as Record<string, unknown> };
    new Function("require", "module", "exports", "React", out.outputText)(
      (name: string) => (name === "react" ? React : modules),
      module,
      module.exports,
      React,
    );
    for (const each of Object.values(module.exports))
      if (typeof each === "function") (each as () => unknown)();
    return made;
  }

  it("prints them as TSX that compiles and gives back the document's rows", () => {
    const source = code(doc, "react");
    const made = rendered(source);
    const table = made.find((each) => each.type === "DataTable");
    expect(table?.props).toMatchObject({ data: rows, columns });
    const chart = made.find((each) => each.type === "BarChart");
    expect(chart?.props).toMatchObject({ data: rows, xKey: hostile });
  });

  it("keeps the rows' keys and text inside string literals", () => {
    const source = code(doc, "react");
    const bare = outsideLiterals(source);
    for (const marker of ["<img", "onerror", "{{x}}", dollarBrace, "`", "</script>", "*/"])
      expect(bare, marker).not.toContain(marker);
  });
});
