// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionHandler } from "../actions";
import { createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { extendedCatalog, OPT_IN_COMPONENTS } from "../extended";
import type { GenDocumentInput, GenNodeInput, JsonObject } from "../format";
import { GenUI } from "../react";
import { adapters } from "../react/adapters";
import { chartAdapters, chartComponents } from "../react/chart";
import { dataTableAdapters, dataTableComponents } from "../react/data-table";
import { editorAdapters, editorComponents } from "../react/editor";
import { extendedAdapters, extendedComponents } from "../react/extended";
import { standardComponents } from "../react/standard";
import { validateDocument } from "../validate";

/*
 * The opt-in components beyond the overlays (`react-overlays.test.tsx`), by group: each draws from
 * a minimal document, marks what it draws with its node, and does what it is for.
 */

afterEach(cleanup);

const catalog = createCatalog({
  extend: extendedCatalog,
  components: [...DEFAULT_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
  preview: true,
  actions: { go: { description: "Go there." }, pick: { description: "Pick it." } },
});
const components = {
  ...standardComponents,
  ...extendedComponents,
  ...editorComponents,
  ...dataTableComponents,
  ...chartComponents,
};

const doc = (nodes: GenNodeInput[], data?: JsonObject): GenDocumentInput => ({
  version: 1,
  root: "page",
  nodes: [{ id: "page", component: "Stack", children: [nodes[0]?.id ?? ""] }, ...nodes],
  ...(data === undefined ? {} : { data }),
});
const view = (
  nodes: GenNodeInput[],
  options: {
    actions?: Record<string, ActionHandler>;
    data?: JsonObject;
    onDataChange?: () => void;
  } = {},
) =>
  render(
    <GenUI
      catalog={catalog}
      components={components}
      adapters={extendedAdapters}
      actions={options.actions ?? {}}
      document={doc(nodes, options.data)}
      {...(options.onDataChange === undefined ? {} : { onDataChange: options.onDataChange })}
      label="Generated"
    />,
  );
/** The element a node draws, wherever it renders (an overlay's content is in a portal). */
const drawn = (id: string) => document.querySelector(`[data-genui-node="${id}"]`);

describe("opt-in components", () => {
  it("draws every component of the opt-in catalog with the standard and extended maps", () => {
    for (const name of catalog.components.keys()) {
      const adapter =
        adapters[name] ??
        extendedAdapters[name] ??
        editorAdapters[name] ??
        dataTableAdapters[name] ??
        chartAdapters[name];
      expect(adapter, name).toBeDefined();
      for (const uses of adapter?.uses ?? []) expect(components[uses], uses).toBeDefined();
    }
  });
});

describe("group A: small and structural", () => {
  it("draws a Spacer as an empty, hidden element", () => {
    view([{ id: "s", component: "Spacer" }]);
    expect(drawn("s")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("holds an AspectRatio's one child to its ratio", () => {
    view([
      { id: "a", component: "AspectRatio", props: { ratio: 2 }, children: ["t"] },
      { id: "t", component: "Text", children: "Framed" },
    ]);
    expect((drawn("a") as HTMLElement).style.aspectRatio).toBe("2");
    expect(drawn("t")?.textContent).toBe("Framed");
  });

  it("counts the Avatars of an AvatarGroup past its max", () => {
    view([
      { id: "g", component: "AvatarGroup", props: { max: 2 }, children: ["a", "b", "c"] },
      { id: "a", component: "Avatar", props: { name: "Ada Lovelace" } },
      { id: "b", component: "Avatar", props: { name: "Grace Hopper" } },
      { id: "c", component: "Avatar", props: { name: "Alan Turing" } },
    ]);
    expect(drawn("g")?.textContent).toContain("+1");
    // The Avatars past max are not drawn: the count stands for them.
    expect(["a", "b", "c"].map((id) => drawn(id) !== null)).toEqual([true, true, false]);
  });

  it("draws a VisuallyHidden's text for assistive technology only", () => {
    view([{ id: "v", component: "VisuallyHidden", children: "Skip to results" }]);
    expect(drawn("v")?.textContent).toBe("Skip to results");
    expect(drawn("v")?.className).toContain("wui-sr-only");
  });

  it("names the control inside a Label, with no id from the document", () => {
    view([
      { id: "l", component: "Label", props: { required: true }, children: ["t", "i"] },
      { id: "t", component: "Text", children: "Your name" },
      { id: "i", component: "Input", bind: { value: "/name" } },
    ]);
    expect(drawn("l")?.tagName).toBe("LABEL");
    expect(screen.getByLabelText(/Your name/).getAttribute("data-genui-node")).toBe("i");
  });

  it("draws a lone Label as text that names nothing", () => {
    view([{ id: "l", component: "Label", props: { size: "sm" }, children: "Name" }]);
    expect(drawn("l")?.textContent).toBe("Name");
    expect(drawn("l")?.getAttribute("for")).toBeNull();
  });

  it("types into a SearchInput and clears it, the state following", () => {
    const onDataChange = vi.fn();
    view(
      [{ id: "s", component: "SearchInput", props: { label: "Search" }, bind: { value: "/q" } }],
      {
        data: { q: "" },
        onDataChange,
      },
    );
    const input = screen.getByRole("searchbox", { name: "Search" }) as HTMLInputElement;
    expect(input.getAttribute("data-genui-node")).toBe("s");
    fireEvent.change(input, { target: { value: "weiui" } });
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ q: "weiui" }));
    expect(input.value).toBe("weiui");
  });

  it("wraps what a TooltipProvider holds, a Tooltip inside it still opens", () => {
    vi.useFakeTimers();
    try {
      view([
        { id: "p", component: "TooltipProvider", props: { openDelay: 0 }, children: ["o"] },
        { id: "o", component: "Tooltip", children: ["t", "c"] },
        { id: "t", component: "Tooltip.trigger", children: ["b"] },
        { id: "b", component: "Button", children: "Save" },
        { id: "c", component: "Tooltip.content", children: "Saves a copy" },
      ]);
      expect(drawn("p")).not.toBeNull();
      act(() => {
        fireEvent.focus(screen.getByRole("button", { name: "Save" }));
        vi.runAllTimers();
      });
      expect(drawn("c")?.textContent).toBe("Saves a copy");
    } finally {
      vi.useRealTimers();
    }
  });

  it("draws a Portal's content outside the document's own place", () => {
    const { container } = view([
      { id: "p", component: "Portal", children: ["t"] },
      { id: "t", component: "Text", children: "Elsewhere" },
    ]);
    expect(drawn("p")).not.toBeNull();
    expect(drawn("t")?.textContent).toBe("Elsewhere");
    expect(container.contains(drawn("t"))).toBe(false);
  });
});

describe("group B: navigation and page chrome", () => {
  it("draws a Breadcrumb's trail, marks each part, and shortens it to maxItems", () => {
    const trail = (props: JsonObject): GenNodeInput[] => [
      { id: "b", component: "Breadcrumb", props, children: ["i1", "s1", "i2", "s2", "i3"] },
      { id: "i1", component: "Breadcrumb.item", children: ["l1"] },
      { id: "l1", component: "Link", props: { href: "https://example.com/" }, children: "Home" },
      { id: "s1", component: "Breadcrumb.separator" },
      { id: "i2", component: "Breadcrumb.item", children: ["l2"] },
      { id: "l2", component: "Link", props: { href: "https://example.com/a" }, children: "Docs" },
      { id: "s2", component: "Breadcrumb.separator" },
      { id: "i3", component: "Breadcrumb.item", props: { active: true }, children: "Guide" },
    ];
    view(trail({}));
    expect(drawn("b")?.tagName).toBe("NAV");
    expect(drawn("i3")?.getAttribute("aria-current")).toBe("page");
    expect(drawn("s1")?.getAttribute("aria-hidden")).toBe("true");
    expect(drawn("l1")?.getAttribute("href")).toBe("https://example.com/");
    cleanup();
    view(trail({ maxItems: 2 }));
    expect(screen.getAllByRole("listitem").length).toBeLessThan(4);
    expect(drawn("i3")).not.toBeNull();
  });

  it("runs an AppBar link's action, the nav named by its label", () => {
    const go = vi.fn();
    view(
      [
        {
          id: "a",
          component: "AppBar",
          props: { position: "static" },
          children: ["br", "n", "ac"],
        },
        { id: "br", component: "AppBar.brand", children: "Acme" },
        { id: "n", component: "AppBar.nav", props: { label: "Main" }, children: ["l1", "l2"] },
        { id: "l1", component: "AppBar.link", props: { active: true }, children: "Home" },
        { id: "l2", component: "AppBar.link", on: { press: { action: "go" } }, children: "Docs" },
        { id: "ac", component: "AppBar.actions", children: ["b"] },
        { id: "b", component: "Button", children: "Sign in" },
      ],
      { actions: { go } },
    );
    expect(drawn("a")?.tagName).toBe("HEADER");
    expect(screen.getByRole("navigation", { name: "Main" }).getAttribute("data-genui-node")).toBe(
      "n",
    );
    expect(drawn("l1")?.getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    expect(go).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "l2" }));
    expect(drawn("br")?.textContent).toBe("Acme");
  });

  it("makes a BottomNav item current when pressed, and runs its action", () => {
    const go = vi.fn();
    view(
      [
        { id: "n", component: "BottomNav", props: { defaultValue: "home" }, children: ["h", "s"] },
        { id: "h", component: "BottomNav.item", props: { label: "Home", value: "home" } },
        {
          id: "s",
          component: "BottomNav.item",
          props: { label: "Search", value: "search" },
          on: { press: { action: "go" } },
        },
      ],
      { actions: { go } },
    );
    expect(drawn("n")?.tagName).toBe("NAV");
    expect(drawn("h")?.getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(drawn("s")?.getAttribute("aria-current")).toBe("page");
    expect(drawn("h")?.getAttribute("aria-current")).toBeNull();
    expect(go).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "s" }));
  });

  it("collapses a Sidebar by its state, opens a submenu, and runs the items' actions", () => {
    const go = vi.fn();
    const onDataChange = vi.fn();
    view(
      [
        {
          id: "sb",
          component: "Sidebar",
          props: { label: "Site" },
          bind: { collapsed: "/collapsed" },
          children: ["tr", "b"],
        },
        { id: "tr", component: "Sidebar.trigger" },
        { id: "b", component: "Sidebar.content", children: ["g"] },
        { id: "g", component: "Sidebar.group", children: ["i1", "sm"] },
        { id: "i1", component: "Sidebar.item", on: { press: { action: "go" } }, children: "Home" },
        { id: "sm", component: "SidebarSubMenu", props: { label: "More" }, children: ["i2"] },
        {
          id: "i2",
          component: "SidebarSubMenu.item",
          on: { press: { action: "go" } },
          children: "Tags",
        },
      ],
      { actions: { go }, data: { collapsed: false }, onDataChange },
    );
    expect(drawn("sb")?.tagName).toBe("ASIDE");
    expect(drawn("sb")?.getAttribute("aria-label")).toBe("Site");
    fireEvent.click(drawn("i1") as HTMLElement);
    expect(go).toHaveBeenLastCalledWith({}, expect.objectContaining({ nodeId: "i1" }));
    expect(drawn("i2")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.click(drawn("i2") as HTMLElement);
    expect(go).toHaveBeenLastCalledWith({}, expect.objectContaining({ nodeId: "i2" }));
    fireEvent.click(drawn("tr") as HTMLElement);
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ collapsed: true }));
  });

  it("draws a Sidebar's header, content and footer, each group named by its label", () => {
    const go = vi.fn();
    const nodes: GenNodeInput[] = [
      {
        id: "sb",
        component: "Sidebar",
        props: { label: "Site" },
        children: ["hd", "ct", "ft"],
      },
      { id: "hd", component: "Sidebar.header", children: "Acme" },
      { id: "ct", component: "Sidebar.content", children: ["g"] },
      { id: "g", component: "Sidebar.group", children: ["gl", "i1"] },
      { id: "gl", component: "Sidebar.groupLabel", children: "Overview" },
      { id: "i1", component: "Sidebar.item", on: { press: { action: "go" } }, children: "Home" },
      { id: "ft", component: "Sidebar.footer", children: "v1.0" },
    ];
    expect(validateDocument(doc(nodes), catalog).errors).toEqual([]);
    view(nodes, { actions: { go } });
    expect(drawn("hd")?.textContent).toBe("Acme");
    expect(drawn("ft")?.textContent).toBe("v1.0");
    expect(drawn("ct")?.contains(drawn("g"))).toBe(true);
    expect(drawn("g")?.getAttribute("aria-labelledby")).toBe(drawn("gl")?.id);
    fireEvent.click(drawn("i1") as HTMLElement);
    expect(go).toHaveBeenLastCalledWith({}, expect.objectContaining({ nodeId: "i1" }));
    const stray = validateDocument(
      doc([
        { id: "sb", component: "Sidebar", props: { label: "Site" }, children: ["ct"] },
        { id: "ct", component: "Sidebar.content", children: ["gl"] },
        { id: "gl", component: "Sidebar.groupLabel", children: "Overview" },
      ]),
      catalog,
    ).errors;
    expect(stray.map((error) => error.code)).toContain("disallowed-child");
  });

  it("opens a SpeedDial and runs an action, each action marked with its node", () => {
    const pick = vi.fn();
    view(
      [
        {
          id: "d",
          component: "SpeedDial",
          props: { label: "Create" },
          children: ["a1", "a2"],
        },
        { id: "a1", component: "SpeedDial.action", props: { label: "New note" }, children: "N" },
        {
          id: "a2",
          component: "SpeedDial.action",
          props: { label: "New file" },
          on: { press: { action: "pick" } },
          children: "F",
        },
      ],
      { actions: { pick } },
    );
    expect(drawn("a1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open actions" }));
    expect(["a1", "a2"].map((id) => drawn(id)?.getAttribute("title"))).toEqual([
      "New note",
      "New file",
    ]);
    fireEvent.click(drawn("a2") as HTMLElement);
    expect(pick).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "a2" }));
  });
});

describe("group C: the awkward ones", () => {
  it("shows a CommandPalette when its state is open, and runs a command's action", () => {
    const go = vi.fn();
    const onDataChange = vi.fn();
    view(
      [
        {
          id: "p",
          component: "CommandPalette",
          props: { label: "Commands" },
          bind: { open: "/palette" },
          children: ["c1", "c2"],
        },
        { id: "c1", component: "CommandPalette.item", props: { label: "Go home", group: "Pages" } },
        {
          id: "c2",
          component: "CommandPalette.item",
          props: { label: "Open docs" },
          on: { press: { action: "go" } },
        },
      ],
      { actions: { go }, data: { palette: true }, onDataChange },
    );
    expect(drawn("p")?.tagName).toBe("DIALOG");
    const options = screen.getAllByRole("option", { hidden: true });
    expect(options.map((option) => option.textContent)).toEqual(["Go home", "Open docs"]);
    fireEvent.click(options[1] as HTMLElement);
    expect(go).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "c2" }));
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ palette: false }));
    expect(drawn("p")).toBeNull();
  });

  it("keeps a CommandPalette closed until its state says open", () => {
    view(
      [
        {
          id: "p",
          component: "CommandPalette",
          bind: { open: "/palette" },
          children: ["c"],
        },
        { id: "c", component: "CommandPalette.item", props: { label: "Go home" } },
      ],
      { data: { palette: false } },
    );
    expect(drawn("p")).toBeNull();
  });

  it("draws a Toast in place, runs its action, and removes it when closed", () => {
    const pick = vi.fn();
    view(
      [
        {
          id: "t",
          component: "Toast",
          props: { title: "Saved", description: "Your changes are in.", actionLabel: "Undo" },
          on: { press: { action: "pick" } },
        },
      ],
      { actions: { pick } },
    );
    expect(drawn("t")?.textContent).toContain("Saved");
    expect(drawn("t")?.textContent).toContain("Your changes are in.");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(pick).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "t" }));
    expect(drawn("t")).toBeNull();
  });

  it("removes a Toast with its close button, and after its duration", () => {
    vi.useFakeTimers();
    try {
      view([{ id: "t", component: "Toast", props: { title: "Closing" } }]);
      fireEvent.click(screen.getByRole("button", { name: /close|dismiss/i }));
      expect(drawn("t")).toBeNull();
      cleanup();
      view([{ id: "t", component: "Toast", props: { title: "Timed", duration: 1000 } }]);
      expect(drawn("t")).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(drawn("t")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("draws a Toaster as the region its toasts appear in", () => {
    view([{ id: "r", component: "Toaster", props: { position: "top-center" } }]);
    expect(drawn("r")?.className).toContain("wui-toaster--top-center");
  });

  it("draws a FileUpload and says only that the person chose files", () => {
    const pick = vi.fn();
    view(
      [
        {
          id: "f",
          component: "FileUpload",
          props: { label: "Attachments", accept: ".txt", multiple: true },
          on: { change: { action: "pick" } },
        },
      ],
      { actions: { pick } },
    );
    expect(drawn("f")).not.toBeNull();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.accept).toBe(".txt");
    const file = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(pick).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "f" }));
    expect(JSON.stringify(pick.mock.calls)).not.toContain("notes.txt");
  });

  it("takes an InputOTP's code as its bound value", () => {
    const onDataChange = vi.fn();
    view(
      [
        {
          id: "o",
          component: "InputOTP",
          props: { length: 4, label: "Code" },
          bind: { value: "/code" },
        },
      ],
      { data: { code: "" }, onDataChange },
    );
    expect(drawn("o")?.getAttribute("aria-label")).toBe("Code");
    const boxes = screen.getAllByRole("textbox");
    expect(boxes).toHaveLength(4);
    fireEvent.input(boxes[0] as HTMLElement, { target: { value: "7" } });
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ code: "7" }));
  });
});
