import { describe, expect, it } from "vitest";
import { ALL_COMPONENTS, createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { describeCatalog } from "../describe";
import { extendedCatalog, OPT_IN_COMPONENTS } from "../extended";
import type { GenNodeInput } from "../format";
import { documentSchema } from "../schema";
import { validateDocument } from "../validate";

/*
 * The opt-in components beyond the overlays (`exposure.test.ts`): the default catalog does not know
 * them, each carries its risk, and each structural refusal is refused.
 */

const GROUP_A = [
  "Spacer",
  "AspectRatio",
  "AvatarGroup",
  "VisuallyHidden",
  "Label",
  "SearchInput",
  "TooltipProvider",
  "Portal",
];
const GROUP_B = ["Breadcrumb", "AppBar", "BottomNav", "Sidebar", "SidebarSubMenu", "SpeedDial"];
const GROUP_C = ["CommandPalette", "Toast", "Toaster", "FileUpload", "InputOTP"];
const NAMES = [...GROUP_A, ...GROUP_B, ...GROUP_C];

const catalog = createCatalog({
  extend: extendedCatalog,
  components: [...DEFAULT_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
  preview: true,
  actions: { go: { description: "Go there." }, pick: { description: "Pick it." } },
});

const codes = (nodes: GenNodeInput[]) =>
  validateDocument({ version: 1, root: nodes[0]?.id ?? "root", nodes }, catalog).errors.map(
    (error) => `${error.code} ${error.path}`,
  );

describe("the other opt-in components", () => {
  it("are unknown to the default catalog, and carry the risk a host takes on", () => {
    const standard = createCatalog();
    for (const name of NAMES) {
      expect(DEFAULT_COMPONENTS).not.toContain(name);
      expect(ALL_COMPONENTS).not.toContain(name);
      expect(standard.components.has(name), name).toBe(false);
      expect(OPT_IN_COMPONENTS[name], name).toMatch(/\S/);
      expect(catalog.components.get(name)?.optIn?.risk).toBe(OPT_IN_COMPONENTS[name]);
      expect(
        validateDocument(
          { version: 1, root: "r", nodes: [{ id: "r", component: name }] },
          standard,
        ).errors.map((error) => error.code),
      ).toContain("unknown-component");
    }
  });
});

describe("group A structure", () => {
  it("holds an AspectRatio to exactly one child", () => {
    const frame = (children: string[]): GenNodeInput[] => [
      { id: "root", component: "AspectRatio", children },
      { id: "a", component: "Text", children: "A" },
      { id: "b", component: "Text", children: "B" },
    ];
    expect(codes(frame(["a"]))).toEqual(["unreachable nodes.b"]);
    expect(codes(frame(["a", "b"]))).toEqual([
      "invalid-children nodes.root.children",
      "unreachable nodes.b",
    ]);
    expect(codes(frame([]))).toContain("invalid-children nodes.root.children");
  });

  it("lets an AvatarGroup hold Avatars only", () => {
    expect(
      codes([
        { id: "root", component: "AvatarGroup", children: ["a"] },
        { id: "a", component: "Text", children: "Ada" },
      ]),
    ).toEqual(["disallowed-child nodes.root.children", "unreachable nodes.a"]);
  });

  it("gives a Label no way to point at a control by id", () => {
    expect(
      codes([{ id: "root", component: "Label", props: { htmlFor: "x" }, children: "Name" }]),
    ).toEqual(["unknown-prop nodes.root.props.htmlFor"]);
  });

  it("keeps a Portal's place, a SearchInput's type and purpose out of a document", () => {
    for (const prop of ["container", "disabled"]) {
      expect(
        codes([{ id: "root", component: "Portal", props: { [prop]: "body" }, children: [] }]),
      ).toEqual([expect.stringContaining("nodes.root.props")]);
    }
    for (const prop of ["type", "purpose"]) {
      expect(
        codes([{ id: "root", component: "SearchInput", props: { [prop]: "password" } }]),
      ).toEqual([`unknown-prop nodes.root.props.${prop}`]);
    }
  });

  it("limits what a document may set to bounds", () => {
    expect(
      codes([{ id: "root", component: "AvatarGroup", props: { max: 99 }, children: [] }]),
    ).toEqual(["invalid-prop nodes.root.props.max"]);
    expect(
      codes([
        { id: "root", component: "AspectRatio", props: { ratio: 0 }, children: ["a"] },
        { id: "a", component: "Text", children: "A" },
      ]),
    ).toEqual(["invalid-prop nodes.root.props.ratio"]);
  });
});

describe("group B structure", () => {
  it("keeps an AppBar from pinning itself to the screen", () => {
    expect(
      codes([{ id: "root", component: "AppBar", props: { position: "fixed" }, children: [] }]),
    ).toEqual(["invalid-prop nodes.root.props.position"]);
  });

  it("puts links in the nav, and refuses a nav without its label", () => {
    const bar = (nav: GenNodeInput): GenNodeInput[] => [
      { id: "root", component: "AppBar", children: ["n"] },
      nav,
      { id: "l", component: "AppBar.link", children: "Home" },
    ];
    const named = { id: "n", component: "AppBar.nav", props: { label: "Main" }, children: ["l"] };
    expect(codes(bar(named))).toEqual([]);
    expect(codes(bar({ id: "n", component: "AppBar.nav", children: ["l"] }))).toEqual([
      "missing-prop nodes.n.props.label",
    ]);
    // A link sits in its nav, not beside it.
    expect(
      codes([
        { id: "root", component: "AppBar", children: ["l"] },
        { id: "l", component: "AppBar.link", children: "Home" },
      ]),
    ).toEqual(["disallowed-child nodes.root.children", "unreachable nodes.l"]);
  });

  it("gives a navigation item an action, and only a declared one", () => {
    const nav = (action: string): GenNodeInput[] => [
      { id: "root", component: "BottomNav", children: ["i"] },
      {
        id: "i",
        component: "BottomNav.item",
        props: { label: "Home" },
        on: { press: { action } },
      },
    ];
    expect(codes(nav("go"))).toEqual([]);
    expect(codes(nav("wipe"))).toEqual(["unknown-action nodes.i.on.press.action"]);
    expect(
      codes([
        { id: "root", component: "BottomNav", children: ["i"] },
        { id: "i", component: "BottomNav.item" },
      ]),
    ).toEqual(["missing-prop nodes.i.props.label"]);
  });

  it("keeps a Sidebar's items in a group, and names the Sidebar", () => {
    expect(
      codes([
        { id: "root", component: "Sidebar", props: { label: "Site" }, children: ["i"] },
        { id: "i", component: "Sidebar.item", children: "Home" },
      ]),
    ).toEqual(["disallowed-child nodes.root.children", "unreachable nodes.i"]);
    // Its groups are in its body, between header and footer.
    expect(
      codes([
        { id: "root", component: "Sidebar", props: { label: "Site" }, children: ["g"] },
        { id: "g", component: "Sidebar.group", children: [] },
      ]),
    ).toEqual(["disallowed-child nodes.root.children", "unreachable nodes.g"]);
    expect(codes([{ id: "root", component: "Sidebar", children: [] }])).toEqual([
      "missing-prop nodes.root.props.label",
    ]);
    const menu = (item: string): GenNodeInput[] => [
      { id: "root", component: "Stack", children: ["sm"] },
      { id: "sm", component: "SidebarSubMenu", props: { label: "More" }, children: ["i"] },
      { id: "i", component: item, children: "Home" },
    ];
    expect(codes(menu("Sidebar.item"))).toEqual([
      "disallowed-child nodes.root.children",
      "unreachable nodes.sm",
      "unreachable nodes.i",
    ]);
  });

  it("keeps a SidebarSubMenu inside a Sidebar's group, from its catalog data", () => {
    const entry = catalog.components.get("SidebarSubMenu");
    expect(entry?.parent).toBe("Sidebar.group");
    expect(entry?.part).toBeUndefined();
    // Only what names it holds it: it is in no `@kind` group.
    expect(catalog.components.get("Stack")?.accepts.has("SidebarSubMenu")).toBe(false);
    expect(catalog.components.get("Sidebar.group")?.accepts.has("SidebarSubMenu")).toBe(true);
    const sidebar = (holder: GenNodeInput[]): GenNodeInput[] => [
      { id: "root", component: "Sidebar", props: { label: "Site" }, children: ["b"] },
      { id: "b", component: "Sidebar.content", children: ["g"] },
      { id: "g", component: "Sidebar.group", children: ["sm"] },
      ...holder,
    ];
    const subMenu: GenNodeInput[] = [
      { id: "sm", component: "SidebarSubMenu", props: { label: "More" }, children: ["i"] },
      { id: "i", component: "SidebarSubMenu.item", children: "Archive" },
    ];
    expect(codes(sidebar(subMenu))).toEqual([]);
    const inStack = validateDocument(
      {
        version: 1,
        root: "root",
        nodes: [{ id: "root", component: "Stack", children: ["sm"] }, ...subMenu],
      },
      catalog,
    ).errors;
    expect(inStack[0]).toMatchObject({ code: "disallowed-child", nodeId: "root" });
    expect(inStack[0]?.message).toContain("SidebarSubMenu goes directly in Sidebar.group");
    const asRoot = validateDocument({ version: 1, root: "sm", nodes: subMenu }, catalog).errors;
    expect(asRoot.map((error) => `${error.code} ${error.path}`)).toEqual(["disallowed-child root"]);
    expect(asRoot[0]?.message).toContain("a component that must sit in Sidebar.group");
    // The prompt says where it goes; a catalog without it says nothing of it.
    expect(describeCatalog(catalog)).toContain("SidebarSubMenu (in Sidebar.group)");
    expect(describeCatalog(createCatalog())).not.toContain("SidebarSubMenu");
  });

  it("takes no icon, nor a current page a document could set against the bar", () => {
    for (const [component, prop] of [
      ["SpeedDial", "icon"],
      ["BottomNav", "value"],
    ] as const) {
      expect(codes([{ id: "root", component, props: { [prop]: "x" }, children: [] }])).toEqual([
        `unknown-prop nodes.root.props.${prop}`,
      ]);
    }
    expect(
      codes([
        { id: "root", component: "Sidebar", props: { label: "Site" }, children: ["b"] },
        { id: "b", component: "Sidebar.content", children: ["g"] },
        { id: "g", component: "Sidebar.group", children: ["sm"] },
        {
          id: "sm",
          component: "SidebarSubMenu",
          props: { label: "More", icon: "x" },
          children: [],
        },
      ]),
    ).toEqual(["unknown-prop nodes.sm.props.icon"]);
  });
});

describe("group C structure", () => {
  it("makes a palette of commands, each with an action a host declared", () => {
    const palette = (action: string): GenNodeInput[] => [
      { id: "root", component: "CommandPalette", props: { open: true }, children: ["c"] },
      {
        id: "c",
        component: "CommandPalette.item",
        props: { label: "Go home" },
        on: { press: { action } },
      },
    ];
    expect(codes(palette("go"))).toEqual([]);
    expect(codes(palette("wipe"))).toEqual(["unknown-action nodes.c.on.press.action"]);
    expect(
      codes([
        { id: "root", component: "CommandPalette", children: ["c"] },
        { id: "c", component: "CommandPalette.item" },
      ]),
    ).toEqual(["missing-prop nodes.c.props.label"]);
  });

  it("keeps a palette's place, its loading and its icons out of a document", () => {
    for (const prop of ["to", "inline", "loading", "items", "recent"]) {
      expect(
        codes([{ id: "root", component: "CommandPalette", props: { [prop]: "x" }, children: [] }]),
      ).toEqual([`unknown-prop nodes.root.props.${prop}`]);
    }
    expect(
      codes([
        { id: "root", component: "CommandPalette", children: ["c"] },
        { id: "c", component: "CommandPalette.item", props: { label: "A", icon: "star" } },
      ]),
    ).toEqual(["unknown-prop nodes.c.props.icon"]);
  });

  it("takes no files, no queue and no stack place for a toast", () => {
    for (const [component, prop] of [
      ["FileUpload", "files"],
      ["FileUpload", "progress"],
      ["Toast", "index"],
      ["Toast", "expanded"],
      ["Toaster", "queue"],
      ["InputOTP", "pattern"],
    ] as const) {
      expect(codes([{ id: "root", component, props: { [prop]: "x" } }])).toEqual([
        `unknown-prop nodes.root.props.${prop}`,
      ]);
    }
  });

  it("gives a toast's action its press event, and no other", () => {
    expect(
      codes([
        {
          id: "root",
          component: "Toast",
          props: { title: "Saved", actionLabel: "Undo" },
          on: { press: { action: "go" } },
        },
      ]),
    ).toEqual([]);
    expect(codes([{ id: "root", component: "Toast", on: { change: { action: "go" } } }])).toEqual([
      "invalid-event nodes.root.on.change",
    ]);
  });

  it("bounds an OTP's length and groups", () => {
    expect(codes([{ id: "root", component: "InputOTP", props: { length: 40 } }])).toEqual([
      "invalid-prop nodes.root.props.length",
    ]);
    expect(
      codes([{ id: "root", component: "InputOTP", props: { length: 6, groups: [3, 3] } }]),
    ).toEqual([]);
  });
});

/** The AI components (preview), opted in like the rest: `react-ai.test.tsx` draws them. */
const AI_NAMES = [
  "Citations",
  "CodeBlock",
  "Confirmation",
  "Message",
  "MessageFeedback",
  "MessageList",
  "PromptAttachments",
  "PromptInput",
  "PromptSuggestions",
  "Reasoning",
  "ResponseError",
  "SourceCard",
  "StreamingText",
  "TaskList",
  "ToolCall",
  "WorkingStatus",
];

describe("the whole opt-in catalog", () => {
  it("holds the overlays and every component named above, each with its risk", () => {
    expect(Object.keys(OPT_IN_COMPONENTS).sort()).toEqual(
      [
        "Dialog",
        "Drawer",
        "Popover",
        "Tooltip",
        "Menu",
        ...NAMES,
        ...AI_NAMES,
        "Form",
        "Editor",
        "DataTable",
        "Chart",
      ].sort(),
    );
  });

  it("describes itself to a model and gives a JSON schema, naming each risk once", () => {
    const prompt = describeCatalog(catalog);
    expect(prompt.split("Opt-in, mind the risk").length - 1).toBe(
      Object.keys(OPT_IN_COMPONENTS).length,
    );
    expect(Object.keys(documentSchema(catalog) as object).length).toBeGreaterThan(0);
  });
});
