// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { extendedCatalog, OPT_IN_COMPONENTS } from "../extended";
import type { GenDocumentInput, GenNodeInput } from "../format";
import { GenUI } from "../react";
import { adapters } from "../react/adapters";
import { chartAdapters, chartComponents } from "../react/chart";
import { dataTableAdapters, dataTableComponents } from "../react/data-table";
import { editorAdapters, editorComponents } from "../react/editor";
import { extendedAdapters, extendedComponents } from "../react/extended";
import { standardComponents } from "../react/standard";

afterEach(cleanup);

const catalog = createCatalog({
  extend: extendedCatalog,
  components: [...DEFAULT_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
  preview: true,
  actions: { archive: { description: "Archive it." } },
});
const components = {
  ...standardComponents,
  ...extendedComponents,
  ...editorComponents,
  ...dataTableComponents,
  ...chartComponents,
};

const doc = (nodes: GenNodeInput[]): GenDocumentInput => ({
  version: 1,
  root: "page",
  nodes: [{ id: "page", component: "Stack", children: [nodes[0]?.id ?? ""] }, ...nodes],
});
const view = (nodes: GenNodeInput[], actions = {}) =>
  render(
    <GenUI
      catalog={catalog}
      components={components}
      adapters={extendedAdapters}
      actions={actions}
      document={doc(nodes)}
      label="Generated"
    />,
  );
/** The element a node draws, wherever it renders (an overlay's content is in a portal). */
const drawn = (id: string) => document.querySelector(`[data-genui-node="${id}"]`);

/** `component` opened by a Button "Open", its content holding `content`. */
const overlay = (component: string, content: GenNodeInput, extra: GenNodeInput[] = []) => [
  { id: "o", component, children: ["t", "c"] },
  { id: "t", component: `${component}.trigger`, children: ["open"] },
  { id: "open", component: "Button", children: "Open" },
  content,
  ...extra,
];

describe("opt-in overlays", () => {
  it("draws every component of an opt-in catalog with the standard and extended maps", () => {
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

  it("opens a Dialog from its trigger's Button, the content marked with its node", () => {
    view(
      overlay("Dialog", { id: "c", component: "Dialog.content", children: ["title", "x"] }, [
        { id: "title", component: "Dialog.title", children: "Details" },
        { id: "x", component: "Dialog.close", children: "Done" },
      ]),
    );
    const open = screen.getByRole("button", { name: "Open" });
    expect(open.getAttribute("data-genui-node")).toBe("open");
    expect(open.getAttribute("aria-expanded")).toBe("false");
    expect(drawn("c")).toBeNull();
    fireEvent.click(open);
    expect(open.getAttribute("aria-expanded")).toBe("true");
    const content = drawn("c");
    expect(content?.tagName).toBe("DIALOG");
    expect(content?.getAttribute("aria-labelledby")).toBe(drawn("title")?.id);
    fireEvent.click(screen.getByRole("button", { name: "Done", hidden: true }));
    expect(drawn("c")).toBeNull();
  });

  it("shows a Dialog open at first when its open state says so", () => {
    view([
      { id: "o", component: "Dialog", props: { open: true }, children: ["c"] },
      { id: "c", component: "Dialog.content", children: ["title"] },
      { id: "title", component: "Dialog.title", children: "Shown" },
    ]);
    expect(drawn("c")).not.toBeNull();
  });

  it("opens a Drawer named by its content's label", () => {
    view(
      overlay(
        "Drawer",
        {
          id: "c",
          component: "Drawer.content",
          props: { label: "Filters" },
          children: ["x"],
        },
        [{ id: "x", component: "Text", children: "Narrow it down." }],
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(drawn("c")?.getAttribute("aria-label")).toBe("Filters");
  });

  it("opens a Popover beside its trigger, the content marked with its node", () => {
    view(
      overlay(
        "Popover",
        {
          id: "c",
          component: "Popover.content",
          props: { label: "Share" },
          children: ["x"],
        },
        [{ id: "x", component: "Text", children: "Copy the link." }],
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(drawn("c")?.getAttribute("aria-label")).toBe("Share");
    expect(drawn("x")?.textContent).toBe("Copy the link.");
  });

  it("shows a Tooltip while its Button has focus, described by it", () => {
    vi.useFakeTimers();
    try {
      view(overlay("Tooltip", { id: "c", component: "Tooltip.content", children: "Saves a copy" }));
      const open = screen.getByRole("button", { name: "Open" });
      act(() => {
        fireEvent.focus(open);
        vi.runAllTimers();
      });
      expect(drawn("c")?.textContent).toBe("Saves a copy");
      expect(open.getAttribute("aria-describedby")).toContain(drawn("c")?.id);
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens a Menu and runs an item's action", () => {
    const archive = vi.fn();
    view(
      overlay("Menu", { id: "c", component: "Menu.content", children: ["l", "i", "s", "j"] }, [
        { id: "l", component: "Menu.label", children: "Project" },
        {
          id: "i",
          component: "Menu.item",
          on: { press: { action: "archive" } },
          children: "Archive",
        },
        { id: "s", component: "Menu.separator" },
        { id: "j", component: "Menu.item", props: { disabled: true }, children: "Delete" },
      ]),
      { archive },
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.getAttribute("data-genui-node"))).toEqual(["i", "j"]);
    expect(drawn("c")?.getAttribute("role")).toBe("menu");
    expect(drawn("l")?.textContent).toBe("Project");
    expect(drawn("s")).not.toBeNull();
    fireEvent.click(items[0] as HTMLElement);
    expect(archive).toHaveBeenCalledWith({}, expect.objectContaining({ nodeId: "i" }));
  });

  it("shows an overlay as unavailable when the host passes no extended adapters", () => {
    render(
      <GenUI
        catalog={catalog}
        components={components}
        document={doc(overlay("Menu", { id: "c", component: "Menu.content", children: [] }))}
        label="Generated"
      />,
    );
    expect(screen.getAllByRole("note").map((note) => note.getAttribute("data-genui-node"))).toEqual(
      ["o"],
    );
  });
});
